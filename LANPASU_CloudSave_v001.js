/* LANPASU Cloud Save v001 - server-authoritative player snapshots.
   Existing simulation is not modified. Public project key is not a secret. */
(function(root){
'use strict';
const API='https://wkuxxtlaavqyrnokvrwn.supabase.co';
const KEY="sb_publishable__3oL_hUxhbA_odVij_MbdQ_2hgPsEx9";
const SESSION='lpCloudAuth-v1', MARK='lpCloudCache-v1';
const GAME='LANPASU_H213_Residential_Beds_Rest_v069Finalb_CloudRuntime_v001.html';
const LIBRARY='LANPASU_G_Character_Library_CloudRuntime_v001.html';
const CREATOR='LANPASU_Phase_F_Character_Creator_CloudRuntime_v001.html';
const CAL=['LANPASU_SOLAVREN_ISLAND_FOOD_STAFF_V1','LANPASU_SOLAVREN_WORKPLACES_V1','LANPASU_MELAYN_COMMUTE_V1'];
const LIB='LANPASU_G_CHARACTER_LIBRARY_V1';
const DB={world:['LANPASU_WORLD_BACKUP_V1','world','LANPASU_H11_SHARED_WORLD_V1'],economy:['LANPASU_ECONOMY_PERSISTENT_V1','ledger','coin']};
const vault=()=>root.LANPASUSaveVault;
const stable=x=>x===null||typeof x!=='object'?JSON.stringify(x):Array.isArray(x)?'['+x.map(stable).join(',')+']':'{'+Object.keys(x).sort().map(k=>JSON.stringify(k)+':'+stable(x[k])).join(',')+'}';
const body=p=>p?stable({local:p.local,db:p.db}):null;
async function fingerprint(p){if(!p)return null;const b=await root.crypto.subtle.digest('SHA-256',new TextEncoder().encode(body(p)));return Array.from(new Uint8Array(b),x=>x.toString(16).padStart(2,'0')).join('');}
function get(k){try{return JSON.parse(localStorage.getItem(k)||'null');}catch(_){return null;}}
function set(k,v){if(v===null)localStorage.removeItem(k);else localStorage.setItem(k,JSON.stringify(v));}
function isEmptyError(e){return /No character or gameplay save found/.test(String(e?.message||e));}
async function collect(frame){try{
 const overrides={};const bridge=frame?.contentWindow?.LANPASU_H53_CALIBRATION;
 if(bridge?.read)for(const k of CAL){const val=bridge.read(k);if(typeof val==='string')overrides[k]=val;}
 return await vault().collect(overrides);
}catch(e){if(isEmptyError(e))return null;throw e;}}
class HttpError extends Error {constructor(status,message,code){super(message);this.status=status;this.code=code;}}
async function request(path,{method='GET',access=null,data=null,timeout=16000}={}){
 const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),timeout);
 try {
 const headers={apikey:KEY,Accept:'application/json'};if(access)headers.Authorization='Bearer '+access;if(data!==null)headers['Content-Type']='application/json';
 const response=await fetch(API+path,{method,headers,body:data!==null?JSON.stringify(data):undefined,signal:controller.signal,cache:'no-store'});
 const raw=await response.text();let value=null;try{value=raw?JSON.parse(raw):null;}catch(_){throw new HttpError(response.status,'Unexpected cloud service response');}
 if(!response.ok)throw new HttpError(response.status,value?.msg||value?.message||value?.error_description||value?.error||('Cloud error '+response.status),value?.code);
 return value;
 }catch(e){if(e.name==='AbortError')throw new Error('Cloud request timed out. Local data remains intact.');throw e;}finally{clearTimeout(timer);}
}
function formSession(v){if(!v?.access_token||!v?.refresh_token)throw Error('Sign-in did not return a session. Request a new email link.');return {access_token:v.access_token,refresh_token:v.refresh_token,expires_at:Number(v.expires_at)||Math.floor(Date.now()/1000)+(Number(v.expires_in)||3600),user:v.user||null};}
const PENDING='lpCloudRequest-v2';
async function emailTag(email){
 const bytes=new TextEncoder().encode('LANPASU:'+email.trim().toLowerCase());
 return Array.from(new Uint8Array(await root.crypto.subtle.digest('SHA-256',bytes)),n=>n.toString(16).padStart(2,'0')).join('');
}
function forgetRequest(){
 try{set(PENDING,null);sessionStorage.removeItem('lpCloudPendingEmail-v1');}catch(_){}
}
class Auth {
 constructor(){this.session=get(SESSION);this.refreshing=null;}
 store(s){this.session=s;set(SESSION,s);}
 async start(email){const redirect=location.origin+location.pathname;const result=await request('/auth/v1/otp?redirect_to='+encodeURIComponent(redirect),{method:'POST',data:{email,create_user:true}});
 try{set(PENDING,{tag:await emailTag(email),expires:Date.now()+3600000});}catch(_){}return result;}
 async verify(email,proof){
 let data;proof=proof.trim();if(/^\d{6,8}$/.test(proof)){data={email,token:proof,type:'email'};}
 else {let u;try{u=new URL(proof);}catch(_){throw Error('Paste the complete sign-in link or the email verification code.');}
 if(u.origin!==API||u.pathname!=='/auth/v1/verify')throw Error('Use the original LANPASU sign-in link from your email, not a redirected page.');
 const token=u.searchParams.get('token')||u.searchParams.get('token_hash');if(!token)throw Error('The email link has no verification token.');
 data={token_hash:token,type:'email'};
 }
 const res=await request('/auth/v1/verify',{method:'POST',data});const session=formSession(res);
 const user=await request('/auth/v1/user',{access:session.access_token});if(!user?.id||String(user.email).toLowerCase()!==email.toLowerCase()||!user.email_confirmed_at)throw Error('The verified email did not match. Request a new sign-in link.');
 session.user=user;this.store(session);forgetRequest();return user;
 }
 async callback(){
 const params=new URLSearchParams(location.hash.slice(1));const access=params.get('access_token'),refresh=params.get('refresh_token');
 if(!access||!refresh)return false;
 history.replaceState(null,'',location.pathname+location.search);
 // Mail can open a fresh Safari tab. Only accept a recent request in this browser.
 const pending=get(PENDING);
 if(!pending?.tag||!(pending.expires>Date.now()))throw Error('Request a fresh link in this browser, then open it here.');
 const session=formSession({access_token:access,refresh_token:refresh,expires_in:params.get('expires_in')||3600});
 const user=await request('/auth/v1/user',{access});if(!user?.id||!user.email||(await emailTag(user.email))!==pending.tag||!user.email_confirmed_at)throw Error('The sign-in email did not match.');
 session.user=user;this.store(session);forgetRequest();return true;
 }
 async token(force=false){
 if(!this.session)throw new HttpError(401,'Sign in to LANPASU first.');
 if(!force&&this.session.expires_at>Date.now()/1000+90)return this.session.access_token;
 if(!this.refreshing)this.refreshing=(async()=>{const latest=get(SESSION);if(latest?.user?.id===this.session?.user?.id&&latest.refresh_token!==this.session.refresh_token&&latest.expires_at>Date.now()/1000+90){this.session=latest;return latest.access_token;}
 const old=this.session;const r=await request('/auth/v1/token?grant_type=refresh_token',{method:'POST',data:{refresh_token:old.refresh_token}});const next=formSession(r);next.user=next.user||old.user;this.store(next);return next.access_token;})().finally(()=>this.refreshing=null);
 return this.refreshing;
 }
 async user(){const access=await this.token();const user=await request('/auth/v1/user',{access});if(!user?.id||!user.email_confirmed_at)throw new HttpError(401,'Verified email required.');this.session.user=user;this.store(this.session);return user;}
 async call(path,options={}){const access=await this.token();try{return await request(path,{...options,access});}catch(e){if(e.status!==401)throw e;return request(path,{...options,access:await this.token(true)});}}
 async signout(){try{if(this.session)await request('/auth/v1/logout',{method:'POST',access:await this.token()});}finally{forgetRequest();this.store(null);}}
}
async function readHead(auth){const rows=await auth.call('/rest/v1/lanpasu_save_heads?select=revision,payload,saved_at&limit=1');return Array.isArray(rows)?rows[0]||null:null;}
async function writeHead(auth,rev,payload){return auth.call('/rest/v1/rpc/lanpasu_write_save',{method:'POST',data:{p_expected:rev,p_payload:payload}});}
async function seed(auth){return auth.call('/rest/v1/rpc/lanpasu_starting_library',{method:'POST',data:{}});}
async function readVersions(auth){return auth.call('/rest/v1/lanpasu_save_versions?select=revision,saved_at&order=revision.desc&limit=26');}
async function version(auth,rev){const r=await auth.call('/rest/v1/lanpasu_save_versions?select=revision,payload,saved_at&revision=eq.'+encodeURIComponent(rev));return r[0]||null;}
function dbOpen(name,store,create){return new Promise((resolve,reject)=>{let done=false,missing=false;const finish=(err,db)=>{if(done){db?.close();return;}done=true;clearTimeout(timer);err?reject(err):resolve(db);};const timer=setTimeout(()=>finish(Error('Save database busy: '+name)),6000);try{const r=indexedDB.open(name);r.onupgradeneeded=()=>{if(!create){missing=true;r.transaction.abort();return;}if(!r.result.objectStoreNames.contains(store))r.result.createObjectStore(store);};r.onerror=()=>missing?finish(null,null):finish(r.error);r.onblocked=()=>finish(Error('Close other LANPASU tabs and retry.'));r.onsuccess=()=>{const db=r.result;if(!db.objectStoreNames.contains(store)){db.close();finish(Error('Unexpected save database: '+name));}else finish(null,db);};}catch(e){finish(e);}});}
async function installRecord([name,store,key],value){const db=await dbOpen(name,store,value!==null);if(!db)return;if(value===undefined)throw Error('Missing record value');
 try{await new Promise((resolve,reject)=>{const tx=db.transaction(store,'readwrite'),s=tx.objectStore(store);if(value===null)s.delete(key);else s.put(value,key);tx.oncomplete=resolve;tx.onabort=tx.onerror=()=>reject(tx.error||Error('Failed restoring '+name));});
 await new Promise((resolve,reject)=>{const tx=db.transaction(store,'readonly'),r=tx.objectStore(store).get(key);r.onsuccess=()=>stable(r.result??null)===stable(value)?resolve():reject(Error('Restore verification failed: '+name));r.onerror=()=>reject(r.error);});
 }finally{db.close();}}
