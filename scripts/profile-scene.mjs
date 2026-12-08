import { build } from 'esbuild';
import { writeFile, mkdir } from 'node:fs/promises';
import { performance } from 'node:perf_hooks';
import path from 'node:path';
import assert from 'node:assert/strict';
import { reviewBaseline } from './review-baseline.mjs';

const root=process.cwd(),baseline=await reviewBaseline();
const gradient=()=>({addColorStop(){}});
const document={createElement:()=>({width:1,height:1,getContext:()=>({createLinearGradient:gradient,createRadialGradient:gradient,fillRect(){}})})};
globalThis.document=document;
globalThis.window={matchMedia:()=>({matches:false})};
const results=[];
for(const [version,directory] of [['before',baseline],['after',root]]){
  const bundle=await build({stdin:{contents:"export {buildAquarium} from './aquarium';",resolveDir:path.join(directory,'src'),loader:'ts'},
    nodePaths:[path.join(root,'node_modules')],bundle:true,format:'esm',platform:'node',write:false});
  const module=await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].text).toString('base64'));
  const start=performance.now(),world=module.buildAquarium(),constructionMs=performance.now()-start;
  world.scene.updateMatrixWorld(true);
  const geometries=new Set(),materials=new Set(),textures=new Set();let triangles=0,meshes=0,points=0;
  const costs=node=>{let triangles=0,meshes=0;node.traverse(n=>{if(n.isMesh&&n.visible){meshes++;triangles+=(n.geometry.index?.count??n.geometry.attributes.position.count)/3;}});return {meshes,triangles};};
  world.scene.traverse(node=>{
    if(node.isMesh||node.isPoints){
      geometries.add(node.geometry);
      for(const material of Array.isArray(node.material)?node.material:[node.material]){
        materials.add(material);for(const value of Object.values(material))if(value?.isTexture)textures.add(value);
      }
      if(node.isMesh){meshes++;triangles+=(node.geometry.index?.count??node.geometry.attributes.position.count)/3;}
      else points+=node.geometry.attributes.position.count;
    }
  });
  let attributeBytes=0;
  for(const geometry of geometries){for(const attr of Object.values(geometry.attributes))attributeBytes+=attr.array.byteLength;attributeBytes+=geometry.index?.array.byteLength??0;}
  let textureRgbaBytes=0;for(const texture of textures)textureRgbaBytes+=(texture.image?.width??0)*(texture.image?.height??0)*4;
  const samples=[];for(let i=0;i<240;i++){const start=performance.now();world.animate(i/60);if(i>=60)samples.push(performance.now()-start);}
  samples.sort((a,b)=>a-b);
  const creatures=world.hits.filter((hit,index,hits)=>hits.findIndex(other=>other.label===hit.label)===index)
    .map(hit=>({key:hit.object.userData.key,label:hit.label,...costs(hit.visual)}));
  const environment=[];for(const name of ['mountain','seabed','sand-bank','established-coral','foot-scree','shipwreck','treasure-chest','distant-reefs','reef-discoveries']){
    const node=world.scene.getObjectByName(name);if(node)environment.push({name,...costs(node)});
  }
  results.push({version,scope:'Node CPU construction and update only; canvas creation stubbed, no renderer or GPU.',constructionMs,
    medianAnimationMs:samples[Math.floor(samples.length*.5)],p95AnimationMs:samples[Math.floor(samples.length*.95)],
    meshes,triangles,points,geometries:geometries.size,materials:materials.size,attributeBytes,textureRgbaBytes,
    textureNote:'RGBA base-level estimate; excludes mipmaps, drivers, BVH and shader storage.',creatures,environment});
  if(version==='after'){
    let released=0;geometries.forEach(geometry=>geometry.addEventListener('dispose',()=>released++));
    const disposal=world.dispose();world.dispose();
    assert.equal(released,geometries.size,'Every geometry must be released exactly once');
    assert.equal(world.scene.children.length,0,'Disposal must release scene references');
    results.at(-1).cleanup={...disposal,geometryDisposalEvents:released,idempotent:true,emptyScene:true};
  }
}
await mkdir('output/review',{recursive:true});await writeFile('output/review/source-performance.json',JSON.stringify(results,null,2));
console.log(JSON.stringify(results.map(({creatures,environment,...metrics})=>metrics),null,2));
