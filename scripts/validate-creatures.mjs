/** Repeatable CPU reconstruction of the exact GPU positions, plus triangle clearance.
 * Run: node scripts/validate-creatures.mjs [--duration=180] [--step=1]
 * This does not replace actual renderer/motion review: it checks geometry and routes. */
import { build } from 'esbuild';
import * as THREE from 'three';
import { computeBoundsTree, acceleratedRaycast } from 'three-mesh-bvh';
import { mkdir, writeFile } from 'node:fs/promises';

const option=(name,fallback)=>Number(process.argv.find(a=>a.startsWith(`--${name}=`))?.split('=')[1]??fallback);
const duration=option('duration',180),step=option('step',1);
const gradient=()=>({addColorStop(){}});
globalThis.document={createElement:()=>({width:1,height:1,getContext:()=>({createLinearGradient:gradient,createRadialGradient:gradient,fillRect(){}})})};
globalThis.window={matchMedia:()=>({matches:false})};
const bundle=await build({entryPoints:['src/aquarium.ts'],bundle:true,format:'esm',platform:'node',write:false});
const {buildAquarium}=await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].text).toString('base64'));
const start=performance.now(),world=buildAquarium(),constructionMs=performance.now()-start;
world.scene.updateMatrixWorld(true);
const diagnostics=world.getCreatureDiagnostics(),anatomy=[],geometryErrors=[],boundErrors=[],motionErrors=[],envelopeErrors=[];
const geometries=new Set(),uniqueGeometryBytes={value:0};
const scratch=new Map(),position=new THREE.Vector3(),matrix=new THREE.Matrix4();
const rock=world.scene.getObjectByName('mountain'),wreck=world.scene.getObjectByName('wreck-hull');
const terrain=['seabed','sand-bank'].map(name=>world.scene.getObjectByName(name)).filter(Boolean);
const terrainMaximum=Math.max(...terrain.map(mesh=>new THREE.Box3().setFromObject(mesh).max.y))+.02;
const obstacles=[rock,wreck].filter(Boolean).map(mesh=>({mesh,inverse:new THREE.Matrix4().copy(mesh.matrixWorld).invert(),box:new THREE.Box3().setFromObject(mesh)}));
for(const mesh of [...obstacles.map(o=>o.mesh),...terrain]){
  mesh.geometry.boundsTree??=computeBoundsTree.call(mesh.geometry,{targetLeafSize:12});
  mesh.raycast=acceleratedRaycast;
}
const ray=new THREE.Raycaster(),rayDirection=new THREE.Vector3(.313,.887,.337).normalize();
function interior(point,mesh){
  ray.set(point,rayDirection);const hits=ray.intersectObject(mesh,false);let count=0,last=-1;
  for(const hit of hits)if(hit.distance-last>1e-5){count++;last=hit.distance;}
  return count%2===1;
}
function uniqueVertices(geometry){
  const attribute=geometry.attributes.position,keys=new Set(),indices=[];
  for(let v=0;v<attribute.count;v++){
    const key=[attribute.getX(v),attribute.getY(v),attribute.getZ(v)].join(',');
    if(!keys.has(key)){keys.add(key);indices.push(v);}
  }
  return indices;
}
for(const creature of diagnostics){
  const holder=world.scene.getObjectByName('creature:'+creature.key),meshes=[],motion=[];
  holder.traverse(node=>{
    if(!node.isMesh||!node.userData.creature)return;
    const geometry=node.geometry,attribute=geometry.attributes.position;
    for(const [name,attr] of Object.entries(geometry.attributes)){
      if(!Array.from(attr.array).every(Number.isFinite))geometryErrors.push({key:creature.key,node:node.name,attribute:name});
    }
    if(!geometries.has(geometry)){geometries.add(geometry);for(const attr of Object.values(geometry.attributes))uniqueGeometryBytes.value+=attr.array.byteLength;}
    const reconstructed=new THREE.BufferGeometry();reconstructed.setAttribute('position',new THREE.BufferAttribute(new Float32Array(attribute.array),3));
    if(geometry.index)reconstructed.setIndex(geometry.index.clone());
    scratch.set(node,{geometry:reconstructed,indices:uniqueVertices(geometry),initialVersion:attribute.version});
    meshes.push({name:node.name,vertices:attribute.count,triangles:(geometry.index?.count??attribute.count)/3});
    const data=node.userData.motion;
    if(data){
      let tip=0,score=-Infinity;
      for(let v=0;v<attribute.count;v++){
        const value=data.kind==='body-wave'?-attribute.getX(v):data.kind==='flex-wing'?Math.abs(attribute.getZ(v)):data.kind==='flex-tall'?Math.abs(attribute.getY(v)):-attribute.getY(v);
        if(value>score){tip=v;score=value;}
      }
      const rest=new THREE.Vector3().fromBufferAttribute(attribute,tip),range=new THREE.Box3();
      for(let t=0;t<=8;t+=.05){
        const displaced=data.sample(rest,t);range.expandByPoint(displaced);
        if(!displaced.toArray().every(Number.isFinite))motionErrors.push({key:creature.key,node:node.name,time:t});
        if(!geometry.boundingBox.containsPoint(displaced))boundErrors.push({key:creature.key,node:node.name,time:t,type:'shader-culling'});
      }
      const tipRange=range.getSize(new THREE.Vector3()).length();
      if(tipRange<.003)motionErrors.push({key:creature.key,node:node.name,type:'immobile-tip'});
      motion.push({name:node.name,kind:data.kind,tipTravelLocal:tipRange});
    }
  });
  anatomy.push({key:creature.key,species:creature.species,meshes,motion});
}