async function rawInstall(p,previous){vault().validate(p);for(const k of Object.keys(previous?.local||{})){if(!(k in p.local)){localStorage.removeItem(k);if(CAL.includes(k))sessionStorage.removeItem(k);}}for(const [k,v] of Object.entries(p.local)){localStorage.setItem(k,v);if(CAL.includes(k))sessionStorage.removeItem(k);if(localStorage.getItem(k)!==v)throw Error('Local restore did not verify: '+k);}for(const k of Object.keys(DB))await installRecord(DB[k],p.db[k]);}
async function installCloud(p,old=null){
 vault().validate(p);
 if(!old){await vault().restore(p);return;}
 const live=await collect();if(body(live)!==body(old))throw Error('The local save changed in another tab. Close it and retry.');
 try{await rawInstall(p,old);}catch(e){try{await rawInstall(old,p);}catch(_){}throw Error('Cloud recovery could not finish; server save is still intact. '+e.message);}
}
class Sync {
 constructor(auth,onState=()=>{}){this.auth=auth;this.onState=onState;this.rev=0;this.hash=null;this.uid=null;this.ready=false;this.busy=null;this.conflict=null;this.frame=null;this.lastSaved=null;}
 status(kind,message){this.onState({kind,message,revision:this.rev,savedAt:this.lastSaved});}
 async checkpoint(head,payload){this.rev=Number(head.revision)||0;this.lastSaved=head.saved_at||null;this.hash=await fingerprint(payload);set(MARK,{user_id:this.uid,revision:this.rev,hash:this.hash});}
 async prepare(user){
 this.uid=user.id;const marker=get(MARK);if(marker?.user_id&&marker.user_id!==this.uid)throw Error('This device has another LANPASU account’s local save. Sign in with that account before changing it.');
 this.status('syncing','Checking cloud save…');const head=await readHead(this.auth);
 const local=await collect();const localHash=await fingerprint(local);
 if(head){vault().validate(head.payload);const cloudHash=await fingerprint(head.payload);
 if(!local){await installCloud(head.payload);await this.checkpoint(head,head.payload);}
 else if(localHash===cloudHash){await this.checkpoint(head,head.payload);}
 else if(marker?.user_id===this.uid&&marker.hash===localHash&&marker.revision<Number(head.revision)){await installCloud(head.payload,local);await this.checkpoint(head,head.payload);}
 else if(marker?.user_id===this.uid&&marker.revision===Number(head.revision)){
 try{await this.checkpoint(await writeHead(this.auth,Number(head.revision),local),local);}catch(e){this.conflict={head,local};this.status('conflict','Cloud and local save differ. Both are protected. '+e.message);return false;}
 }else{this.conflict={head,local};this.status('conflict','Cloud and local save differ. Both are protected.');return false;}
 }else{
 const recovered=await seed(this.auth);
 if(local&&recovered&&body(local)!==body(recovered)){this.conflict={head:null,local,seed:recovered};this.status('conflict','A local save and your recovered starting characters both exist. Choose which to start with; both are preserved.');return false;}
 const initial=local||recovered;
 if(initial){vault().validate(initial);if(!local)await installCloud(initial);await this.checkpoint(await writeHead(this.auth,0,initial),initial);}
 else {this.rev=0;this.hash=null;set(MARK,{user_id:this.uid,revision:0,hash:null});}
 }
 this.ready=true;this.conflict=null;this.status('saved',this.rev?'Cloud save verified':'Ready — first character will be saved automatically');return true;
 }
 async useCloud(){
 const conflict=this.conflict;if(!conflict)throw Error('No recovery choice is pending');
 const p=conflict.head?.payload||conflict.seed;await installCloud(p,conflict.local);
 const head=conflict.head||await writeHead(this.auth,0,p);await this.checkpoint(head,p);this.conflict=null;this.ready=true;this.status('saved','Cloud recovery verified');return true;
 }
 async useLocal(){
 const c=this.conflict;if(!c||c.head)throw Error('A newer server save cannot be overwritten by a different device. Keep that save and download the local copy.');
 const r=await writeHead(this.auth,0,c.local);await this.checkpoint(r,c.local);this.conflict=null;this.ready=true;this.status('saved','Local save migrated and verified');return true;
 }
 offline(user){const mark=get(MARK);if(!user?.id||mark?.user_id!==user.id)throw Error('An online sign-in is required before using an offline cache.');this.uid=user.id;this.rev=mark.revision;this.hash=mark.hash;this.ready=true;this.status('offline','Offline — changes are not yet backed up');}
 async run(){
 if(!this.ready||this.conflict)return false;if(this.busy)return this.busy;
 this.busy=(async()=>{try{
 const marker=get(MARK);if(marker?.user_id!==this.uid)throw Error('Account cache changed in another tab. Pause and reopen LANPASU.');
 const p=await collect(this.frame);
 if(!p){if(this.rev)this.status('error','Local save is missing; cloud revision protected. Reopen LANPASU to recover.');return false;}
 const h=await fingerprint(p);
 if(h===this.hash){this.status(navigator.onLine?'saved':'offline',navigator.onLine?(this.rev?'Cloud save verified':'No gameplay save yet'):'Offline — no new changes detected');return true;}
 if(!navigator.onLine){this.status('offline','Offline — progress waiting to sync');return false;}
 this.status('syncing','Saving progress…');
 try{const result=await writeHead(this.auth,this.rev,p);await this.checkpoint(result,p);}
 catch(e){if(e.code==='40001'||/SAVE_CONFLICT/.test(e.message)){const current=await readHead(this.auth);if(current&&body(current.payload)===body(p)){await this.checkpoint(current,p);}else {this.conflict={head:current,local:p};this.ready=false;this.status('conflict','Another device saved newer progress. Both copies are protected.');return false;}}else throw e;}
 const after=await collect(this.frame).catch(()=>null);
 if(after&&await fingerprint(after)!==this.hash)this.status('syncing','Saved checkpoint; newer changes pending');
 else this.status('saved','Progress saved to cloud');
 return true;
 }catch(e){this.status(navigator.onLine?'error':'offline',String(e.message||e)+' — no cloud save was erased.');return false;}})().finally(()=>this.busy=null);return this.busy;
 }
}
root.LANPASUCloud=Object.freeze({Auth,Sync,collect,readHead,readVersions,version,fingerprint,stable,body,installCloud,paths:{game:GAME,library:LIBRARY,creator:CREATOR}});
})(globalThis);
