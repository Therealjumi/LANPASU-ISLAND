// Standalone relationship interaction gateway; all distances in game world units.
export function relationshipTarget({actorId,candidates,positionOf,available=()=>true,clear=()=>true,range=2,aimId=null,requireAim=false}){
 if(typeof actorId!=='string'||!Number.isFinite(range)||range<=0)return null;
 const p=positionOf(actorId);if(!p||p.length!==3||!p.every(Number.isFinite))return null;
 let best=null;for(const id of candidates){if(id===actorId||(requireAim&&id!==aimId)||!available(id)||!clear(actorId,id))continue;const q=positionOf(id);if(!q||q.length!==3||!q.every(Number.isFinite))continue;const d=Math.hypot(q[0]-p[0],q[1]-p[1],q[2]-p[2]);if(d<=range&&(!best||d<best.distance))best={id,distance:d};}return best;
}
export function createRelationshipGateway({engine,positionOf,residentIds,available=()=>true,clear=()=>true,range=2,leaveRange=2.4,playerId,canStart=()=>true}){
 if(leaveRange<range)throw Error('Invalid interaction ranges');
 const check=(a,b,r)=>available(a)&&!!relationshipTarget({actorId:a,candidates:[b],positionOf,available,clear,range:r});
 return {target(a,aimId=null,requireAim=false){return relationshipTarget({actorId:a,candidates:residentIds(),positionOf,available,clear,range,aimId,requireAim})},canConverse:(a,b)=>check(a,b,leaveRange),start(a,b){if(!check(a,b,range)||!canStart(a,b)||engine.occupied.has(a)||engine.occupied.has(b))return null;return engine.invite(a,b)},leave(id=playerId){const sid=engine.occupied.get(id),s=engine.sessions.get(sid);if(!s)return false;engine.close(s,'voluntary_exit',id);return true}};
}
