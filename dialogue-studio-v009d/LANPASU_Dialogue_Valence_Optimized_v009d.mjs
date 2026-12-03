import {createLiveDialogue,LiveDialogueView} from './LANPASU_Dialogue_Valence_Access_v009d.mjs';
export {relationshipAccess,unlocked,relationshipBias} from './LANPASU_Dialogue_Valence_Access_v009d.mjs';
export {mountDialogueInterface,pageOptions,CSS} from './LANPASU_Dialogue_Live_Interface_v007.mjs';
// Only synchronous option enumeration is cached. World adapters must supply pure read snapshots.
// Never cache eligibility, commit, response, or effects across calls or simulation ticks.
export function createOptimizedDialogue({adapter,...opts}){
 let scope=null;const metrics={optionPasses:0,rawSnapshots:0,rawSnapshotHits:0,statusReads:0,statusHits:0,engineSnapshots:0,engineSnapshotHits:0,preparations:0,preparationHits:0};
 const memo=(map,key,fn,miss,hit)=>{if(map?.has(key)){metrics[hit]++;return map.get(key)}metrics[miss]++;const v=fn();map?.set(key,v);return v};
 const wrapped={...adapter,snapshot(a,b,t){return memo(scope?.raw,JSON.stringify([a,b,t]),()=>adapter.snapshot(a,b,t),'rawSnapshots','rawSnapshotHits')},relationshipStatus(a,b,t){return memo(scope?.status,JSON.stringify([a,b,t]),()=>adapter.relationshipStatus?.(a,b,t),'statusReads','statusHits')}};
 const result=createLiveDialogue({...opts,adapter:wrapped});const e=result.engine;
 const oldSnapshot=e.snapshot.bind(e),oldPrepare=e.context.prepare.bind(e.context),oldOptions=e.options.bind(e);
 e.snapshot=(a,b,s)=>memo(scope?.engine,JSON.stringify([a,b,s?.id,e.now]),()=>oldSnapshot(a,b,s),'engineSnapshots','engineSnapshotHits');
 e.context.prepare=(actor,ctx)=>{if(!scope||!ctx||typeof ctx!=='object'){metrics.preparations++;return oldPrepare(actor,ctx)}let map=scope.prepare.get(ctx);if(!map){map=new Map();scope.prepare.set(ctx,map)}return memo(map,actor?.id,()=>oldPrepare(actor,ctx),'preparations','preparationHits')};
 e.options=(sid,id)=>{if(scope)return oldOptions(sid,id);metrics.optionPasses++;scope={raw:new Map(),status:new Map(),engine:new Map(),prepare:new WeakMap()};try{return oldOptions(sid,id)}finally{scope=null}};
 return {...result,optimizationMetrics:metrics};
}
// Suppress duplicate DOM rebuilds on explicit refresh, without hiding any newly unlocked option.
export class OptimizedDialogueView extends LiveDialogueView{
 refresh(){const s=this.state;if(!s)return;if(!this.engine.sessions.has(s.id)){this.state=null;this.update();return}if(s.phase==='choose'){const next=this.engine.options(s.id,this.playerId);if(JSON.stringify(next)===JSON.stringify(s.options))return;s.options=next;this.update()}}
}
