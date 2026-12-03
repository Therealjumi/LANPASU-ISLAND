// Exact Phase F capture and native realm repair adapted from island v068c27.
const CAPTURE_EXTENSION="// G.2.1 mesh snapshot is a READ-ONLY view of this existing v036 creator, never an edit to its GitHub source.\n// The actual 3D meshes, morphs, bone poses, skin/eye/hair materials and fitted outfits come from Phase F.\nconst G21_DIAG=(s,d)=>{try{window.parent.LANPASU_G21_DIAG(s,d)}catch(e){}};\nconst G21_YIELD=()=>new Promise(resolve=>setTimeout(resolve,0));\n// CPU-only hidden source: avoid two active WebGL canvases competing for Safari GPU memory.\ntry{renderer.setAnimationLoop(null);renderer.forceContextLoss();renderer.dispose();}catch(err){console.warn('Hidden Phase F renderer release',err);}\n// H142 attaches a source outfit to the cloned Phase F rig, never its original live editor.\nasync function LANPASU_G21_CAPTURE(p){\n if(!F3.loaded||!model||!ecState)throw Error('Phase F model has not loaded');\n // Wait until the approved v037 orbital/age bridge is applied to the source.\n if(!lanpasuAgeReady){G21_DIAG('F: loading age shapes');await lanpasuAgeLoad();G21_DIAG('F: age shapes ready');}\n if(!p||!p.genes)throw Error('Saved profile has no genetic appearance data');\n const snapshot={...p,action:'Idle',movement:p.movement||'Casual'};\n G21_DIAG('F: applying saved genetic profile');\n coreSync(snapshot);G21_DIAG('F: coreSync completed');\n const fit=snapshot.hairFit||{scale:100,y:0,z:0};\n hairFitScale=THREE.MathUtils.clamp((Number(fit.scale)||100)/100,.85,1.15);\n hairFitY=THREE.MathUtils.clamp((Number(fit.y)||0)/1000,-.030,.030);\n hairFitZ=THREE.MathUtils.clamp((Number(fit.z)||0)/1000,-.030,.030);\n hairSignature='';hairPaintKey='';\n G21_DIAG('F: waiting for selected hairstyle');\n const requested=hairRouteResolve(snapshot.hair||'Hair_001',snapshot.age);\n if(requested){\n   let waited=0;\n   while(hairEntry?.id!==requested&&waited<600){\n      if(!hairPending&&waited>12)break;\n      await new Promise(r=>setTimeout(r,150));waited++;\n   }\n   if(hairEntry?.id!==requested)throw Error('Exact hair '+requested+' did not load; check Phase F asset parts and saved hairstyle');\n }\n G21_DIAG('F: hairstyle loaded',hairEntry?.id||'none');\n await G21_YIELD();\n G21_DIAG('F: final face and clothing morphs');\n updateMobileMorphs();ecSync(true);lanpasuInfantWearSync();hairAdapt();hairColorApply();\n G21_DIAG('F: final morphs complete');\n await G21_YIELD();\n // The animation drive here is only for the editor; the new town supplies its own 32 movement clips.\n mixer?.stopAllAction();resetPose();model.updateMatrixWorld(true);\n const {clone}=await import('three/addons/utils/SkeletonUtils.js');\n G21_DIAG('F: cloning complete 117-bone rig');\n const rig=clone(model);G21_DIAG('F: skeleton clone complete');\n // Phase F CPU facial morphs modify geometry. Deep-clone every geometry and\n // material so later NPCs cannot overwrite any earlier NPC's personal face.\n let meshes=0,vertices=0,skinned=0,hairMeshes=0;\n // Drop all currently invisible, age-only alternative garments from this adult snapshot.\n // Bones and currently displayed face/hair/clothes are preserved exactly.\n const invisible=[];rig.traverse(o=>{if(o.isMesh&&!o.visible)invisible.push(o)});\n for(const o of invisible)o.removeFromParent();\n const meshList=[];rig.traverse(o=>{if(o.isMesh)meshList.push(o)});\n for(const o of meshList){\n   // Clone only final CPU-baked render geometry; not every unused morph target.\n   const sourceGeo=o.geometry,geom=new THREE.BufferGeometry();\n   for(const [name,attr] of Object.entries(sourceGeo.attributes))geom.setAttribute(name,attr.clone());\n   if(sourceGeo.index)geom.setIndex(sourceGeo.index.clone());\n   for(const g of sourceGeo.groups)geom.addGroup(g.start,g.count,g.materialIndex);\n   geom.setDrawRange(sourceGeo.drawRange.start,sourceGeo.drawRange.count);\n   o.geometry=geom;\n   if(Array.isArray(o.material))o.material=o.material.map(m=>m?.clone?.()||m);\n   else if(o.material)o.material=o.material.clone();\n   o.frustumCulled=false;meshes++;vertices+=o.geometry.attributes?.position?.count||0;\n   if(o.isSkinnedMesh)skinned++;\n   if(o.name.startsWith('EB_Hair_')||o.parent?.name?.startsWith('EB_Hair_'))hairMeshes++;\n   // Clone a few meshes, then let the game render before continuing.\n   if(meshes%3===0){G21_DIAG('F: deep-copying geometry',meshes+' meshes / '+vertices+' vertices');await G21_YIELD();}\n }\n G21_DIAG('F: deep-copy complete',meshes+' meshes / '+vertices+' vertices');\n // Preserve exact creator starter outfit; personal outfit assets are not recreated by this lab.\n rig.userData.lanpasuExactPhaseF=true;\n rig.userData.lanpasuSource='Phase F v036 117-joint 63-gene source + real hair and fitted clothes';\n rig.userData.lanpasuCapture={meshes,vertices,skinned,hairMeshes,hair:hairEntry?.id||'',foundation:currentFoundation};\n return rig;\n}\nwindow.LANPASU_CORE.captureG21=LANPASU_G21_CAPTURE;\nwindow.LANPASU_CORE.pauseRenderG21=()=>{\n try{if(typeof renderer!=='undefined'&&renderer?.setAnimationLoop){renderer.setAnimationLoop(null);return true;}}catch(e){}\n return false;\n};\n";
export async function captureCreatorProfile(THREE,profile,log=()=>{}){if(profile.age<12)throw Error('Infant/child outfit variants require dedicated capture validation');let frame=null;let prior=window.LANPASU_G21_DIAG;window.LANPASU_G21_DIAG=(a,b)=>log(a+(b?' · '+(typeof b==='string'?b:JSON.stringify(b)):''));const townDiag=(a,b)=>window.LANPASU_G21_DIAG(a,b);
function townLocalTypedCopy(array,sourceLabel){
 const tag=Object.prototype.toString.call(array).slice(8,-1);
 const constructors={Float32Array:Float32Array,Float64Array:Float32Array,
  Uint8Array:Uint8Array,Uint8ClampedArray:Uint8Array,Int8Array:Int8Array,
  Uint16Array:Uint16Array,Int16Array:Int16Array,Uint32Array:Uint32Array,Int32Array:Int32Array};
 const Type=constructors[tag];
 if(!Type)throw Error('Unsupported NPC geometry attribute type '+tag+' at '+sourceLabel);
 // The capture already owns a deep-cloned buffer; use a local typed view without another large allocation.
 const sameType=tag===Type.name;
 const copy=sameType?new Type(array.buffer,array.byteOffset,array.length):new Type(array);
 if(!(copy instanceof Type))throw Error('Unable to convert cross-frame attribute at '+sourceLabel);
 return copy;
}
function townLocalAttribute(a,name){
 if(!a||typeof a.itemSize!=='number'||!a.array)throw Error('Unsupported NPC attribute '+name);
 let values;
 if(a.isInterleavedBufferAttribute){
  const source=a.data?.array||a.array,tag=Object.prototype.toString.call(source).slice(8,-1);
  const Ctor={Float32Array:Float32Array,Uint8Array:Uint8Array,Int8Array:Int8Array,
   Uint16Array:Uint16Array,Int16Array:Int16Array,Uint32Array:Uint32Array,Int32Array:Int32Array}[tag]||Float32Array;
  values=new Ctor(a.count*a.itemSize);
  const stride=a.data.stride;
  for(let i=0;i<a.count;i++)for(let j=0;j<a.itemSize;j++)values[i*a.itemSize+j]=source[i*stride+a.offset+j];
 }else values=townLocalTypedCopy(a.array,name);
 if(!a.normalized&&(name==='index'||name==='skinIndex')&&values.length){
  let max=0,valid=true;for(let i=0;i<values.length;i++){const v=values[i];if(v<0||!Number.isInteger(v)){valid=false;break;}if(v>max)max=v;}
  if(valid&&max<=65535){const Small=name==='skinIndex'&&max<=255?Uint8Array:Uint16Array;if(values.BYTES_PER_ELEMENT>Small.BYTES_PER_ELEMENT)values=new Small(values);}
 }
 const out=a.isInstancedBufferAttribute
  ?new THREE.InstancedBufferAttribute(values,a.itemSize,!!a.normalized,a.meshPerAttribute||1)
  :new THREE.BufferAttribute(values,a.itemSize,!!a.normalized);
 if(typeof a.usage==='number')out.setUsage(a.usage);
 if(a.name)out.name=a.name;
 if(typeof a.gpuType==='number')out.gpuType=a.gpuType;
 return out;
}

function h16NativeRig(foreign){
 townRehomeRigGeometry(foreign);
 const nodes=new Map(),materials=new Map(),textures=new Map(),skeletons=new Map();
 const json=x=>{try{return JSON.parse(JSON.stringify(x||{}))}catch(_){return {}}};
 const slots=['map','normalMap','roughnessMap','metalnessMap','aoMap','emissiveMap','alphaMap','bumpMap','displacementMap','lightMap','specularMap','envMap','clearcoatMap','clearcoatNormalMap','clearcoatRoughnessMap','sheenColorMap','sheenRoughnessMap','transmissionMap','thicknessMap','iridescenceMap','iridescenceThicknessMap','specularColorMap','specularIntensityMap','anisotropyMap','gradientMap'];
 function tex(t){if(!t)return t;if(textures.has(t))return textures.get(t);
  const T=t.isDataTexture?THREE.DataTexture:t.isCanvasTexture?THREE.CanvasTexture:t.isCompressedTexture?THREE.CompressedTexture:THREE.Texture;
  const out=t.isCanvasTexture?new T(t.image):new T();out.copy(t);out.source=new THREE.Source(t.image);out.userData=json(t.userData);out.needsUpdate=true;textures.set(t,out);return out;}
 function mat(m){if(!m)return m;if(materials.has(m))return materials.get(m);const T=THREE[m.type];if(typeof T!=='function')throw Error('Unsupported exact material '+m.type);const out=new T();out.copy(m);for(const k of slots)if(m[k]?.isTexture)out[k]=tex(m[k]);out.userData=json(m.userData);materials.set(m,out);return out;}
 function node(o){let n;if(o.isSkinnedMesh)n=new THREE.SkinnedMesh(o.geometry,Array.isArray(o.material)?o.material.map(mat):mat(o.material));else if(o.isMesh){if(o.isInstancedMesh)throw Error('Unexpected instanced character mesh');n=new THREE.Mesh(o.geometry,Array.isArray(o.material)?o.material.map(mat):mat(o.material));}else if(o.isBone)n=new THREE.Bone();else if(o.isGroup)n=new THREE.Group();else n=new THREE.Object3D();
  n.name=o.name;n.position.copy(o.position);n.quaternion.copy(o.quaternion);n.scale.copy(o.scale);n.matrix.copy(o.matrix);n.matrixAutoUpdate=o.matrixAutoUpdate;n.visible=o.visible;n.castShadow=o.castShadow;n.receiveShadow=o.receiveShadow;n.frustumCulled=o.frustumCulled;n.renderOrder=o.renderOrder;n.layers.mask=o.layers.mask;n.userData=json(o.userData);nodes.set(o,n);
  for(const child of o.children)n.add(node(child));return n;}
 const root=node(foreign);root.updateMatrixWorld(true);
 for(const [o,n] of nodes)if(o.isSkinnedMesh&&o.skeleton){const old=o.skeleton;let sk=skeletons.get(old);if(!sk){const bones=old.bones.map(b=>nodes.get(b));if(bones.some(b=>!b))throw Error('Exact skeleton contains a bone outside the captured hierarchy');sk=new THREE.Skeleton(bones,old.boneInverses.map(m=>new THREE.Matrix4().copy(m)));skeletons.set(old,sk);}n.skeleton=sk;n.bindMode=o.bindMode;n.bindMatrix.copy(o.bindMatrix);n.bindMatrixInverse.copy(o.bindMatrixInverse);sk.update();}
 root.userData.g21NativeSkeletons=true;root.userData.g21NativeSkeletonStats={skinned:[...nodes.values()].filter(o=>o.isSkinnedMesh).length,materials:materials.size,textures:textures.size};
 return root;
}
function townRehomeRigGeometry(rig){
 if(rig.userData.g21GeometryRehomed)return rig.userData.g21GeometryRepair;
 const seen=new Map();let meshes=0,attributes=0,vertices=0,bytes=0,converted=0;
 rig.traverse(o=>{
  if(!o.isMesh||!o.geometry)return;
  const src=o.geometry;
  if(seen.has(src)){o.geometry=seen.get(src);meshes++;return;}
  const g=src.isInstancedBufferGeometry?new THREE.InstancedBufferGeometry():new THREE.BufferGeometry();
  if(src.isInstancedBufferGeometry)g.instanceCount=src.instanceCount;
  g.name=src.name||'';
  for(const [key,a] of Object.entries(src.attributes||{})){
   if(a?.array&&!(a.array instanceof Float32Array)&&Object.prototype.toString.call(a.array)==='[object Float32Array]')converted++;
   g.setAttribute(key,townLocalAttribute(a,key));attributes++;
  }
  if(src.index)g.setIndex(townLocalAttribute(src.index,'index'));
  for(const [key,arr] of Object.entries(src.morphAttributes||{})){
   g.morphAttributes[key]=arr.map((a,i)=>townLocalAttribute(a,key+'['+i+']'));
  }
  g.morphTargetsRelative=!!src.morphTargetsRelative;
  for(const group of src.groups||[])g.addGroup(group.start,group.count,group.materialIndex||0);
  if(src.drawRange)g.setDrawRange(src.drawRange.start,src.drawRange.count);
  try{g.userData=JSON.parse(JSON.stringify(src.userData||{}));}catch(_){g.userData={};}
  // New local GPU buffers; no silhouette, facial morph or bone data is altered.
  o.geometry=g;seen.set(src,g);
  meshes++;vertices+=g.attributes.position?.count||0;
  for(const a of Object.values(g.attributes))bytes+=a.array.byteLength;
 });
 rig.userData.g21GeometryRehomed=true;
 const stats={meshes,attributes,vertices,bytes,foreignFloatArrays:converted};
 rig.userData.g21GeometryRepair=stats;
 townDiag('GAME: BUFFER REALM REPAIRED',stats);
 return stats;
}

try{log('Downloading original Phase F Core…');const res=await fetch(new URL('../LANPASU_F_FullCustomization_Core.html',import.meta.url),{signal:AbortSignal.timeout(120000)});if(!res.ok)throw Error('Creator HTTP '+res.status);let html=await res.text();const anchor="report('bridgeReady','LANPASU E-C core initialized');";if(!html.includes(anchor)||!html.includes('window.LANPASU_CORE={'))throw Error('Creator bridge anchor missing');const base=new URL('../',import.meta.url).href;html=html.replace(/<head>/i,'<head><base href="'+base+'">').replace(anchor,CAPTURE_EXTENSION+'\n'+anchor).replace('  await coreLoadMotions();','  /* Motion source loaded separately by v011b. */');const infantStartup="  lanpasuInfantWearLoad().catch(e=>console.error('LANPASU infant outfit',e));";if(html.includes(infantStartup))html=html.replace(infantStartup,'  /* Adult capture only. */');const infantSyncStart='function lanpasuInfantWearSync(){\n if(!model)return;';if(html.includes(infantSyncStart))html=html.replace(infantSyncStart,'function lanpasuInfantWearSync(){\n if(lanpasuAgeYears>=12)return;\n if(!model)return;');frame=document.createElement('iframe');frame.style.cssText='position:absolute;width:2px;height:2px;left:-10000px;top:0;border:0;';document.body.append(frame);log('Starting real creator source…');frame.srcdoc=html;html=null;let api=null;for(let i=0;i<600;i++){api=frame.contentWindow?.LANPASU_CORE;if(api?.qa?.()?.loaded&&typeof api.captureG21==='function')break;api=null;await new Promise(r=>setTimeout(r,300));if(i%30===0)log('Waiting for original Phase F mesh · '+Math.round(i*.3)+'s');}if(!api)throw Error('Phase F creator did not finish loading');api.pauseRenderG21?.();log('Applying '+profile.firstName+' original 63-gene profile');let raw=await api.captureG21(profile);if(!raw?.userData?.lanpasuExactPhaseF)throw Error('Original capture unavailable');log('Rebinding exact geometry and skeleton in lab');let rig=h16NativeRig(raw);raw=null;return rig;}finally{frame?.remove();window.LANPASU_G21_DIAG=prior;}}
