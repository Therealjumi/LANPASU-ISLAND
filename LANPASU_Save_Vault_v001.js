/* LANPASU Save Vault v001: private portable save files and three local checkpoints.
   No network calls, no gameplay changes, no automatic restore. */
(function(root){
'use strict';
const SCHEMA='LANPASU_SAVE_VAULT_V1', LIB='LANPASU_G_CHARACTER_LIBRARY_V1', ROSTER='LANPASU_G21_V010_RESIDENT_ROSTER', POV='LANPASU_G3_PLAYER_OWNERSHIP_V1', WORLD='LANPASU_H11_SHARED_WORLD_V1', COIN='LANPASU_COIN_WALLETS_V1';
const records={world:['LANPASU_WORLD_BACKUP_V1','world',WORLD],economy:['LANPASU_ECONOMY_PERSISTENT_V1','ledger','coin']};
const CAL=['LANPASU_SOLAVREN_ISLAND_FOOD_STAFF_V1','LANPASU_SOLAVREN_WORKPLACES_V1','LANPASU_MELAYN_COMMUTE_V1'];
const allowed=k=>typeof k==='string'&&/^LANPASU_[A-Za-z0-9_]{1,160}$/.test(k)&&!/(?:DIAG|LIVE_REPORT|STABILITY|TRACE|RUNTIME|CHECKPOINT|CRASH_LAB|STARTUP|_RESUME$|SAVE_VAULT)/i.test(k);
const object=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
const own=(x,k)=>Object.prototype.hasOwnProperty.call(x,k);
const equal=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
function parse(raw,label){try{return JSON.parse(raw);}catch(_){throw Error('Unreadable '+label);}}
function locals(overrides={}){
 const a={};for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(allowed(k))a[k]=localStorage.getItem(k);}
 for(const k of CAL){const value=own(overrides,k)?overrides[k]:a[k]??sessionStorage.getItem(k);if(typeof value==='string')a[k]=value;else if(own(overrides,k))delete a[k];}
 return Object.fromEntries(Object.entries(a).sort(([a],[b])=>a.localeCompare(b)));
}
function openDB(name,store,create){
 return new Promise((resolve,reject)=>{
 let done=false,missing=false;
 const finish=(err,value)=>{if(done){value?.close();return;}done=true;clearTimeout(timer);err?reject(err):resolve(value);};
 const timer=setTimeout(()=>finish(Error('Database unavailable: '+name)),6000);
 try{const r=indexedDB.open(name);r.onupgradeneeded=()=>{if(!create){missing=true;r.transaction.abort();return;}if(!r.result.objectStoreNames.contains(store))r.result.createObjectStore(store);};
 r.onerror=()=>missing?finish(null,null):finish(r.error||Error('Database failed: '+name));r.onblocked=()=>finish(Error('Database blocked: '+name));
 r.onsuccess=()=>{const db=r.result;if(!db.objectStoreNames.contains(store)){db.close();finish(Error('Unexpected database layout: '+name));}else finish(null,db);};
 }catch(e){finish(e);}
 });
}
async function readRecord([name,store,key]){
 const db=await openDB(name,store,false);if(!db)return null;
 try{return await new Promise((resolve,reject)=>{
 const tx=db.transaction(store,'readonly'),r=tx.objectStore(store).get(key);let value;
 r.onsuccess=()=>{value=r.result??null;};tx.oncomplete=()=>resolve(value);tx.onabort=tx.onerror=()=>reject(tx.error||Error('Read failed: '+name));
 });}finally{db.close();}
}
async function restoreRecord([name,store,key],value){
 if(value===null)return;
 const db=await openDB(name,store,true);
 try{await new Promise((resolve,reject)=>{
 const tx=db.transaction(store,'readwrite'),s=tx.objectStore(store),r=s.get(key);let error;
 r.onsuccess=()=>{if(r.result!==undefined&&!equal(r.result,value)){error=Error('Existing '+name+' differs; restore blocked');tx.abort();return;}if(r.result===undefined)s.put(value,key);};
 tx.oncomplete=resolve;tx.onabort=tx.onerror=()=>reject(error||tx.error||Error('Restore failed: '+name));
 });}finally{db.close();}
}
function validWorld(w){return object(w)&&w.schema===WORLD&&Number.isFinite(w.elapsedMinutes)&&w.elapsedMinutes>=0&&['Fast','Normal','Slow'].includes(w.mode)&&object(w.ages);}
function validCoin(c){return object(c)&&c.schema===COIN&&c.currency==='Coin'&&c.unitScale===100&&Number.isSafeInteger(c.revision)&&c.revision>=0&&object(c.wallets)&&object(c.receipts)&&Object.values(c.wallets).every(w=>object(w)&&Number.isSafeInteger(w.balanceMinor)&&w.balanceMinor>=0);}
function validate(p){
 if(!object(p)||p.schema!==SCHEMA||!Number.isFinite(Date.parse(p.createdAt))||!object(p.local)||!object(p.db)||!own(p.db,'world')||!own(p.db,'economy'))throw Error('Not a LANPASU Save Vault file');
 for(const [k,v] of Object.entries(p.local)){if(!allowed(k)||typeof v!=='string')throw Error('Unexpected save key: '+k);}
 const c=p.local[LIB]&&parse(p.local[LIB],'character library'),r=p.local[ROSTER]&&parse(p.local[ROSTER],'roster'),o=p.local[POV]&&parse(p.local[POV],'player ownership');
 const checkProfiles=list=>{if(!Array.isArray(list)||list.some(x=>!object(x)||typeof x.id!=='string'||!x.id||!object(x.profile))||new Set(list.map(x=>x.id)).size!==list.length)throw Error('Invalid character IDs or profiles');};
 if(c)checkProfiles(c.characters);if(r)checkProfiles(r.residents);
 if(o&&(!object(o)||o.schema!=='LANPASU_G3_POV_V1'||typeof o.currentId!=='string'||!['alive','deceased'].includes(o.lifeStatus)))throw Error('Invalid player ownership');
 if(p.local[WORLD]&&!validWorld(parse(p.local[WORLD],'world')))throw Error('Invalid local world');
 if(p.db.world!==null&&(typeof p.db.world!=='string'||!validWorld(parse(p.db.world,'world mirror'))))throw Error('Invalid world mirror');
 if(p.local[COIN]&&!validCoin(parse(p.local[COIN],'legacy economy')))throw Error('Invalid local economy');
 if(p.db.economy!==null&&!validCoin(p.db.economy))throw Error('Invalid economy');
 return p;
}
function summary(p){
 const read=k=>p.local[k]?JSON.parse(p.local[k]):null;
 const worlds=[read(WORLD),p.db.world?JSON.parse(p.db.world):null].filter(Boolean);
 const c=read(LIB),r=read(ROSTER),o=read(POV),ledger=p.db.economy||read(COIN);
 const id=o?.currentId||null,person=[...(c?.characters||[]),...(r?.residents||[])].find(x=>x.id===id);
 return {createdAt:p.createdAt,characters:c?.characters?.length||0,residents:r?.residents?.length||0,owner:id,player:person?[person.profile.firstName,person.profile.lastName].join(' ').trim():id,worldMinutes:worlds.length?Math.max(...worlds.map(w=>w.elapsedMinutes)):null,wallets:ledger?Object.keys(ledger.wallets).length:0,ledgerRevision:ledger?.revision??null,keys:Object.keys(p.local).length,complete:!!id&&!!worlds.length&&!!ledger&&!!(r?.residents?.length)&&!!(c?.characters?.length)};
}
async function collect(overrides={}){
 for(let attempt=0;attempt<3;attempt++){
 const local=locals(overrides),world=await readRecord(records.world),economy=await readRecord(records.economy),again=locals(overrides);
 if(!equal(local,again))continue;
 const p=validate({schema:SCHEMA,createdAt:new Date().toISOString(),source:'LANPASU v069Finalb saves',local,db:{world,economy}});
 const s=summary(p);if(!s.characters&&!s.residents&&!s.owner&&!s.wallets&&s.worldMinutes===null)throw Error('No character or gameplay save found; an empty backup would not recover anything');
 return p;
 }throw Error('Save changed while reading. Close other game tabs and retry.');
}
async function digest(p){const a=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(p)));return Array.from(new Uint8Array(a),x=>x.toString(16).padStart(2,'0')).join('');}
async function encode(p){validate(p);return JSON.stringify({format:SCHEMA,integrity:'SHA-256',sha256:await digest(p),payload:p},null,2);}
async function decode(raw){const e=parse(raw,'backup file');if(e?.format!==SCHEMA||e.integrity!=='SHA-256'||typeof e.sha256!=='string'||!e.payload)throw Error('Not a Save Vault backup');if(await digest(e.payload)!==e.sha256)throw Error('Backup checksum mismatch; nothing restored');return validate(e.payload);}
function download(text,createdAt){
 const filename='LANPASU_Save_'+createdAt.replace(/[:.]/g,'-')+'.json',url=URL.createObjectURL(new Blob([text],{type:'application/json'})),a=document.createElement('a');
 a.href=url;a.download=filename;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);return filename;
}
async function conflicts(p){
 validate(p);const local=locals(),list=[];
 for(const [k,v] of Object.entries(local)){if(own(p.local,k)&&p.local[k]!==v)list.push(k);else if(!own(p.local,k))list.push(k+' (not in backup)');}
 for(const [k,r] of Object.entries(records)){const v=await readRecord(r);if(v!==null&&!equal(v,p.db[k]))list.push(r[0]);}
 return list;
}
async function restore(p){
 const issues=await conflicts(p);if(issues.length)throw Error('Existing data differs; no overwrite allowed: '+issues.join(', '));
 // Preserve existing values exactly. Restore only absent data; never clear storage.
 const written=[];
 try{
 for(const [k,v] of Object.entries(p.local)){const old=localStorage.getItem(k);if(old!==null&&old!==v)throw Error('Save changed in another tab: '+k);if(old===null){localStorage.setItem(k,v);written.push(k);}if(localStorage.getItem(k)!==v)throw Error('Verification failed: '+k);}
 }catch(e){for(const k of written){try{if(localStorage.getItem(k)===p.local[k])localStorage.removeItem(k);}catch(_){}}throw Error('Local restore failed: '+e.message);}
 // Cross-database writes are not atomic; verified identical records can be retried safely.
 for(const [k,r] of Object.entries(records))await restoreRecord(r,p.db[k]);
 for(const [k,r] of Object.entries(records))if(!equal(await readRecord(r),p.db[k]))throw Error('Restore verification failed: '+k+'; retry with the same file');
 for(const [k,v] of Object.entries(p.local))if(localStorage.getItem(k)!==v)throw Error('Restore verification failed: '+k);
 return summary(p);
}
const VAULT='LANPASU_SAVE_VAULT_CHECKPOINTS_V1',STORE='checkpoints';
async function checkpoints(){
 const db=await openDB(VAULT,STORE,false);if(!db)return [];
 try{return await new Promise((resolve,reject)=>{const t=db.transaction(STORE,'readonly'),r=t.objectStore(STORE).getAll();let v=[];r.onsuccess=()=>v=r.result;t.oncomplete=()=>resolve(v.sort((a,b)=>b.createdAt.localeCompare(a.createdAt)));t.onabort=t.onerror=()=>reject(t.error||Error('Checkpoint read failed'));});}finally{db.close();}
}
async function checkpoint(p){
 validate(p);const info=summary(p);if(!info.complete)throw Error('Incomplete save: protected checkpoints unchanged');
 const db=await openDB(VAULT,STORE,true);
 try{return await new Promise((resolve,reject)=>{
 const t=db.transaction(STORE,'readwrite'),s=t.objectStore(STORE),r=s.getAll();let failure;
 r.onsuccess=()=>{try{const prev=r.result.sort((a,b)=>b.createdAt.localeCompare(a.createdAt));for(const x of prev){const old=summary(validate(x));if(old.owner!==info.owner||old.worldMinutes>info.worldMinutes||old.ledgerRevision>info.ledgerRevision){failure=Error('Older or different world detected; previous checkpoints protected');t.abort();return;}}
 s.put(p,p.createdAt);for(const x of prev.filter(x=>x.createdAt!==p.createdAt).slice(2))s.delete(x.createdAt);
 }catch(e){failure=e;t.abort();}};
 t.oncomplete=()=>resolve(info);t.onabort=t.onerror=()=>reject(failure||t.error||Error('Checkpoint write failed'));
 });}finally{db.close();}
}
root.LANPASUSaveVault=Object.freeze({collect,validate,summary,encode,decode,download,restore,conflicts,checkpoints,checkpoint});
})(globalThis);
