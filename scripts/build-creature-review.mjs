import { build } from 'esbuild';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { reviewBaseline } from './review-baseline.mjs';

const root = process.cwd();
const original = path.join(await reviewBaseline(),'src');
await mkdir('output/review', { recursive: true });
for (const [name, source] of [['before', original], ['after', root + '/src']]) {
  const result = await build({ stdin: { contents: `
import * as THREE from 'three';
import { buildAquarium } from './aquarium';
const world=buildAquarium();
const query=new URLSearchParams(location.search),only=query.get('animal');
if(only)document.body.classList.add('single');
const renderer=new THREE.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});
renderer.setPixelRatio(1); renderer.outputColorSpace=THREE.SRGBColorSpace;
renderer.domElement.style.cssText='position:fixed;inset:0;pointer-events:none';
document.body.append(renderer.domElement);
const seen=new Set(); const entries=[];
for(const hit of world.hits){
 const key=hit.object.userData.key.replace(/-\\d+$/,'');
 if(only&&only!==key)continue;
 if(seen.has(key))continue;seen.add(key);
 const cell=document.createElement('article');cell.dataset.key=key;
 cell.innerHTML='<header>'+hit.label+'</header><div class="stage"></div>';
 document.querySelector('main').append(cell);
 const scene=new THREE.Scene();scene.background=new THREE.Color('#183f4b');
 scene.add(new THREE.HemisphereLight('#e0f4ef','#2f4c60',1.7));
 const light=new THREE.DirectionalLight('#fff0d7',2.2);light.position.set(-4,8,6);scene.add(light);
 const container=new THREE.Group();container.add(hit.visual);scene.add(container);
 hit.visual.position.set(0,0,0);hit.visual.rotation.set(0,0,0);
 const bounds=new THREE.Box3().setFromObject(hit.visual);const size=bounds.getSize(new THREE.Vector3());
 const center=bounds.getCenter(new THREE.Vector3());
 container.scale.setScalar(3.2/Math.max(size.x,size.y,size.z));
 hit.visual.position.sub(center);
 const camera=new THREE.PerspectiveCamera(34,1,.01,80);
 const angle=query.get('angle');
 camera.position.set(...(angle==='top'?[0,6.8,.01]:angle==='front'?[6.8,1.1,0]:[1.3,2.4,6.8]));camera.lookAt(0,0,0);
 entries.push({cell,scene,camera,container});
}
const fixed=query.get('t');let phase=fixed===null?0:Number(fixed),playing=fixed===null,last=performance.now();
const play=document.querySelector('button'),scrub=document.querySelector('input');
play.textContent=playing?'Pause':'Play';
play.onclick=()=>{playing=!playing;play.textContent=playing?'Pause':'Play';};
scrub.oninput=()=>{phase=Number(scrub.value);playing=false;play.textContent='Play';};
renderer.setAnimationLoop(now=>{
 if(playing)phase+=Math.min((now-last)/1000,.05);last=now;scrub.value=String(phase%10);world.animate(phase);
 renderer.setSize(innerWidth,innerHeight,false);renderer.setScissorTest(false);renderer.clear();renderer.setScissorTest(true);
 for(const {cell,scene,camera} of entries){
  const r=cell.querySelector('.stage').getBoundingClientRect();
  if(r.bottom<0||r.top>innerHeight)continue;
  renderer.setViewport(r.left,innerHeight-r.bottom,r.width,r.height);
  renderer.setScissor(r.left,innerHeight-r.bottom,r.width,r.height);
  camera.aspect=r.width/r.height;camera.updateProjectionMatrix();renderer.render(scene,camera);
 }
 document.documentElement.dataset.ready='true';
});
`, resolveDir: source, sourcefile: 'creature-review.ts', loader: 'ts' }, bundle: true,
    format: 'esm', write: false, nodePaths: [path.join(root, 'node_modules')], minify: true });
  await writeFile(`output/review/creatures-${name}.html`, `<!doctype html><html><head><meta charset="utf-8"><title>Reef creature review ${name}</title><style>*{box-sizing:border-box}html{background:#102b35;color:#edf4ed;font-family:system-ui}body{margin:0;padding:12px}main{display:grid;grid-template-columns:repeat(4,1fr);gap:8px}article{border:1px solid #53727b;min-width:0}header{position:relative;z-index:2;font-size:12px;padding:8px;background:#163641;min-height:45px}.stage{height:190px}h1{font-size:18px;margin:0 0 8px;position:relative;z-index:2}.controls{position:relative;z-index:2;display:flex;gap:12px;align-items:center;margin-bottom:10px;font-size:12px}button{background:#204e5e;color:white;border:1px solid #a8c7cd;padding:6px 18px;cursor:pointer}.single main{grid-template-columns:1fr}.single .stage{height:calc(100vh - 140px)}input{width:180px}button:focus-visible,input:focus-visible{outline:2px solid #ffda8a}</style></head><body><h1>Individual creatures · ${name}</h1><div class="controls"><button type="button">Pause</button><label>Animation time <input aria-label="Animation time" type="range" min="0" max="10" step=".01" value="0"></label><span>Isolated lighting for anatomy and motion review</span></div><main></main><script type="module">${result.outputFiles[0].text}</script></body></html>`);
}