// Every geometric vertex is tested, after applying the same shader equations and
// articulated matrices used by the renderer. Exact BVH triangle intersection also
// catches a long fin crossing rock while its vertices lie on either side.
const routeStart=performance.now(),collisions=[],triangleContacts=[],bottomContacts=[];
let surfaceVertexProbes=0,trianglePairs=0,poses=0;
for(let time=0;time<=duration+1e-6;time+=step){
  world.animate(time,1/60);world.scene.updateMatrixWorld(true);poses++;
  for(const creature of diagnostics){
    const holder=world.scene.getObjectByName('creature:'+creature.key),envelope=world.getCreatureBounds(creature.key);
    const candidates=obstacles.filter(o=>o.box.intersectsBox(envelope));
    holder.traverse(node=>{
      if(!node.isMesh||!node.userData.creature)return;
      const stored=scratch.get(node),rest=node.geometry.attributes.position,motion=node.userData.motion,animated=stored.geometry.attributes.position;
      for(let v=0;v<rest.count;v++){
        position.fromBufferAttribute(rest,v);if(motion)position.copy(motion.sample(position,motion.uniforms.reefTime.value));
        animated.setXYZ(v,position.x,position.y,position.z);
        const worldPoint=position.clone().applyMatrix4(node.matrixWorld);
        if(!envelope.containsPoint(worldPoint))envelopeErrors.push({time,key:creature.key,node:node.name});
      }
      stored.geometry.computeBoundingBox();
      const localBounds=stored.geometry.boundingBox.clone().applyMatrix4(node.matrixWorld);
      for(const obstacle of candidates){
        if(!localBounds.intersectsBox(obstacle.box))continue;
        matrix.multiplyMatrices(obstacle.inverse,node.matrixWorld);trianglePairs++;
        if(obstacle.mesh.geometry.boundsTree.intersectsGeometry(stored.geometry,matrix)){
          triangleContacts.push({time,key:creature.key,node:node.name,obstacle:obstacle.mesh.name});
        }
        for(const vertex of stored.indices){
          position.fromBufferAttribute(animated,vertex).applyMatrix4(node.matrixWorld);surfaceVertexProbes++;
          if(interior(position,obstacle.mesh))collisions.push({time,key:creature.key,node:node.name,obstacle:obstacle.mesh.name,point:position.toArray()});
        }
      }
      // Compare the entire bottom-facing mesh to the actual triangulated sand,
      // rather than assuming a constant y=0 sea floor.
      if(localBounds.min.y<terrainMaximum){
        for(const vertex of stored.indices){
          position.fromBufferAttribute(animated,vertex).applyMatrix4(node.matrixWorld);if(position.y>terrainMaximum)continue;
          ray.set(new THREE.Vector3(position.x,80,position.z),new THREE.Vector3(0,-1,0));
          const floor=ray.intersectObjects(terrain,false)[0];
          if(floor&&position.y<floor.point.y-.02)bottomContacts.push({time,key:creature.key,node:node.name,belowBy:floor.point.y-position.y});
        }
      }
    });
  }
}
const immutableGeometry=[...scratch].every(([node,s])=>node.geometry.attributes.position.version===s.initialVersion);
const canonical=new Set(diagnostics.filter(d=>d.key!=='submarine').map(d=>d.key.startsWith('engineering-')?'engineering':d.key));
world.animate(0,1/60);const target=world.hits.find(h=>h.object.userData.key==='shotmake');world.setHovered(target);
for(let frame=0;frame<30;frame++)world.animate(0,1/60);
const selectedSkin=world.scene.getObjectByName('creature:shotmake').children[0].children[0].children[0].material;
const calmSelection=selectedSkin.emissive.g>.05;
const results={scope:'CPU reconstruction of shader positions, exact BVH triangle intersection, solid-interior ray parity, and actual sand heights. Discrete time samples; actual rendered appearance is a separate review.',
  durationSeconds:duration,stepSeconds:step,poses,constructionMs,routeTestMs:performance.now()-routeStart,
  canonicalProjectCount:canonical.size,creatureActors:diagnostics.length,uniqueCreatureGeometryCount:geometries.size,uniqueCreatureAttributeBytes:uniqueGeometryBytes.value,
  immutableGeometry,calmSelection,surfaceVertexProbes,trianglePairs,geometryErrors:geometryErrors.slice(0,20),motionErrors:motionErrors.slice(0,20),
  boundErrors:boundErrors.slice(0,20),envelopeErrorCount:envelopeErrors.length,envelopeErrors:envelopeErrors.slice(0,20),interiorCollisionCount:collisions.length,triangleContactCount:triangleContacts.length,bottomContactCount:bottomContacts.length,
  collisions:collisions.slice(0,30),triangleContacts:triangleContacts.slice(0,30),bottomContacts:bottomContacts.slice(0,30),anatomy};
await mkdir('output/review',{recursive:true});await writeFile('output/review/creature-validation.json',JSON.stringify(results,null,2));
const {anatomy:inventory,...summary}=results;console.log(JSON.stringify(summary,null,2));
world.dispose?.();for(const {geometry} of scratch.values())geometry.dispose();
if(canonical.size!==19||!immutableGeometry||!calmSelection||geometryErrors.length||motionErrors.length||boundErrors.length||envelopeErrors.length||collisions.length||triangleContacts.length||bottomContacts.length)process.exitCode=1;
