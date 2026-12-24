import { MarchingCubes } from 'three/addons/objects/MarchingCubes.js';
import * as THREE from 'three/webgpu';
import { abs, attribute, clamp, cos, cross, dot, float, fract, instancedBufferAttribute, length, max as tslMax, min as tslMin, mix as tslMix, positionGeometry, sign, sin, smoothstep, step, uniform, vec3 } from 'three/tsl';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import names from './project-names.json';
import { accelerateTerrain } from './reef-raycast';
import { polishReefEnvironment, refineSandGeometry, reefStoneColor } from './reef-environment';
import type { CreatureModel, CreatureModels } from './reef-models';

/** Procedural reef and animated portfolio creatures for the standalone scene preview. */
type Creature = { key: string; species: string; holder: THREE.Group; visual: THREE.Group; anim: (t: number) => void; move: (t: number) => void; hover: number; materials: Skin[]; restBounds: THREE.Box3; radius: number; gait?: Gait;
  /** Pufferfish inflation uniforms and the eased hover level (0 rest .. 1 fully puffed). */
  puffs?: THREE.UniformNode<number>[]; puffLevel?: number;
  /** Default motion layer: species secondary motion, eased hover turn and fin flare uniforms. */
  life?: Life; look?: number; lift?: number; fins?: { u: THREE.UniformNode<number>; base: number }[]; holds?: THREE.UniformNode<number>[]; stroke?: number; flash?: number;
  /** Behaviour layer (round 4): every motion uniform by name, the eased signature level and its clock, the selection
   * reaction clock (-1 idle), which side the viewer is on, the propeller's extra spin and the shy drift (offset, velocity). */
  u?: MotionUniforms; sig?: number; sigClock?: number; react?: number; side?: number; viewYaw?: number; spin?: number;
  shy?: { o: THREE.Vector3; v: THREE.Vector3; max: number; up: number; active: boolean } };
/** Secondary motion applied to a creature's `visual` group (never its route): body recoil yaw in
 * time with the tail beat, heave and nod from power strokes, rolls, and idle looks and nibbles.
 * Angles in radians; `heave` is a fraction of the body radius. Pure functions of t (hover aside). */
type Life = { wave?: number; yaw?: number; heave?: number; nod?: number; roll?: number; rollRate?: number; scull?: number;
  look?: number; nibble?: number; sway?: number; flash?: boolean; stroke?: number; skew?: number; strokeLag?: number; hold?: boolean; turn?: number };
/** Motion-coupled stroke state (default motion only). `clock` is the integral of beat frequency, so
 * the tail phase never jumps; `effort` scales stroke amplitude (never above the modelled value);
 * `turn`/`speed` are rewritten each frame from the path (pure functions of t). */
type Gait = { clock: (t: number) => number; effort: (t: number) => number; bendGain: number; turn: number; speed: number; length: number;
  /** Wanderers: how fully the route has eased into a hover (0 swimming .. 1 hanging still). */
  idle?: (t: number) => number;
  /** Rate of change of `turn` (1/s²), when the mover measures it. */
  turnChange?: number;
  /** Optional soft dead band and cap on the turn bend (fraction of body length); defaults 0 and .04. */
  bendDead?: number; bendCap?: number;
  amps: { u: THREE.UniformNode<number>; base: number }[]; turns: THREE.UniformNode<number>[] };
/** `?swim=classic` restores the previous routes and constant-rate strokes for A/B comparison. */
const classicSwim = typeof location !== 'undefined' && new URLSearchParams(location.search).get('swim') === 'classic';
/** Hand-animated motion layer (round 3): species body mechanics, asymmetric power strokes, recoil,
 * idle behaviours and hover reactions. `?anim=classic` (and `?swim=classic`) restore the previous strokes. */
const ANIM = !classicSwim && !(typeof location !== 'undefined' && new URLSearchParams(location.search).get('anim') === 'classic');
/** Power-stroke timing: a phase warp that spends less time in the drive half of a cycle (around
 * phase pi) and more in the recovery half. Pure function of the phase, mirrored in TSL. */
const skew=(phase:number,a:number)=>phase-a*Math.sin(phase);
/** Round 3b second pass (subtler hover tint, slower glide fold, submarine prop wash); `?p2=classic` keeps round 3a. */
const P2 = !(typeof location !== 'undefined' && new URLSearchParams(location.search).get('p2') === 'classic');
/** Glide-fold window (s) and Hann weights: the fold follows a windowed average of the pace, so the
 * flippers ease in and out over ~2.5 s instead of folding in ~1 s. Still a pure function of t. */
const HOLD_WINDOW=5.5, HOLD_TAPS=[...Array(9)].map((_,k)=>.5-.5*Math.cos(2*Math.PI*(k+1)/10));
const HOLD_SUM=HOLD_TAPS.reduce((a,b)=>a+b,0);
/** Pufferfish inflate / deflate time on hover (s). */
const PUFF_TIME=.4;
/** Round 4 behaviour layer: a signature hover move per animal, a short reaction when one is selected, and shy
 * drift away from a very close free camera. Default motion only; `?behave=classic` keeps the round 3 hover. */
const BEHAVE = ANIM && !(typeof location !== 'undefined' && new URLSearchParams(location.search).get('behave') === 'classic');
/** Signature ease in / out time (s), selection reaction length (s). */
const SIG_TIME=.45, REACT_TIME=.6;
/** Creature skins: classic Phong (auto-converted by WebGPURenderer) or Phong node materials with GPU motion. */
type Skin = THREE.MeshPhongMaterial | THREE.MeshPhongNodeMaterial;
type HitTarget = { object: THREE.Object3D; label: string; visual: THREE.Object3D };

// small helpers
// ---------------------------------------------------------------------------------------------
type Geo=THREE.BufferGeometry;
type V3=[number,number,number];
const col=(hex:string)=>new THREE.Color(hex);
const hash=(n:number)=>{const s=Math.sin(n*127.1+311.7)*43758.5453;return s-Math.floor(s);};
const clamp01=(v:number)=>Math.max(0,Math.min(1,v));
const smooth=(a:number,b:number,v:number)=>{const t=clamp01((v-a)/(b-a));return t*t*(3-2*t);};
const mix=(a:THREE.Color,b:THREE.Color,t:number)=>a.clone().lerp(b,t);

/** Environment fallback. Animals receive individually tuned skins in prepareCreature. */
const bodyMat=new THREE.MeshLambertMaterial({vertexColors:true,flatShading:true,side:THREE.DoubleSide});

function finish(g:Geo,colorAt:(x:number,y:number,z:number,face:number)=>THREE.Color){
  if(g.index)g=g.toNonIndexed();
  const pos=g.getAttribute('position');const colors=new Float32Array(pos.count*3);
  for(let t=0;t<pos.count;t+=3){
    const cx=(pos.getX(t)+pos.getX(t+1)+pos.getX(t+2))/3,cy=(pos.getY(t)+pos.getY(t+1)+pos.getY(t+2))/3,cz=(pos.getZ(t)+pos.getZ(t+1)+pos.getZ(t+2))/3;
    const c=colorAt(cx,cy,cz,t/3);
    for(let k=0;k<3;k++){colors[(t+k)*3]=c.r;colors[(t+k)*3+1]=c.g;colors[(t+k)*3+2]=c.b;}
  }
  g.setAttribute('color',new THREE.BufferAttribute(colors,3));
  g.deleteAttribute('uv');g.computeVertexNormals();return g;
}
const shade=(c:THREE.Color,face:number,amount:number,seedN=0)=>c.clone().multiplyScalar(1+(hash(face*3.17+seedN)-.5)*amount);

interface BlobO{
  s:V3;p?:V3;r?:V3;top:string;belly?:string;bellyAt?:number;detail?:number;kind?:'ico'|'octa'|'tetra'|'box';
  warp?:(v:THREE.Vector3)=>void;jit?:number;seed?:number;color?:(x:number,y:number,z:number,face:number)=>THREE.Color;
}
/** A faceted ellipsoid (or octahedron, tetrahedron, rounded box) with its colours baked in. */
function blob(o:BlobO):Geo{
  let g:Geo;
  if(o.kind==='octa')g=new THREE.OctahedronGeometry(1,o.detail??0);
  else if(o.kind==='tetra')g=new THREE.TetrahedronGeometry(1,o.detail??0);
  else if(o.kind==='box')g=new THREE.BoxGeometry(2,2,2,2,2,2);
  else g=new THREE.IcosahedronGeometry(1,o.detail??1);
  if(g.index)g=g.toNonIndexed();
  const pos=g.getAttribute('position');const v=new THREE.Vector3();
  for(let i=0;i<pos.count;i++){
    v.fromBufferAttribute(pos,i);
    if(o.kind==='box'){const k=.38;v.multiplyScalar(1-k).addScaledVector(v.clone().normalize(),1.18*k);}
    o.warp?.(v);
    pos.setXYZ(i,v.x,v.y,v.z);
  }
  const top=col(o.top),belly=col(o.belly??o.top),at=o.bellyAt??-.2;
  g=finish(g,(x,y,z,f)=>o.color?o.color(x,y,z,f):shade(top.clone().lerp(belly,1-smooth(at-.13,at+.13,y)),f,o.jit??.085,o.seed??0));
  const m=new THREE.Matrix4().compose(new THREE.Vector3(...(o.p??[0,0,0])),new THREE.Quaternion().setFromEuler(new THREE.Euler(...(o.r??[0,0,0]))),new THREE.Vector3(...o.s));
  g.applyMatrix4(m);g.computeVertexNormals();return g;
}
/** A thin triangular fin: three corners and a thickness. */
function fin(a:V3,b:V3,c:V3,hex:string,th=.05,jit=.1):Geo{
  const A=new THREE.Vector3(...a), B=new THREE.Vector3(...b), C=new THREE.Vector3(...c);
  const normal=new THREE.Vector3().crossVectors(B.clone().sub(A),C.clone().sub(A)).normalize();
  const center=A.clone().add(B).add(C).multiplyScalar(1/3);
  const rim:THREE.Vector3[]=[];
  // Sweep the tips and soften the corners while retaining a broad fin root.
  for(const [from,to,bulge] of [[A,B,.11],[B,C,.19],[C,A,.02]] as const){
    const mid=from.clone().lerp(to,.5);
    const control=mid.clone().addScaledVector(mid.clone().sub(center),bulge);
    for(let i=0;i<8;i++){
      const t=.045+.91*i/8;
      rim.push(from.clone().multiplyScalar((1-t)**2).addScaledVector(control,2*t*(1-t)).addScaledVector(to,t*t));
    }
  }
  const crest=center.clone().addScaledVector(normal,th*.60);
  const keel=center.clone().addScaledVector(normal,-th*.40);
  const tris:THREE.Vector3[]=[];
  // An intermediate ring gives each face a curved cross section from root to edge.
  const upperRim=rim.map(point=>center.clone().lerp(point,.58).addScaledVector(normal,th*.49));
  const lowerRim=rim.map(point=>center.clone().lerp(point,.58).addScaledVector(normal,-th*.31));
  for(let i=0;i<rim.length;i++){
    const next=(i+1)%rim.length;
    const p=rim[i],q=rim[next];
    const u=upperRim[i],v=upperRim[next];
    const l=lowerRim[i],m=lowerRim[next];
    tris.push(crest,u,v,u,p,q,u,q,v,keel,m,l,l,q,p,l,m,q);
  }
  const base=col(hex);
  return finish(new THREE.BufferGeometry().setFromPoints(tris),(x,y,z,f)=>{
    const distance=Math.hypot(x-B.x,y-B.y,z-B.z)/Math.max(.01,A.distanceTo(B));
    return shade(base,f,jit*.48,9).multiplyScalar(.86+.24*Math.min(distance,1));
  });
}
/** A cone/spike from a base centre along a direction. */
function spike(c:V3,dir:V3,r:number,len:number,hex:string,seg=4):Geo{
  const g=new THREE.ConeGeometry(r,len,seg,1,true);g.translate(0,len/2,0);
  const q=new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),new THREE.Vector3(...dir).normalize());
  g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(...c),q,new THREE.Vector3(1,1,1)));
  const base=col(hex);return finish(g,(_x,_y,_z,f)=>shade(base,f,.12,4));
}
const merge=(parts:Geo[])=>{const g=mergeGeometries(parts,false)!;g.computeBoundingSphere();return g;};
const piece=(parts:Geo[])=>new THREE.Mesh(merge(parts),bodyMat);
const eyes=(x:number,y:number,z:number,r=.06):Geo[]=>[-1,1].flatMap(side=>[
  blob({s:[r*1.13,r*1.08,r*.60],p:[x,y,z*side],top:'#dcae70',detail:1,jit:.05}),
  blob({s:[r*.75,r*.84,r*.42],p:[x+r*.10,y,(z+r*.36)*side],top:'#101b29',detail:1,jit:.04}),
  blob({s:[r*.23,r*.24,r*.12],p:[x+r*.29,y+r*.34,(z+r*.70)*side],top:'#fff9df',detail:1,jit:0}),
]);
// ---------------------------------------------------------------------------------------------
// creatures. Every builder returns an object facing +x, plus a function that animates it at time t.
// ---------------------------------------------------------------------------------------------
interface Built{root:THREE.Group;anim:(t:number)=>void;}
type MotionUniforms=Record<string,THREE.UniformNode<number>>;
type ShaderVec3=THREE.Node;
/** GPU motion leaves rest geometry immutable. Flat-shaded Phong normals come from screen-space
 * derivatives of the displaced view position, preserving moving faceted silhouettes.
 * `position` is a TSL expression of the displaced local position (was a GLSL begin_vertex hook). */
function deform(mesh:THREE.Mesh,kind:string,position:ShaderVec3,
  uniforms:MotionUniforms,padding:V3,sample:(p:THREE.Vector3,t:number,index?:number)=>THREE.Vector3){
  const material=new THREE.MeshPhongNodeMaterial({vertexColors:true,flatShading:true,
    side:THREE.DoubleSide,shininess:18,specular:'#355561'});
  material.positionNode=position;
  material.userData.creatureSkin=true;
  mesh.material=material;
  // Shadow maps are not enabled, so the old custom depth material (shadow-only) is not needed.
  mesh.geometry.computeBoundingBox();mesh.geometry.computeBoundingSphere();
  // Culling, proxies, and route envelopes include the maximum shader displacement.
  mesh.geometry.boundingBox!.expandByVector(new THREE.Vector3(...padding));
  mesh.geometry.boundingSphere!.radius+=Math.hypot(...padding);
  mesh.userData.motion={kind,uniforms,padding,sample};
  mesh.name=`${kind}-skin`;
  return (t:number)=>{uniforms.reefTime.value=t;};
}

/** A stiffer head and an increasing posterior wave. The slow envelope creates recovery
 * strokes and short glides without switching the animation on and off. */
function swimmer(parts:Geo[]|Geo, frequency:number, amplitude:number,tailStart=.26):Built{
  const root=new THREE.Group(),mesh=Array.isArray(parts)?piece(parts):new THREE.Mesh(parts,bodyMat);root.add(mesh);
  mesh.geometry.computeBoundingBox();
  const {min,max}=mesh.geometry.boundingBox!;
  const length=max.x-min.x, displacement=amplitude*length;
  const uniforms={reefTime:uniform(0),reefFrequency:uniform(frequency),
    reefAmplitude:uniform(displacement),reefHead:uniform(max.x),reefLength:uniform(length),reefTailStart:uniform(tailStart),
    reefTurn:uniform(0),reefWave:uniform(3)};
  const {reefTime,reefFrequency,reefAmplitude,reefHead,reefLength,reefTailStart,reefTurn,reefWave}=uniforms;
  const along=clamp(reefHead.sub(positionGeometry.x).div(reefLength),0,1);
  const bend=tslMax(0,along.sub(reefTailStart).div(float(1).sub(reefTailStart)));
  const effort=float(.72).add(float(.28).mul(smoothstep(-.5,.8,sin(reefTime.mul(.63)))));
  const vertex=positionGeometry.add(vec3(0,0,reefAmplitude.mul(bend).mul(bend).mul(effort)
    .mul(sin(reefTime.mul(reefFrequency).sub(along.mul(reefWave))))
    // Turning: the posterior body curves toward the inside of the turn (0 in classic motion).
    .add(reefTurn.mul(reefLength).mul(bend).mul(bend))));
  const animate=deform(mesh,'body-wave',vertex,uniforms,[0,0,displacement],(p,t)=>{
    const along=clamp01((max.x-p.x)/length),bend=Math.max(0,(along-tailStart)/(1-tailStart));
    return p.clone().add(new THREE.Vector3(0,0,uniforms.reefAmplitude.value*bend*bend*(.72+.28*smooth(-.5,.8,Math.sin(t*.63)))*Math.sin(t*frequency-uniforms.reefWave.value*along)
      +uniforms.reefTurn.value*length*bend*bend));
  });
  return {root,anim:animate};
}

/** Flexible ray wings and tall sunfish fins delay their tips behind the attached root. */
function flexibleFin(group:THREE.Group,axis:'wing'|'tall',phase:number,frequency:number,amplitude:number){
  const mesh=group.children[0] as THREE.Mesh;
  const uniforms={reefTime:uniform(0),reefPhase:uniform(phase),reefFrequency:uniform(frequency),reefAmplitude:uniform(amplitude)};
  const {reefTime,reefPhase,reefFrequency,reefAmplitude}=uniforms;
  const span=axis==='wing'?tslMax(0,abs(positionGeometry.z).sub(.30)):tslMax(0,abs(positionGeometry.y));
  const shift=reefAmplitude.mul(span).mul(span).mul(sin(reefTime.mul(reefFrequency).sub(span.mul(axis==='wing'?.9:1.2)).add(reefPhase)));
  const vertex=positionGeometry.add(axis==='wing'?vec3(0,shift,0):vec3(0,0,shift));
  const padding:V3=axis==='wing'?[0,amplitude*2.7**2,0]:[0,0,amplitude];
  const move=deform(mesh,`flex-${axis}`,vertex,uniforms,padding,(p,t)=>{
    const span=Math.max(0,Math.abs(axis==='wing'?p.z:p.y)-(axis==='wing'?.30:0));
    const shift=uniforms.reefAmplitude.value*span*span*Math.sin(t*frequency-span*(axis==='wing'?.9:1.2)+phase);
    return p.clone().add(new THREE.Vector3(0,axis==='wing'?shift:0,axis==='tall'?shift:0));
  });
  return move;
}

/** Small steering fins, attached to the operculum, flutter independently of the tail. */
function steeringFins(fish:Built,at:V3,length:number,color:string,frequency:number,amplitude=.28):Built{
  const fins=[-1,1].map(side=>flap(fish.root,[sculptFin([
    [.03,.035,-side*.025],[-length*.30,length*.22,side*length*.33],
    [-length*.83,length*.12,side*length*.71],[-length,-length*.17,side*length*.64],
    [-length*.69,-length*.34,side*length*.39],[-length*.13,-length*.15,0]],
    [0,1,0],length*.05,finPaint(color))],[at[0],at[1],at[2]*side]));
  fins.forEach((fin,i)=>{fin.name=`pectoral-${i===0?'port':'starboard'}`;});
  return {root:fish.root,anim(t){fish.anim(t);fins.forEach((fin,i)=>{
    const side=i*2-1,phase=t*frequency+i*.35;
    fin.rotation.y=side*(.12+amplitude*Math.sin(phase));
    fin.rotation.x=side*.10*Math.cos(phase-.4);
  });}};
}

const speciesByProject:Record<string,string>={futwar:'Whale shark',game:'Hammerhead shark',spotify:'Sea turtle',
  rag:'Manatee',gas:'Manta ray',kaggle:'Jellyfish',ds310project2:'Sailfish',lineup:'Ocean sunfish',
  shotmake:'Bluefin tuna',purchase:'Squid',allstar:'Mahi-mahi',letterboxd:'Octopus',skillissue:'Lionfish',
  moneyball:'Longnose butterflyfish',archetypes:'Longhorn cowfish',singapore:'Napoleon wrasse',
  nbawins:'Clown triggerfish',macropad:'Clownfish',submarine:'Yellow submarine',
  aisafety:'White-spotted puffer',kotc:'Red king crab',goldgamer:'Golden seahorse'};

/** Skin response stays restrained: silver fish catch broad cool highlights while the
 * turtle and manatee remain matte. No identity-changing texture replacement. */
function prepareCreature(root:THREE.Group,key:string){
  const materials:Skin[]=[];
  const silver=key==='shotmake'||key==='lineup'||key.startsWith('engineering');
  // GLB animals carry their skin choice: 'matte' (turtle-v1 look), 'silver' (sardines) or 'site'.
  const modelSkin=root.userData.skin as 'matte'|'silver'|'site'|undefined;
  const matte=modelSkin?modelSkin==='matte':key==='rag'||key==='spotify';
  const seen=new Map<THREE.Material,Skin>();
  root.traverse(node=>{
    node.userData.creatureKey=key;node.userData.creature=true;
    if(!(node instanceof THREE.Mesh))return;
    const source=node.material as THREE.Material;
    // Self-lit parts (the submarine's porthole glow) keep their unlit material and no hover tint.
    if(source.userData.unlit){if(!node.name)node.name=`${key}-glow`;return;}
    let skin=seen.get(source);
    if(!skin){
      if(source instanceof THREE.MeshPhongMaterial||source instanceof THREE.MeshPhongNodeMaterial)skin=source;
      else{
        skin=new THREE.MeshPhongMaterial({vertexColors:true,flatShading:true,side:THREE.DoubleSide,
          transparent:source.transparent,opacity:source.opacity,depthWrite:source.depthWrite});
      }
      const role=source.userData.anatomyRole;
      skin.shininess=role==='glass'?56:role==='carapace'?14:matte?6:silver?38:key==='submarine'?26:17;
      skin.specular.set(role==='glass'?'#8eb6c6':role==='carapace'?'#3d4b38':matte?'#202a29':silver?'#7598a6':'#3a5e68');
      skin.userData.creatureSkin=true;skin.userData.baseEmissive='#000000';
      seen.set(source,skin);materials.push(skin);
    }
    node.material=skin;node.castShadow=true;node.receiveShadow=true;
    if(!node.name)node.name=`${key}-anatomy`;
  });
  return materials;
}
/** Pivot groups for flapping fins or flippers; `side` is +1 for the z>0 side. */
function flap(parent:THREE.Object3D,parts:Geo[],at:V3):THREE.Group{const g=new THREE.Group();g.position.set(...at);g.add(piece(parts));parent.add(g);return g;}

type Section = [x:number, height:number, width:number, centerY:number];

function loft(sections: Section[], paint: Parameters<typeof finish>[1], sides=18, maxStep=Infinity):Geo {
  const samples:Section[]=[sections[0]];
  for(let i=1;i<sections.length;i++){
    const from=sections[i-1],to=sections[i];
    const steps=Math.max(1,Math.ceil(Math.abs(to[0]-from[0])/maxStep));
    for(let j=1;j<=steps;j++)samples.push(from.map((value,k)=>THREE.MathUtils.lerp(value,to[k],j/steps)) as Section);
  }
  const rings=samples.map(([x,height,width,centerY])=>
    Array.from({length:sides},(_,i)=>{
      const angle=i/sides*Math.PI*2;
      return new THREE.Vector3(x,centerY+height*Math.cos(angle),width*Math.sin(angle));
    }));
  const faces:THREE.Vector3[]=[];
  for(let i=0;i<rings.length-1;i++){
    for(let j=0;j<sides;j++){
      const k=(j+1)%sides;
      faces.push(rings[i][j],rings[i+1][j],rings[i][k],
        rings[i][k],rings[i+1][j],rings[i+1][k]);
    }
  }
  return finish(new THREE.BufferGeometry().setFromPoints(faces),paint);
}

/** Sculpt a fin from its complete outline, with a raised center and a thin rim. */
function sculptFin(outline: V3[], axis: V3, thickness: number, paint: Parameters<typeof finish>[1]): Geo {
  const rim=outline.map(point=>new THREE.Vector3(...point));
  const center=rim.reduce((sum,point)=>sum.add(point),new THREE.Vector3()).divideScalar(rim.length);
  const normal=new THREE.Vector3(...axis).normalize();
  const winding=rim.reduce((sum,point,i)=>sum.add(point.clone().sub(center).cross(rim[(i+1)%rim.length].clone().sub(center))),new THREE.Vector3());
  if(winding.dot(normal)<0)rim.reverse();
  const top=center.clone().addScaledVector(normal,thickness);
  const bottom=center.clone().addScaledVector(normal,-thickness*.65);
  const ridge=rim.map(point=>center.clone().lerp(point,.56).addScaledVector(normal,thickness*.65));
  const faces:THREE.Vector3[]=[];
  for(let i=0;i<rim.length;i++){
    const j=(i+1)%rim.length;
    faces.push(top,ridge[i],ridge[j],ridge[i],rim[i],rim[j],ridge[i],rim[j],ridge[j],bottom,rim[j],rim[i]);
  }
  return finish(new THREE.BufferGeometry().setFromPoints(faces),paint);
}

const finPaint=(hex:string)=>{const color=col(hex);return (_x:number,_y:number,_z:number,f:number)=>shade(color,f,.10);};

function countershade(top:string, underside:string, belly:number) {
  const back=col(top), pale=col(underside);
  return (_x:number,y:number,_z:number,face:number)=>
    shade(mix(pale,back,smooth(belly-.08,belly+.08,y)),face,.075);
}

/** A narrow opercular crease sampled on the body ellipse, rather than a detached
 * vertical bar. Each species supplies its actual shoulder cross section. */
function gillArc(x:number,cy:number,height:number,width:number,side:number,hex:string,sweep=.04,thickness=.008):Geo{
  const points:THREE.Vector3[]=[];
  for(let j=0;j<=12;j++){
    const t=j/12,angle=1.12+1.02*t;
    const px=x-sweep*Math.sin(Math.PI*t*.7),py=cy+Math.cos(angle)*height,pz=side*Math.sin(angle)*(width+.004);
    const edge=thickness*Math.sin(Math.PI*t);
    points.push(new THREE.Vector3(px-edge,py,pz),new THREE.Vector3(px+edge,py,pz));
  }
  const triangles:THREE.Vector3[]=[];
  for(let j=0;j<24;j+=2)triangles.push(points[j],points[j+1],points[j+2],points[j+1],points[j+3],points[j+2]);
  return finish(new THREE.BufferGeometry().setFromPoints(triangles),()=>col(hex));
}

function whaleShark():Built {
  const blue='#344e63', ivory='#d6dfd9';
  const profile:Section[]=[
    [2.13,0,0,-.11],[2.13,.105,.44,-.11],[2.08,.19,.52,-.095],[1.93,.31,.65,-.055],
    [1.64,.43,.72,-.015],[1.23,.49,.73,0],[.72,.51,.68,.01],
    [.18,.47,.58,.015],[-.39,.39,.47,.02],[-.91,.3,.36,.025],
    [-1.38,.23,.27,.035],[-1.8,.155,.18,.045],[-2.15,.095,.10,.055],
    [-2.44,.065,.066,.065],[-2.57,0,0,.07],
  ];
  const paint=countershade(blue,ivory,-.16);
  const details:Geo[]=[
    loft(profile,paint,22),
    blob({s:[.028,.043,.435],p:[2.145,-.14,0],top:'#142331',detail:3}),
    blob({s:[.038,.027,.43],p:[2.145,-.188,0],top:ivory,detail:3}),
    ...[-1,1].flatMap(side=>[
      blob({s:[.049,.035,.021],p:[1.94,-.031,side*.642],top:'#101d27',detail:2,jit:.03}),
      blob({s:[.012,.011,.006],p:[1.952,-.018,side*.660],top:'#a6bcc3',detail:1,jit:0}),
    ]),
    sculptFin([[.61,.33,0],[.38,.68,0],[.05,1.05,0],[-.23,1.16,0],[-.31,.91,0],[-.38,.62,0],[-.71,.23,0]],[0,0,1],.064,finPaint(blue)),
    fin([-1.18,.13,0],[-1.64,.49,0],[-1.87,.08,0],blue,.052),
    fin([-2.28,.06,0],[-3.14,1.08,0],[-2.76,.045,0],blue,.08),
    fin([-2.28,.072,0],[-2.94,-.81,0],[-2.76,.085,0],blue,.08),
  ];
  for(const side of [-1,1]){
    details.push(fin([.94,-.19,side*.37],[.05,-.65,side*1.64],[-.43,-.19,side*.30],blue,.11));
    details.push(fin([-.97,-.145,side*.22],[-1.56,-.33,side*.66],[-1.65,-.095,side*.13],blue,.06));
    // Low lateral keels lead into the strongly attached caudal peduncle.
    details.push(sculptFin([[-1.75,.07,side*.15],[-2.12,.075,side*.18],[-2.47,.07,side*.065],[-2.12,.035,side*.105]],
      [0,1,0],.016,finPaint('#476578')));
    for(let i=0;i<5;i++){
      const x=1.48-i*.123;
      const width=x>1.23 ? THREE.MathUtils.lerp(.73,.72,(x-1.23)/.41) : THREE.MathUtils.lerp(.68,.73,(x-.72)/.51);
      const gill: THREE.Vector3[]=[];
      for(let j=0;j<=8;j++){
        const t=j/8, angle=side*(1.45+.64*t);
        const sweep=x-.095*Math.sin(t*Math.PI*.65);
        const z=Math.sin(angle)*(width+.004);
        const y=.475*Math.cos(angle);
        gill.push(new THREE.Vector3(sweep-.012*Math.sin(Math.PI*t),y,z),
          new THREE.Vector3(sweep+.012*Math.sin(Math.PI*t),y,z));
      }
      const faces: THREE.Vector3[]=[];
      for(let j=0;j<16;j+=2)faces.push(gill[j],gill[j+1],gill[j+2],gill[j+1],gill[j+3],gill[j+2]);
      details.push(finish(new THREE.BufferGeometry().setFromPoints(faces),()=>col('#283e50')));
    }
  }
  // Place spots against the same sampled surface that defines the body.
  for(let i=1;i<profile.length-2;i++){
    const [x0,h0,w0,y0]=profile[i], [x1,h1,w1,y1]=profile[i+1];
    for(let row=0;row<3;row++){
      const t=(row+.5)/3;
      const x=THREE.MathUtils.lerp(x0,x1,t);
      const height=THREE.MathUtils.lerp(h0,h1,t), width=THREE.MathUtils.lerp(w0,w1,t);
      const y=THREE.MathUtils.lerp(y0,y1,t);
      for(let j=0;j<13;j++){
        const angle=(j-6)*.25+(row%2)*.09;
        const size=(.014+hash(i*47+row*13+j)*.013)*Math.min(1,width/.26);
        details.push(blob({s:[size*1.25,size,size*.32],
          p:[x,y+Math.cos(angle)*height*.994,Math.sin(angle)*width*.994],
          r:[angle-Math.PI/2,0,0],top:'#b7cbd0',detail:0,jit:.08}));
      }
    }
  }
  // Broad head stays steady; the narrow posterior and crescent tail supply thrust.
  return swimmer(details,1.85,.074,.35);
}

function turtle():Built {
  const root=new THREE.Group();
  const olive=col('#858d71'), seam=col('#b5b798');
  const rings=[
    [1.23,.79,-.025],[1.25,.83,.105],[1.02,.71,.34],[.57,.43,.60],
  ].map(([length,width,y])=>Array.from({length:8},(_,i)=>{
    const angle=(i+.5)*Math.PI/4, x=Math.cos(angle);
    return new THREE.Vector3(length*x-.10,y,width*Math.sin(angle)*(.96+.12*x));
  }));
  const shellFaces:THREE.Vector3[]=[];
  const shellColors:THREE.Color[]=[];
  function triangle(a:THREE.Vector3,b:THREE.Vector3,c:THREE.Vector3,color:THREE.Color){
    shellFaces.push(a,b,c);shellColors.push(color);
  }
  function plate(corners:THREE.Vector3[],color:THREE.Color){
    const center=corners.reduce((sum,v)=>sum.add(v),new THREE.Vector3()).divideScalar(corners.length);
    const inset=corners.map(v=>v.clone().lerp(center,.04));
    const crown=center.clone().add(new THREE.Vector3(0,.016,0));
    for(let i=0;i<corners.length;i++){
      const j=(i+1)%corners.length;
      triangle(crown,inset[j],inset[i],shade(color,i,.10));
      triangle(inset[i],corners[j],corners[i],seam);
      triangle(inset[i],inset[j],corners[j],seam);
    }
  }
  for(let i=0;i<rings.length-1;i++)for(let j=0;j<8;j++){
    const k=(j+1)%8;
    const corners=[rings[i][j],rings[i][k],rings[i+1][k],rings[i+1][j]];
    if(i===0){
      const rim=shade(col('#424f3c'),j,.15);
      triangle(corners[0],corners[2],corners[1],rim);
      triangle(corners[0],corners[3],corners[2],rim);
    }else plate(corners,shade(olive,i*8+j,.32,8));
  }
  plate(rings[3],olive);
  const underside=new THREE.Vector3(-.10,-.24,0);
  for(let j=0;j<8;j++)triangle(underside,rings[0][j],rings[0][(j+1)%8],shade(col('#d9cca5'),j,.15));
  const shell=finish(new THREE.BufferGeometry().setFromPoints(shellFaces),(_x,_y,_z,f)=>shellColors[f]);

  const skin=(x:number,y:number,z:number,f:number)=>{
    const pale=col('#ccc9a4'), green=col('#738261');
    const row=Math.round(y*13);
    const u=x*14+Math.abs(z)*3+(row%2)*.5;
    const tile=Math.abs(u-Math.round(u))<.35&&Math.abs(y*13-row)<.37;
    return shade(y<.12||x<1.16?pale:tile?green:pale,f,.13);
  };
  const carapace=new THREE.Mesh(merge([shell]),new THREE.MeshPhongMaterial({vertexColors:true,flatShading:true,side:THREE.DoubleSide}));
  carapace.name='turtle-scuted-carapace';
  carapace.material.userData.anatomyRole='carapace';root.add(carapace);
  root.add(piece([
    loft([[1.96,0,0,.27],[1.90,.105,.156,.28],[1.76,.185,.22,.285],[1.56,.20,.224,.26],
      [1.38,.145,.173,.17],[1.22,.125,.164,.105],[.98,.14,.17,.055],[.82,0,0,.025]],skin,22,.04),
     ...[-1,1].flatMap(side=>[blob({s:[.061,.057,.026],p:[1.69,.333,side*.211],top:'#202821',detail:2}),blob({s:[.018,.014,.009],p:[1.709,.354,side*.234],top:'#e4e4cf',detail:1})]),
    blob({s:[.18,.012,.022],p:[1.78,.215,.189],r:[0,.39,-.075],top:'#505a47',detail:1}),
    blob({s:[.18,.012,.022],p:[1.78,.215,-.189],r:[0,-.39,-.075],top:'#505a47',detail:1}),
    // Short hooked keratin beak, with a closed jaw seam, follows the head profile.
    blob({s:[.105,.071,.144],p:[1.899,.246,0],top:'#aeb58a',belly:'#c5c69b',detail:1}),
    blob({s:[.055,.011,.118],p:[1.958,.216,0],top:'#526248',detail:1,jit:.02}),
    blob({s:[.25,.075,.095],p:[-1.23,-.11,0],top:'#84906b',detail:1}),
  ]));

  const paddle=(side:number,rear:boolean)=>{
    const outline:V3[]=rear
      ? [[.20,.035,-.16],[.19,.015,.25],[-.04,-.045,.53],[-.24,-.05,.57],[-.39,-.04,.36],[-.30,0,-.14]]
      : [[.22,.04,-.22],[.29,.045,.28],[.20,-.035,.67],[-.07,-.12,1.08],[-.48,-.20,1.44],
        [-.65,-.19,1.54],[-.67,-.13,1.30],[-.56,-.07,.92],[-.40,.02,.57],[-.28,.035,-.21]];
    return sculptFin(outline.map(([x,y,z])=>[x,y,z*side]),[0,1,0],rear?.053:.094,
      (_x,y,z,f)=>shade(col(f%4===3||y<-.07?'#c9c39c':Math.abs(z)<.39?'#697956':'#87946d'),f,.16));
  };
  const fronts=[-1,1].map(side=>flap(root,[paddle(side,false)],[.59,-.078,side*.51]));
  const backs=[-1,1].map(side=>flap(root,[paddle(side,true)],[-.82,-.095,side*.45]));
  fronts.forEach((p,i)=>p.name=`turtle-front-flipper-${i}`);
  backs.forEach((p,i)=>p.name=`turtle-rear-flipper-${i}`);
  return {root,anim(t){
    const effort=.58+.42*smooth(-.4,.8,Math.sin(t*.49));
    for(let i=0;i<2;i++){
      const side=i*2-1, stroke=Math.sin(t*1.65);
      fronts[i].rotation.set(side*(-.22+.44*stroke*effort),side*.15*Math.cos(t*1.65)*effort,side*.055*Math.sin(t*1.65-.6));
      backs[i].rotation.x=side*.12*Math.sin(t*1.65+1.2)*effort;
      backs[i].rotation.y=side*.05*Math.sin(t*.8+.6);
    }
  }};
}

function mantaRay():Built{
  const root=new THREE.Group();
  const slate='#3e5277', ivory='#e3e9e5';
  const parts:Geo[]=[
    loft([[1.16,.075,.40,-.015],[.99,.16,.52,.015],[.62,.245,.60,.01],
      [.1,.23,.56,0],[-.38,.16,.41,0],[-.78,.085,.21,0],[-1.05,.04,.09,0]],
      countershade(slate,ivory,-.035),18),
    blob({s:[.064,.047,.36],p:[1.155,-.038,0],top:'#172330',detail:1}),
    ...eyes(.94,.065,.515,.038),
    sculptFin([[-.56,.08,0],[-.81,.30,0],[-1.04,.035,0]],[0,0,1],.035,finPaint(slate)),
  ];
  for(const side of [-1,1]){
    // Ventral gill slits wrap the thickened central disc, clear of the wing roots.
    for(let i=0;i<5;i++)parts.push(blob({s:[.055,.009,.11],p:[.69-i*.13,-.198-i*.003,side*.21],
      r:[0,side*.11,0],top:'#9dadaf',detail:1,jit:0}));
    parts.push(sculptFin([[.96,-.025,side*.33],[1.12,-.035,side*.57],
      [1.39,-.10,side*.62],[1.65,-.18,side*.44],[1.43,-.16,side*.40],
      [1.15,-.08,side*.39]],[0,1,0],.075,
      (_x,_y,_z,f)=>shade(col(f%4===3?ivory:slate),f,.09)));
  }
  root.add(piece(parts));

  const tail=swimmer([loft([[-.81,.055,.08,0],[-1.14,.047,.06,0],
    [-1.65,.033,.039,0],[-2.19,.02,.026,.01],[-2.79,.011,.014,.04],
    [-3.27,0,0,.10]],finPaint('#344561'),10)],1.65,.09);
  root.add(tail.root);

  const wings=[1,-1].map(side=>flap(root,[
    sculptFin([[1.01,.015,side*.27],[.82,.03,side*.66],[.60,.046,side*1.06],
      [.24,.07,side*1.56],[-.22,.12,side*2.04],[-.77,.28,side*2.58],
      [-.74,.10,side*2.03],[-.58,.01,side*1.52],[-.61,-.025,side*1.02],
      [-.79,-.036,side*.65],[-.98,-.025,side*.22]], [0,1,0],.105,
      (_x,_y,z,f)=>shade(col(f%4===3?ivory:Math.abs(z)>2?'#2b3d5e':slate),f,.15)),
  ],[0,0,0]));
  const wingMotion=wings.map((wing,i)=>{wing.name=`manta-wing-${i}`;return flexibleFin(wing,'wing',0,1.4,.105);});
  return {root,anim:(t)=>{
    const stroke=.09*Math.sin(t*1.4);
    wings[0].rotation.x=-stroke;
    wings[1].rotation.x=stroke;
    wingMotion.forEach(move=>move(t));
    tail.anim(t);
  }};
}

function submarine():Built{
  const root=new THREE.Group();
  const yellow='#edbb3d', brass='#a78447', glass='#63a8cf';
  const ports:Geo[]=[];
  const parts:Geo[]=[
    loft([[1.58,0,0,.03],[1.48,.39,.35,.03],[1.22,.59,.56,.02],
      [.76,.65,.62,0],[.18,.64,.61,0],[-.40,.55,.53,0],[-.92,.39,.39,0],
      [-1.28,.23,.24,.02],[-1.50,.15,.15,.02]],(x,y,_z,f)=>
        shade(col(x>1.24?glass:y<-.27?'#bf8a27':yellow),f,.15),14),
    finish(new THREE.CylinderGeometry(.32,.46,.32,10).translate(.18,.66,0),finPaint(yellow)),
    finish(new THREE.CylinderGeometry(.066,.066,.37,8).translate(.18,.98,0),finPaint('#d27638')),
    finish(new THREE.CylinderGeometry(.079,.079,.23,8).rotateZ(Math.PI/2).translate(.25,1.16,0),finPaint('#d27638')),
    fin([-1.01,.24,0],[-1.43,.61,0],[-1.52,.16,0],'#c76832',.049),
  ];
  for(const side of [-1,1]){
    for(const [x,z] of [[.68,.591],[-.04,.587]]){
      const radius=x>0?.235:.179;
      parts.push(finish(new THREE.TorusGeometry(radius,.045,5,12).translate(x,.045,side*z),finPaint(brass)));
      ports.push(blob({s:[radius*.89,radius*.89,.075],p:[x,.045,side*z],top:glass,belly:'#3c719e',detail:1}));
    }
    parts.push(fin([-1.07,0,side*.23],[-1.43,.035,side*.68],[-1.56,0,side*.16],'#c76832',.06));
  }
  root.add(piece(parts));
  const windows=new THREE.Mesh(merge(ports),new THREE.MeshPhongMaterial({vertexColors:true,flatShading:true,side:THREE.DoubleSide}));
  windows.name='submarine-porthole-glass';
  windows.material.userData.anatomyRole='glass';root.add(windows);
  const propeller=flap(root,Array.from({length:3},(_,i)=>
    fin([0,.02,0],[0,.26,.11],[0,.33,-.04],'#a76b35',.035).rotateX(i*Math.PI*2/3)),[-1.56,0,0]);
  propeller.name='submarine-propeller';
  return {root,anim(t){
    propeller.rotation.x=t*7;
    root.rotation.x=.025*Math.sin(t*.7);
    root.rotation.z=.018*Math.sin(t*.55);
  }};
}

function mahi():Built{
  const teal=col('#259786'), gold=col('#dfc45e'), blue=col('#245e92');
  const parts:Geo[]=[
    loft([[1.33,.04,.07,-.055],[1.27,.18,.14,-.01],[1.15,.30,.19,.05],
      [1.00,.38,.22,.077],[.78,.43,.245,.056],[.54,.44,.25,.024],
      [.29,.415,.245,.007],[.02,.37,.23,0],[-.24,.33,.207,0],
      [-.51,.28,.181,0],[-.75,.232,.155,0],[-1.00,.182,.125,0],
      [-1.25,.129,.092,0],[-1.48,.081,.07,0],[-1.75,.055,.053,0],
      [-1.90,.045,.044,0]],(x,y,z,f)=>{
        const flank=mix(gold,teal,smooth(-.26,.18,y));
        const back=mix(flank,blue,smooth(.17,.42,y)*.72);
        const fleck=Math.abs(z)>.12 && Math.sin(x*38+y*17)*Math.cos(y*38)>.69;
        return shade(fleck?mix(back,blue,.65):back,f,.16);
      },20),
    ...eyes(1.11,.11,.174,.054),
    blob({s:[.074,.018,.081],p:[1.281,-.082,0],top:'#34584d',detail:1}),
    sculptFin([[1.04,.34,0],[.99,.57,0],[.86,.72,0],[.62,.70,0],
      [.36,.64,0],[.07,.57,0],[-.22,.47,0],[-.52,.40,0],[-.85,.32,0],
      [-1.16,.24,0],[-1.48,.14,0],[-1.61,.057,0],[-.80,.19,0],
      [-.24,.29,0],[.44,.39,0]],[0,0,1],.032,
      (x,y,_z,f)=>shade(mix(blue,col('#53a3b4'),smooth(-.3,.7,Math.cos(x*29-y*13))*.48),f,.13)),
    sculptFin([[-.38,-.25,0],[-.55,-.41,0],[-.87,-.36,0],[-1.23,-.23,0],
      [-1.62,-.066,0],[-1.00,-.135,0]],[0,0,1],.027,finPaint('#c9b658')),
    sculptFin([[-1.78,.04,0],[-2.02,.38,0],[-2.54,.68,0],[-2.34,.36,0],
      [-2.19,0,0],[-2.34,-.34,0],[-2.51,-.65,0],[-2.01,-.36,0],
      [-1.78,-.04,0]],[0,0,1],.047,finPaint('#d0bd59')),
  ];
  for(const side of [-1,1]){
    parts.push(sculptFin([[.66,-.09,side*.207],[.49,-.13,side*.29],
      [-.07,-.31,side*.43],[.13,-.29,side*.28],[.42,-.20,side*.18]],
      [0,1,0],.033,finPaint('#529c85')));
    parts.push(fin([.38,-.26,side*.11],[-.05,-.50,side*.20],[-.03,-.29,side*.11],'#d2b75e',.022));
    parts.push(gillArc(.77,.056,.43,.245,side,'#2e7c73',.07,.009));
  }
  return swimmer(parts,3.2,.087,.30);
}

function cowfish():Built{
  const gold='#d6aa3f', pale='#f5d97d', blue='#a7b5a5';
  const shell=loft([[1.03,.19,.20,-.04],[.88,.41,.32,.02],[.63,.51,.42,.02],
    [.29,.49,.43,0],[-.07,.39,.35,0],[-.43,.27,.25,0],[-.71,.14,.15,0],
    [-.95,.064,.075,0],[-1.13,.054,.061,0]],(x,y,z,f)=>{
      const scales=Math.cos(x*30+y*10)*Math.cos(y*31-z*11)>.65;
      return shade(col(y<-.27?'#9d793b':scales?blue:gold),f,.19);
    },10,.09);
  const parts:Geo[]=[shell,...eyes(.78,.20,.31,.074),
    blob({s:[.10,.060,.105],p:[1.04,-.125,0],top:pale,detail:1}),
    blob({s:[.038,.018,.062],p:[1.125,-.125,0],top:'#5f4b34',detail:1}),
    sculptFin([[-.44,.21,0],[-.60,.43,0],[-.78,.39,0],[-.91,.11,0]],
      [0,0,1],.026,finPaint(pale)),
    sculptFin([[-.61,-.12,0],[-.81,-.32,0],[-.94,-.22,0],[-1.00,-.05,0]],
      [0,0,1],.025,finPaint(gold)),
    sculptFin([[-1.08,.04,0],[-1.48,.25,0],[-1.63,.20,0],[-1.68,0,0],
      [-1.63,-.20,0],[-1.49,-.25,0],[-1.08,-.04,0]],[0,0,1],.033,
      (x,y,_z,f)=>shade(col(Math.cos(Math.atan2(y,-x-1.02)*37)>.36?gold:pale),f,.13)),
  ];
  for(const side of [-1,1]){
    parts.push(spike([.72,.39,side*.25],[.88,.34,side*.22],.103,.79,pale,6),
      spike([-.49,-.17,side*.13],[-.86,-.32,side*.27],.079,.44,gold,6));
    parts.push(gillArc(.49,.02,.50,.42,side,'#b18a35',.018,.008));
  }
  return steeringFins(swimmer(parts,4.3,.061,.65),[.40,-.08,.38],.54,pale,6.2,.38);
}

function lionfish():Built{
  const root=new THREE.Group();
  const cream='#f1dcc2', rust='#a94430', amber='#d88658';
  const stripe=(x:number,y:number,z:number,f:number)=>{
    const band=Math.cos((x+.20*y+.20*y*y+.09*Math.abs(z))*24);
    return shade(col(band>.16?rust:cream),f,.13,14);
  };
  const spotted=(_x:number,y:number,z:number,f:number)=>
    shade(col(Math.cos(y*37)*Math.cos(z*31+y*8)>.63?rust:amber),f,.17);
  const parts:Geo[]=[
    loft([[1.29,.035,.063,-.06],[1.18,.16,.15,-.075],[1.03,.22,.223,-.033],
      [.87,.34,.27,.016],[.65,.39,.314,.029],[.40,.375,.313,.015],
      [.13,.336,.272,0],[-.16,.275,.211,0],[-.41,.211,.147,0],
      [-.67,.116,.101,0],[-.88,.071,.064,0],[-1.01,.06,.053,0]],stripe,18,.055),
    ...eyes(.96,.15,.225,.056),
    blob({s:[.063,.025,.10],p:[1.232,-.112,0],top:'#713e35',detail:1}),
    sculptFin([[-.91,.055,0],[-1.23,.25,0],[-1.48,.36,0],[-1.58,.21,0],
      [-1.61,-.04,0],[-1.54,-.29,0],[-1.43,-.34,0],[-1.19,-.20,0],
      [-.91,-.055,0]],[0,0,1],.032,spotted),
    sculptFin([[-.39,.16,0],[-.65,.49,0],[-.90,.45,0],[-1.02,.24,0],
      [-.86,.066,0]],[0,0,1],.026,spotted),
    sculptFin([[-.29,-.19,0],[-.55,-.49,0],[-.80,-.46,0],[-.95,-.22,0],
      [-.84,-.068,0]],[0,0,1],.026,spotted),
  ];
  for(let i=0;i<10;i++){
    const x=.68-i*.128;
    const y=.383-.0017*i*i;
    const height=.39+.54*Math.sin(Math.PI*(i+.65)/11.3);
    const sweep=.09+.035*i;
    parts.push(sculptFin([[x+.048,y-.043,0],[x+.014-sweep*.39,y+height*.42,0],
      [x-sweep,y+height,0],[x-sweep-.074,y+height*.78,0],
      [x-.075-sweep*.40,y+height*.38,0],[x-.072,y-.044,0]],
      [0,0,1],.019,(_x,py,_z,f)=>shade(col(Math.cos((py-y)*35)>.17?cream:rust),f,.11)));
  }
  for(const side of [-1,1]){
    parts.push(sculptFin([[.96,.20,side*.20],[1.07,.38,side*.24],[1.19,.54,side*.29],
      [1.21,.39,side*.29],[1.04,.23,side*.25]],[0,0,1],.018,finPaint(amber)));
  }
  const body=swimmer(parts,2.3,.035,.61);root.add(body.root);

  const fans=[1,-1].map(side=>{
    const rays:V3[]=[[.21,.42,side*.69],[.02,.48,side*.91],[-.23,.45,side*1.13],
      [-.53,.32,side*1.25],[-.79,.12,side*1.18],[-.89,-.09,side*.98],
      [-.81,-.31,side*.77],[-.62,-.46,side*.57],[-.37,-.45,side*.34]];
    const scallops=rays.flatMap((tip,i)=>{
      if(i===rays.length-1)return [tip];
      const next=rays[i+1];
      const notch:V3=[(tip[0]+next[0])*.45,(tip[1]+next[1])*.45,(tip[2]+next[2])*.45];
      return [tip,notch];
    });
    const web=sculptFin([[.03,-.035,-side*.07],...scallops], [0,1,0],.041,
      (x,y,z,f)=>shade(col(Math.cos(Math.hypot(x,y,z)*24)>.21?cream:amber),f,.19));
    const ribs=rays.map(([x,y,z])=>spike([0,.016,0],[x,y,z],.014,Math.hypot(x,y,z),cream,5));
    const fan=flap(root,[web,...ribs],[.35,-.06,side*.25]);fan.name=`lionfish-pectoral-${side}`;return fan;
  });
  return {root,anim(t){
    const stroke=.14*Math.sin(t*1.8);
    fans[0].rotation.x=-stroke;
    fans[1].rotation.x=stroke;
    fans[0].rotation.y=.10*Math.sin(t*1.8-.6);fans[1].rotation.y=-.10*Math.sin(t*1.8-.6);
    body.anim(t);
  }};
}

function triggerfish():Built{
  const c=(x:number,y:number,z:number,f:number)=>{
    const row=Math.round((y+.54)/.205);
    const spotX=(x+.66)/.224-(row%2)*.5;
    const spot=Math.hypot((spotX-Math.round(spotX))/.38,(y+.54-row*.205)/.087)<1;
    const mask=x>.68 && Math.abs(y-.19+x*.05)<.051;
    const crown=y>.29 && Math.cos(x*45)*Math.cos(z*48+y*21)>.27;
    return shade(col(mask?'#e8e7c0':spot&&y<.11&&x<.65?'#cedfe4':
      crown?'#a5ae79':y>.16?'#334969':'#1a263e'),f,.11);
  };
  const front:Geo[]=[
    loft([[1.04,0,0,-.12],[.91,.17,.13,-.10],[.73,.37,.20,-.035],[.43,.55,.27,0],[.05,.61,.29,0],[-.33,.5,.24,0],[-.59,.33,.18,0],[-.83,.12,.09,0],[-.89,0,0,0]],c,22,.043),
    blob({s:[.098,.088,.101],p:[1.005,-.129,0],top:'#edc541',detail:2}),
    blob({s:[.030,.017,.067],p:[1.083,-.14,0],top:'#242532',detail:1}),
    sculptFin([[.54,.40,0],[.39,.80,0],[.27,.68,0],[.22,.45,0]],
      [0,0,1],.025,finPaint('#605072')),
    ...eyes(.6,.25,.2,.06),
    ...[-1,1].map(side=>gillArc(.43,0,.55,.27,side,'#182d43',.047,.008)),
    sculptFin([[.38,.36,0],[.09,.64,0],[-.21,.84,0],[-.41,.72,0],[-.61,.41,0],[-.53,.23,0],[-.12,.36,0]],[0,0,1],.032,(_x,y,_z,f)=>shade(col(y>.68?'#a35e98':'#b4c6d7'),f,.14)),
    sculptFin([[.16,-.40,0],[-.23,-.68,0],[-.43,-.76,0],[-.62,-.51,0],[-.73,-.23,0],[-.28,-.31,0]],[0,0,1],.027,(_x,y,_z,f)=>shade(col(y<-.59?'#a35e98':'#b4c6d7'),f,.14)),
  ];
  const tail:Geo[]=[sculptFin([[-.73,.055,0],[-1.22,.29,0],[-1.45,.29,0],[-1.49,.12,0],[-1.49,-.13,0],[-1.42,-.28,0],[-1.22,-.27,0],[-.73,-.055,0]],[0,0,1],.04,(x,_y,_z,f)=>shade(col(x<-1.42?'#423353':x>-.97?'#29364e':'#b4a3bc'),f,.15))];
  return steeringFins(swimmer([...front,...tail],3.6,.067,.59),[.25,-.05,.22],.46,'#b8cad0',5.1,.27);
}

function butterflyfish():Built{
  const yellow='#f6d33b', ink='#332748', white='#f4f2eb';
  const skin=(x:number,y:number,_z:number,f:number)=>{
    const face=x>.56+y*.29;
    return shade(col(face?(y<-.065-x*.035?white:ink):yellow),f,.16);
  };
  const parts:Geo[]=[
    loft([[1.43,.018,.03,-.13],[1.18,.037,.049,-.14],[.91,.075,.083,-.14],
      [.73,.18,.128,-.093],[.55,.38,.174,-.02],[.30,.54,.205,0],[.03,.60,.213,0],
      [-.24,.55,.185,0],[-.48,.40,.143,0],[-.69,.205,.098,0],[-.85,.072,.065,0]],
      skin,16,.08),
    ...eyes(.68,.005,.133,.043),
    ...[-1,1].map(side=>gillArc(.42,0,.46,.191,side,'#b09b35',.04,.007)),
    sculptFin([[.52,.33,0],[.37,.60,0],[.23,.75,0],[.08,.80,0],[-.11,.80,0],
      [-.29,.76,0],[-.51,.68,0],[-.62,.52,0],[-.70,.24,0],[-.36,.34,0]],
      [0,0,1],.037,(x,y,_z,f)=>shade(col(Math.cos(x*47+y*21)>.79?'#dbad2d':yellow),f,.15)),
    sculptFin([[.24,-.44,0],[-.08,-.63,0],[-.38,-.70,0],[-.56,-.62,0],
      [-.69,-.36,0],[-.73,-.12,0],[-.39,-.34,0]],[0,0,1],.035,finPaint(yellow)),
    sculptFin([[-.79,.04,0],[-1.17,.25,0],[-1.25,.18,0],[-1.26,-.17,0],
      [-1.16,-.23,0],[-.79,-.04,0]],[0,0,1],.026,
      (x,_y,_z,f)=>shade(col(x<-1.12?ink:white),f,.14)),
  ];
  for(const side of [-1,1]){
    parts.push(blob({s:[.063,.068,.021],p:[-.58,-.27,side*.094],top:ink,detail:1}));
  }
  return steeringFins(swimmer(parts,4.1,.065,.54),[.30,-.15,.18],.37,'#e5bf34',6.5,.27);
}

function dumbo():Built{
  const root=new THREE.Group();
  const body=new THREE.Group();
  root.add(body);
  const orange='#dc8a50', cream='#efad70';
  body.add(piece([
    loft([[.77,0,0,0],[.67,.34,.33,0],[.48,.52,.48,0],
      [.22,.62,.56,-.015],[-.05,.58,.54,0],[-.28,.48,.46,0],
      [-.46,.38,.38,0],[-.58,.25,.25,0],[-.62,0,0,0]],
      (x,_y,_z,f)=>shade(mix(col(orange),col(cream),smooth(-.65,.77,x)),f,.18),12)
      .rotateZ(Math.PI/2),
    ...eyes(.49,.06,.30,.090),
    ...Array.from({length:8},(_,i)=>{
      const a=i*Math.PI/4,b=(i+1)*Math.PI/4;
      return fin([0,-.36,0],[.43*Math.cos(a),-.56,.43*Math.sin(a)],
        [.43*Math.cos(b),-.56,.43*Math.sin(b)],'#dd8d53',.038,.06);
    }),
  ]));
  const ears=[1,-1].map(side=>flap(body,[
    sculptFin([[.18,-.08,-side*.10],[.20,.09,side*.13],
      [.06,.34,side*.44],[-.20,.28,side*.40],[-.33,.13,side*.22],
      [-.20,-.10,-side*.06]],[0,1,0],.07,finPaint('#d28249')),
  ],[-.13,.23,side*.44]));
  const arms=Array.from({length:8},(_,i)=>{
    const angle=i*Math.PI/4;
    return arm(body,[Math.cos(angle)*.29,-.41,Math.sin(angle)*.29],-angle,
      .19+(i%3)*.018,.123,i%2?orange:'#e39859',angle,2.12+.22*(i%3));
  });
  return {root,anim(t){
    const stroke=.39*Math.sin(t*2.5);
    ears.forEach((ear,i)=>{ear.rotation.x=(i*2-1)*stroke;ear.rotation.y=(i*2-1)*.10*Math.sin(t*2.5-.5);});
    arms.forEach(move=>move(t*.72));
    body.scale.set(1,1+.065*Math.sin(t*1.5),1);
    body.position.y=.05*Math.sin(t*1.5+1);
  }};
}

function clownfish():Built{
  const paint=(x:number,y:number,_z:number,f:number)=>{
    const band=Math.min(Math.abs(x-.32),Math.abs(x+.15-y*.19),Math.abs(x+.55));
    return shade(col(band<.065?'#fff4e6':band<.09?'#3c2a2c':'#ff761c'),f,.08);
  };
  const profile:Section[]=[[.68,0,0,0],[.6,.14,.115,0],[.47,.24,.17,0],[.36,.29,.20,0],[.28,.31,.21,0],[.16,.325,.215,0],[-.07,.30,.19,0],[-.15,.28,.18,0],[-.24,.26,.16,0],[-.43,.19,.12,0],[-.51,.13,.085,0],[-.58,.07,.06,0],[-.65,0,0,0]];
  const finColor=(edge:number,below=false)=>(_x:number,y:number,_z:number,f:number)=>
    shade(col((below?y<edge:y>edge)?'#282a34':'#f47a20'),f,.19);
  const front:Geo[]=[
    loft(profile,paint,16,.048),
    ...eyes(.46,.1,.14,.045),
    ...[-1,1].map(side=>gillArc(.22,0,.317,.21,side,'#c25e20',.025,.006)),
    blob({s:[.039,.018,.075],p:[.625,-.059,0],top:'#6e3429',detail:1}),
    sculptFin([[.28,.245,0],[.23,.43,0],[.13,.49,0],[.01,.46,0],
      [-.06,.36,0],[-.09,.26,0]],[0,0,1],.032,finColor(.431)),
    sculptFin([[-.14,.23,0],[-.23,.37,0],[-.34,.38,0],[-.43,.28,0],
      [-.46,.15,0]],[0,0,1],.027,finColor(.327)),
  ];
  const tail:Geo[]=[sculptFin([[-.53,.035,0],[-.79,.235,0],[-.94,.255,0],[-1.04,.18,0],[-1.08,0,0],
    [-1.04,-.16,0],[-.94,-.24,0],[-.78,-.21,0],[-.53,-.04,0]],[0,0,1],.027,
    (x,_y,_z,f)=>shade(col(x<-.99||Math.abs(_y)>.207?'#282a34':'#ff7a1a'),f,.10))];
  return steeringFins(swimmer([...front,...tail],5.1,.078,.42),[.22,-.07,.18],.24,'#ef921d',7.4,.32);
}

let sardineGeometry:Geo|undefined;
function sardine():Built{
  // Each member has independent shader uniforms while immutable vertex data is shared.
  if(sardineGeometry)return swimmer(sardineGeometry,8.5,.094,.40);
  const front:Geo[]=[
    loft([[.58,0,0,0],[.47,.11,.075,0],[.31,.153,.112,0],[.06,.16,.116,0],[-.19,.134,.095,0],[-.39,.082,.061,0],[-.55,.045,.035,0],[-.61,0,0,0]],(x,y,z,f)=>{
      const silver=col('#c3d7d5'), slate=col('#506b80');
      const sheen=smooth(-.025,.125,y)*.74;
      const fleck=Math.sin(x*58+y*22)*Math.cos(y*52+z*17)>.48;
      return shade(mix(silver,slate,sheen+(fleck?.13:0)),f,.15);
    },14,.085),...eyes(.4,.04,.081,.039),
    sculptFin([[.09,.12,0],[.02,.24,0],[-.07,.28,0],[-.23,.20,0],[-.37,.075,0]],[0,0,1],.015,finPaint('#668590')),
    ...[-1,1].map(side=>fin([.23,-.05,side*.072],[.02,-.125,side*.17],[-.10,-.055,side*.082],'#99bccb',.013)),
    ...[-1,1].map(side=>blob({s:[.012,.072,.008],p:[.30,.003,side*.107],r:[0,0,-.22],top:'#506f7f',detail:1,jit:0})),
  ];
  const tail:Geo[]=[blob({s:[.12,.037,.036],p:[-.60,0,0],top:'#8aaed0',detail:1}),fin([-.59,.01,0],[-.99,.18,0],[-.86,.015,0],'#8aaed0',.02),fin([-.59,-.01,0],[-.98,-.17,0],[-.86,.015,0],'#8aaed0',.02)];
  sardineGeometry=merge([...front,...tail]);
  return swimmer(sardineGeometry,8.5,.094,.40);
}

function sailfish():Built {
  const blue='#3e608c', silver='#d2e2e1', dark='#284266';
  const outline:V3[]=[[.65,.16,0],[.58,.96,0],[.38,1.10,0],[.19,1.04,0],
    [-.03,1.21,0],[-.24,1.16,0],[-.46,1.26,0],[-.67,1.09,0],
    [-.86,.84,0],[-1.03,.53,0],[-1.15,.09,0]];
  const sail=sculptFin([...outline,[-.81,.11,0],[-.27,.18,0],[.29,.19,0]],
    [0,0,1],.045,(x,y,_z,f)=>{
      const spread=Math.atan2(x+.49,y-.13);
      const rib=Math.cos(spread*28)>.44;
      const spot=Math.cos(spread*35)*Math.cos(y*40)>.73;
      return shade(col(spot?dark:rib?'#6484a9':blue),f,.14);
    });
  const parts:Geo[]=[
    loft([[2.24,0,0,.11],[1.75,.02,.021,.073],[1.27,.044,.051,.031],
      [.97,.125,.112,.015],[.73,.21,.165,.008],[.39,.249,.213,0],
      [-.07,.233,.203,0],[-.52,.181,.158,0],[-.91,.106,.091,0],
      [-1.26,.064,.061,0],[-1.51,.045,.045,0]],countershade(blue,silver,-.045),14),
    sculptFin([[1.38,-.06,0],[.96,-.02,0],[.69,-.14,0],[.96,-.13,0]],
      [0,0,1],.056,finPaint(silver)),
    ...eyes(.83,.075,.143,.045),
    ...[-1,1].map(side=>gillArc(.56,0,.232,.19,side,'#506e82',.047,.007)),
    sail,
    sculptFin([[-1.43,.06,0],[-1.64,.37,0],[-2.05,.68,0],
      [-1.85,.30,0],[-1.73,.015,0],[-1.84,-.27,0],[-2.01,-.62,0],
      [-1.65,-.35,0],[-1.43,-.06,0]],[0,0,1],.043,finPaint(dark)),
    fin([-.55,-.11,0],[-.91,-.39,0],[-1.0,-.08,0],blue,.032),
  ];
  for(const side of [-1,1]){
    parts.push(sculptFin([[.44,-.095,side*.16],[.19,-.17,side*.31],
      [-.46,-.39,side*.58],[-.11,-.24,side*.23],[.25,-.16,side*.14]],
      [0,1,0],.032,finPaint(blue)));
    parts.push(fin([.31,-.18,side*.071],[-.16,-.59,side*.18],
      [.18,-.18,side*.103],dark,.015));
  }
  return swimmer(parts,3.4,.078,.35);
}

function hammerhead():Built{
  const slate='#607d8c', ivory='#d8e1d9', dark='#354e61';
  const skin=countershade(slate,ivory,-.095);
  const parts:Geo[]=[
    loft([[1.82,0,0,0],[1.66,.13,.19,0],[1.40,.22,.26,0],
      [1.06,.30,.32,.005],[.65,.35,.35,.015],[.18,.33,.32,.02],
      [-.30,.27,.26,.024],[-.72,.20,.19,.029],[-1.10,.13,.125,.035],
      [-1.43,.076,.075,.04],[-1.64,.053,.053,.048],[-1.76,0,0,.05]],skin,20),
    sculptFin([[.84,.22,0],[.66,.52,0],[.39,.99,0],[.28,1.02,0],
      [.24,.75,0],[.18,.48,0],[-.05,.30,0],[-.24,.24,0]], [0,0,1],.065,finPaint(slate)),
    fin([-.96,.14,0],[-1.12,.35,0],[-1.32,.09,0],slate,.03),
    fin([-.95,-.11,0],[-1.23,-.29,0],[-1.36,-.07,0],ivory,.025),
    sculptFin([[-1.57,.08,0],[-1.78,.30,0],[-2.11,.76,0],[-2.39,1.01,0],
      [-2.28,.65,0],[-2.17,.40,0],[-2.11,.10,0],[-2.24,-.29,0],
      [-2.39,-.49,0],[-2.11,-.36,0],[-1.89,-.15,0],[-1.61,-.01,0]],
    [0,0,1],.052,finPaint(dark)),
  ];
  // A shallow loft across the head makes a continuous, flattened cephalofoil.
  const head=loft([[-1.055,0,0,0],[-1.015,.073,.15,-.04],[-.82,.09,.20,-.025],
    [-.48,.10,.19,0],[-.24,.115,.18,.025],[0,.12,.17,.035],
    [.24,.115,.18,.025],[.48,.10,.19,0],[.82,.09,.20,-.025],
    [1.015,.073,.15,-.04],[1.055,0,0,0]],
    (_x,y,_z,f)=>shade(col(y<-.015?ivory:slate),f,.09),14);
  head.rotateY(Math.PI/2);
  head.translate(1.54,0,0);
  const headPosition=head.getAttribute('position');
  for(let i=0;i<headPosition.count;i++)headPosition.setX(i,headPosition.getX(i)-.12*Math.abs(headPosition.getZ(i))**1.6);
  head.computeVertexNormals();
  parts.push(head);
  for(const side of [-1,1]){
    parts.push(
      blob({s:[.060,.048,.033],p:[1.425,.006,side*1.012],top:dark,detail:2}),
      blob({s:[.037,.033,.021],p:[1.44,.009,side*1.036],top:'#111e27',detail:2}),
      blob({s:[.011,.010,.006],p:[1.452,.023,side*1.052],top:'#e7f5f2',detail:1}),
      sculptFin([[.84,-.10,side*.25],[.49,-.16,side*.54],[-.07,-.29,side*1.03],
        [-.28,-.32,side*1.11],[-.14,-.23,side*.76],[.14,-.19,side*.36],
        [.44,-.16,side*.25]], [0,1,0],.055,finPaint(slate)),
      fin([-.57,-.15,side*.13],[-.98,-.28,side*.44],[-.98,-.09,side*.17],slate,.027),
      blob({s:[.13,.015,.052],p:[1.42,-.113,side*.12],r:[0,side*.18,0],top:dark,detail:2}),
    );
    for(let i=0;i<5;i++){
      const x=1.04-i*.085;
      parts.push(gillArc(x,.01,.302+i*.009,.323+i*.006,side,dark,.038,.006));
    }
  }
  return swimmer(parts,2.5,.076,.33);
}

function oceanSunfish():Built{
  const root=new THREE.Group();
  const silver=col('#cbdce1'), back=col('#677c8e'), finColor=col('#8599a9');
  const skin=(x:number,y:number,z:number,f:number)=>{
    const color=mix(silver,back,smooth(-.60,.77,y)*.88);
    const mottling=Math.sin(x*13+z*16)*Math.cos(y*19-x*6);
    return shade(color.multiplyScalar(1+mottling*.055),f,.11,32);
  };
  const finSkin=(x:number,y:number,_z:number,f:number)=>
    shade(finColor,f,.12,9).multiplyScalar(.93+.09*Math.cos((x+.21*y)*41));

  // The body ends in a short, scalloped clavus.
  const rear:V3[]=[[-.77,.69,0]];
  for(let i=0;i<=24;i++){
    const angle=Math.PI*i/24;
    rear.push([-.80-Math.sin(angle)*(.28+.024*Math.sin(i*Math.PI/2)),
      .69*Math.cos(angle),0]);
  }
  rear.push([-.67,-.57,0],[-.65,.48,0]);
  const parts:Geo[]=[
    loft([[1.06,0,0,.03],[1.01,.15,.13,.03],[.88,.37,.23,.045],
      [.66,.56,.33,.035],[.37,.69,.39,.01],[.05,.75,.41,0],
      [-.26,.76,.39,0],[-.54,.72,.31,-.005],[-.76,.65,.20,-.005],
      [-.88,.54,.10,0],[-.94,0,0,0]],skin,22),
    sculptFin(rear,[0,0,1],.11,finSkin),
    blob({s:[.044,.036,.085],p:[1.048,.015,0],top:'#273d4d',detail:2}),
    blob({s:[.052,.025,.091],p:[1.049,.056,0],top:'#b9cbd1',detail:1,jit:.03}),
    blob({s:[.049,.023,.088],p:[1.051,-.026,0],top:'#c8d8dd',detail:1,jit:.03}),
  ];
  for(const side of [-1,1]){
    parts.push(
      blob({s:[.073,.072,.036],p:[.78,.21,side*.234],top:'#9aaeb9',detail:2}),
      blob({s:[.045,.047,.023],p:[.791,.215,side*.259],top:'#142b3b',detail:2}),
      blob({s:[.015,.014,.008],p:[.805,.23,side*.28],top:'#ecf7f6',detail:1}),
      blob({s:[.034,.111,.014],p:[.36,.025,side*.384],r:[0,0,-.24],top:'#465d6b',detail:2}),
      sculptFin([[.30,.04,side*.37],[.21,.13,side*.42],[.07,.11,side*.49],
        [-.046,.015,side*.50],[.036,-.089,side*.46],[.19,-.077,side*.40]],
      [0,0,side],.027,finSkin),
    );
  }
  root.add(piece(parts));
  const tallFin=(side:number)=>flap(root,[sculptFin([
    [.25,-.15*side,0],[.08,.19*side,0],[-.11,.49*side,0],
    [-.32,.80*side,0],[-.40,.86*side,0],[-.46,.72*side,0],
    [-.48,.42*side,0],[-.51,.15*side,0],[-.63,-.15*side,0],
  ],[0,0,1],.077,finSkin)],[-.13,.65*side,0]);
  const dorsal=tallFin(1), anal=tallFin(-1);
  dorsal.name='sunfish-dorsal-fin';anal.name='sunfish-anal-fin';
  const dorsalFlex=flexibleFin(dorsal,'tall',0,2.25,.22);
  const analFlex=flexibleFin(anal,'tall',Math.PI,2.25,.22);
  return {root,anim(t){
    const stroke=Math.sin(t*2.25);
    // Opposed sculling strokes, with lagging tips, propel a nearly rigid body.
    dorsal.rotation.x=.34*stroke;
    anal.rotation.x=-.34*stroke;
    dorsalFlex(t);analFlex(t);
    root.rotation.x=.025*Math.sin(t*2.25-.45);
  }};
}

function bluefinTuna():Built{
  const navy=col('#253b58'), steel=col('#789caf'), silver=col('#d7e2e7');
  const skin=(_x:number,y:number,z:number,f:number)=>{
    const color=mix(silver,steel,smooth(-.37,.18,y));
    color.lerp(navy,smooth(.10,.35,y-.11*Math.abs(z)));
    return shade(color,f,.14,19);
  };
  const finBlue=finPaint('#354d69');
  const parts:Geo[]=[
    loft([[1.62,0,0,-.085],[1.52,.11,.106,-.05],[1.34,.24,.18,0],
      [1.06,.41,.27,.018],[.74,.54,.35,.023],[.37,.58,.39,.012],
      [-.06,.54,.38,0],[-.48,.46,.32,.003],[-.88,.33,.23,.022],
      [-1.20,.21,.155,.03],[-1.47,.122,.092,.034],[-1.68,.058,.064,.031],
      [-1.84,.054,.047,.029],[-1.93,0,0,.028]],skin,18),
    blob({s:[.12,.023,.10],p:[1.512,-.099,0],top:'#23303d',detail:2}),
    sculptFin([[.71,.51,0],[.51,.83,0],[.39,.96,0],[.29,.81,0],
      [.14,.67,0],[-.17,.54,0],[-.31,.47,0]], [0,0,1],.048,finBlue),
    fin([-.54,.38,0],[-.82,.68,0],[-1.07,.26,0],'#546a7b',.032),
    fin([-.47,-.41,0],[-.91,-.64,0],[-1.10,-.22,0],'#647f93',.037),
    sculptFin([[-1.75,.07,0],[-1.93,.19,0],[-2.15,.59,0],[-2.37,.78,0],
      [-2.28,.53,0],[-2.14,.25,0],[-2.06,.024,0],[-2.16,-.26,0],
      [-2.29,-.53,0],[-2.38,-.70,0],[-2.16,-.54,0],[-1.91,-.16,0],[-1.75,-.035,0]],
    [0,0,1],.055,finBlue),
  ];
  for(const side of [-1,1]){
    parts.push(
      blob({s:[.062,.062,.034],p:[1.32,.093,side*.168],top:'#bfc9a5',detail:2}),
      blob({s:[.041,.043,.021],p:[1.33,.098,side*.192],top:'#152539',detail:2}),
      blob({s:[.012,.012,.007],p:[1.345,.112,side*.21],top:'#f2f9f8',detail:1}),
      sculptFin([[.98,.33,side*.176],[.90,.19,side*.275],[.85,-.02,side*.307],
        [.87,-.24,side*.235],[.83,-.31,side*.185],[.80,-.23,side*.245],
        [.82,-.02,side*.318],[.87,.20,side*.282]],
      [0,0,side],.009,finPaint('#415967')),
      sculptFin([[.69,-.06,side*.30],[.52,-.10,side*.43],[.21,-.23,side*.54],
        [-.22,-.30,side*.57],[.07,-.31,side*.43],[.45,-.22,side*.30]],
      [0,1,0],.043,finBlue),
      fin([.23,-.45,side*.13],[-.18,-.68,side*.27],[-.19,-.43,side*.14],'#48647e',.027),
    );
  }
  const finlets=[[-1.02,.29],[-1.15,.24],[-1.28,.19],[-1.41,.143],[-1.53,.114],[-1.65,.085]];
  for(const [x,height] of finlets){
    for(const side of [-1,1]){
      const y=.03+side*height;
      parts.push(fin([x+.065,y,0],[x-.035,y+side*.086,0],[x-.095,y-side*.058,0],
        '#b4a866',.014));
    }
  }
  for(const side of [-1,1])parts.push(sculptFin([[-1.58,.05,side*.048],[-1.73,.045,side*.12],
    [-1.90,.03,side*.05],[-1.72,.01,side*.055]],[0,1,0],.012,finBlue));
  return swimmer(parts,5.4,.087,.47);
}

function napoleonWrasse():Built{
  const cobalt=col('#376e9e'), teal=col('#469b97'), pale=col('#8dc1be'), ink=col('#245b70');
  const body=loft([[1.66,.095,.16,-.25],[1.51,.25,.29,-.18],[1.34,.36,.36,-.096],
    [1.17,.54,.40,.04],[1.00,.69,.44,.145],[.79,.74,.48,.17],[.51,.72,.51,.13],
    [.22,.68,.53,.065],[-.09,.62,.50,.015],[-.39,.54,.43,-.01],[-.68,.43,.34,-.035],
    [-.95,.30,.245,-.05],[-1.18,.19,.165,-.05],[-1.40,.127,.118,-.04],
    [-1.54,.116,.105,-.04]],(x,y,z,f)=>{
      const head=smooth(.32,1.26,x);
      const flank=mix(teal,pale,(1-smooth(-.48,.23,y))*.53);
      const skin=mix(flank,cobalt,head*.81);
      const scales=Math.cos(x*31+Math.cos(y*18)*.7);
      const cheek=Math.cos(y*26+x*8+2*Math.sin(x*13));
      const mark=Math.max(smooth(.64,.98,scales)*(1-head),
        smooth(.72,.98,cheek)*head*.62)*smooth(.14,.34,Math.abs(z));
      return shade(mix(skin,ink,mark*.48),f,.17);
    },18,.085);
  const finPainted=(x:number,y:number,_z:number,f:number)=>
    shade(mix(cobalt,teal,.43+.24*Math.cos(x*24-y*19)),f,.16);
  const fish=swimmer([
    body, ...eyes(1.07,.36,.399,.065),
    ...[-1,1].map(side=>gillArc(.76,.17,.74,.484,side,'#376c7f',.12,.01)),
    blob({s:[.192,.058,.171],p:[1.57,-.26,0],top:'#244961',detail:1}),
    blob({s:[.185,.090,.171],p:[1.59,-.205,0],top:'#6196b4',detail:2}),
    blob({s:[.165,.087,.162],p:[1.61,-.309,0],top:'#78a8b6',detail:2}),
    sculptFin([[.68,.79,0],[.45,.91,0],[.10,.89,0],[-.32,.80,0],
      [-.69,.68,0],[-1.00,.52,0],[-1.35,.38,0],[-1.46,.29,0],
      [-1.29,.15,0],[-.88,.25,0],[-.45,.40,0],[-.03,.58,0],[.41,.69,0]],
      [0,0,1],.034,finPainted),
    sculptFin([[.22,-.53,0],[-.19,-.67,0],[-.60,-.67,0],[-1.07,-.51,0],
      [-1.38,-.39,0],[-1.19,-.26,0],[-.91,-.24,0],[-.44,-.41,0]],
      [0,0,1],.032,finPainted),
    sculptFin([[-1.45,.064,0],[-1.72,.20,0],[-1.98,.34,0],[-2.13,.31,0],
      [-2.20,.16,0],[-2.22,-.05,0],[-2.18,-.26,0],[-2.06,-.40,0],
      [-1.90,-.39,0],[-1.68,-.24,0],[-1.45,-.14,0]],
      [0,0,1],.057,(x,y,_z,f)=>shade(mix(cobalt,teal,.35+.20*Math.cos(Math.atan2(y+.04,-x-1.40)*29)),f,.17)),
    ...[-1,1].map(side=>fin([.61,-.48,side*.17],[.10,-.74,side*.32],
      [.15,-.51,side*.18],'#3f878d',.036)),
  ],2.3,.074,.36);
  const fins=[-1,1].map(side=>flap(fish.root,[
    sculptFin([[.055,.034,-side*.044],[-.18,.13,side*.12],[-.46,.09,side*.25],
      [-.62,-.04,side*.30],[-.54,-.20,side*.25],[-.33,-.24,side*.16],[-.10,-.12,side*.036]],
      [0,1,0],.042,finPainted),
  ],[.61,-.14,side*.426]));
  return {root:fish.root,anim(t){
    fish.anim(t);
    fins.forEach((fin,i)=>{fin.rotation.y=(i*2-1)*(.10+.22*Math.sin(t*2.65+i*.35));fin.rotation.x=(i*2-1)*.07*Math.sin(t*2.65-.6);});
  }};
}

function manatee(): Built {
  const grey='#807c71', underside='#555851';
  const root=new THREE.Group();
  const skin=countershade(grey,underside,-.27);
  const muzzle='#928c7c';
  const features:Geo[]=[
    loft([[1.79,.06,.14,-.14],[1.73,.28,.34,-.065],[1.56,.45,.46,.055],
      [1.27,.61,.56,.11],[.88,.75,.71,.13],[.38,.87,.81,.12],[-.24,.92,.84,.08],
      [-.73,.85,.77,.03],[-1.16,.66,.59,-.05],[-1.48,.37,.36,-.11],
      [-1.68,.16,.20,-.14],[-1.82,0,0,-.15]],skin,14),
    blob({s:[.10,.024,.275],p:[1.73,-.305,0],top:'#50574f',detail:2}),
  ];
  for(const side of [-1,1]){
    features.push(
      blob({s:[.252,.187,.219],p:[1.68,-.186,side*.147],top:muzzle,detail:2,
        color:(x,y,z,f)=>shade(col(x>.56&&Math.cos(y*36+z*14)*Math.sin(z*32)>.73?'#6d7069':muzzle),f,.09)}),
      blob({s:[.027,.024,.018],p:[1.861,-.080,side*.155],top:'#3c423e',detail:1}),
      blob({s:[.063,.055,.037],p:[1.49,.226,side*.433],top:'#252c29',detail:2}),
      blob({s:[.016,.013,.009],p:[1.508,.248,side*.466],top:'#b2b6a7',detail:1}),
    );
  }
  for(const side of [-1,1]){
    for(let i=0;i<10;i++){
      const row=Math.floor(i/5), column=i%5;
      const x=1.83-column*.025, y=-.15-row*.073-column*.011;
      const z=side*(.254+column*.019);
      features.push(spike([x,y,z],[.64,-.12-row*.31,side*.67],
        .008,.062+.035*hash(i*13+side),'#a59a84',4));
    }
  }
  root.add(piece(features));
  const tail=flap(root,[
    sculptFin([[.22,.07,-.13],[-.15,.025,-.22],[-.51,-.015,-.42],[-.85,-.055,-.61],
      [-1.10,-.075,-.56],[-1.27,-.085,-.28],[-1.32,-.095,0],[-1.27,-.085,.28],
      [-1.10,-.075,.56],[-.85,-.055,.61],[-.51,-.015,.42],[-.15,.025,.22],[.22,.07,.13]],
      [0,1,0],.12,skin),
  ],[-1.53,-.14,0]);
  const paddles=[-1,1].map(side=>flap(root,[
    sculptFin([[.23,.16,-side*.14],[.27,-.14,side*.04],[.13,-.44,side*.17],
      [-.04,-.76,side*.24],[-.23,-.89,side*.26],[-.44,-.80,side*.23],
      [-.44,-.49,side*.14],[-.32,-.14,-side*.045],[-.19,.13,-side*.14]],
      [0,0,side],.091,skin),
  ],[.77,-.32,side*.47]));
  tail.name='manatee-paddle-tail';paddles.forEach((p,i)=>p.name=`manatee-flipper-${i}`);
  return {root,anim(t){
    const effort=.68+.32*smooth(-.5,.8,Math.sin(t*.38));
    tail.rotation.z=.21*Math.sin(t*1.55)*effort;
    paddles.forEach((p,i)=>{
      p.rotation.x=(i*2-1)*.12*Math.sin(t*1.55+.8)*effort;
      p.rotation.z=.11*Math.sin(t*1.55+i*.6)*effort;
    });
  }};
}

/** Tapered arms use GPU waves, with a delayed response from root to tip. */
function arm(parent: THREE.Group, origin: V3, direction: number, length: number, width: number, color: string, phase: number, curl = 0, stroke = 0) {
  const reach=length*4;
  const sections:Section[]=Array.from({length:19},(_,i)=>{
    const u=i/18;
    const club=stroke&&length>.5&&u>.76?width*.42*Math.sin(Math.PI*(u-.76)/.24)**2:0;
    const radius=width*(1-u)**.76+club;
    return [-reach*u,radius,radius,0];
  });
  const geometry=loft(sections,(x,y,_z,f)=>shade(col(color),f,.10).multiplyScalar(1+.12*y/width+.04*x/reach),8);
  geometry.rotateZ(Math.PI/2);
  const mesh=piece([geometry]);
  mesh.position.set(...origin);
  mesh.rotation.y=direction;
  mesh.name=stroke?(length>.5?'squid-feeding-tentacle':'squid-arm'):curl?'dumbo-webbed-arm':'jelly-trailing-arm';
  parent.add(mesh);
  const uniforms={reefTime:uniform(0),reefReach:uniform(reach),reefPhase:uniform(phase),reefCurl:uniform(curl),reefStroke:uniform(stroke)};
  const {reefTime,reefReach,reefPhase,reefCurl,reefStroke}=uniforms;
  // Curl and stroke are fixed per arm, so the branch is chosen here rather than in the shader.
  const u=clamp(positionGeometry.y.negate().div(reefReach),0,1);
  const spread=reefReach.mul(u).mul(u).mul(float(.23).add(float(.19).mul(sin(reefTime.mul(2.1).add(reefPhase).sub(u.mul(4))))));
  let vertex:ShaderVec3;
  if(stroke>0){
    const jet=smoothstep(-.3,.9,sin(reefTime.mul(2).sub(u.mul(.82))));
    const angle=tslMix(reefCurl,.09,jet);
    const radius=reefReach.div(tslMax(.06,angle));
    const edge=radius.sub(positionGeometry.x);
    vertex=vec3(radius.sub(edge.mul(cos(angle.mul(u)))),edge.negate().mul(sin(angle.mul(u))),
      positionGeometry.z.add(reefReach.mul(reefStroke).mul(u).mul(u).mul(float(1).sub(jet.mul(.72)))
        .mul(sin(reefTime.mul(2).add(reefPhase).sub(u.mul(2.6))))));
  }else if(curl>0){
    const bendAngle=reefCurl.add(float(.48).mul(sin(reefTime.mul(2).add(reefPhase).sub(u.mul(3.6)))).mul(u)).mul(u);
    const radius=reefReach.div(reefCurl);
    const edge=radius.sub(positionGeometry.x);
    vertex=vec3(radius.sub(edge.mul(cos(bendAngle))).add(spread.mul(.2)),edge.negate().mul(sin(bendAngle)),positionGeometry.z);
  }else vertex=positionGeometry.add(vec3(spread,0,0));
  const sample=(p:THREE.Vector3,t:number)=>{
    const u=clamp01(-p.y/reach),spread=reach*u*u*(.23+.19*Math.sin(t*2.1+phase-u*4)),out=p.clone();
    if(stroke){
      const jet=smooth(-.3,.9,Math.sin(t*2-u*.82)),angle=THREE.MathUtils.lerp(curl,.09,jet);
      const radius=reach/Math.max(.06,angle),edge=radius-p.x;
      out.set(radius-edge*Math.cos(angle*u),-edge*Math.sin(angle*u),p.z+reach*stroke*u*u*(1-.72*jet)*Math.sin(t*2+phase-u*2.6));
    }else if(curl){
      const bend=(curl+.48*Math.sin(t*2+phase-u*3.6)*u)*u,radius=reach/curl,edge=radius-p.x;
      out.set(radius-edge*Math.cos(bend)+spread*.2,-edge*Math.sin(bend),p.z);
    }else out.x+=spread;
    return out;
  };
  const move=deform(mesh,stroke?'jet-arm':curl?'curled-arm':'drifting-arm',vertex,uniforms,
    [reach*(curl?1.1:.45),reach*(curl?.65:.06),reach*stroke],sample);
  mesh.name=stroke?(length>.5?'squid-feeding-tentacle':'squid-arm'):curl?'dumbo-webbed-arm':'jelly-trailing-arm';
  return move;
}

function jelly(): Built {
  const root = new THREE.Group();
  const bell = new THREE.Group();
  root.add(bell);
  const deep=col('#5764aa'), ice=col('#a7e7f4');
  const canopy=loft([[.77,0,0,0],[.69,.35,.35,0],[.49,.65,.65,0],
    [.21,.80,.80,0],[.03,.79,.79,0],[-.055,.69,.69,0]],
    (x,_y,_z,f)=>shade(mix(deep,ice,smooth(-.12,.69,x)),f,.11),16).rotateZ(Math.PI/2);
  const glass=new THREE.MeshLambertMaterial({
    vertexColors:true, flatShading:true, side:THREE.DoubleSide,
    transparent:true, opacity:.74, depthWrite:false,
  });
  const canopyMesh=new THREE.Mesh(canopy,glass);canopyMesh.name='jelly-translucent-bell';bell.name='jelly-pulsing-mantle';bell.add(canopyMesh);
  bell.add(piece([
    finish(new THREE.TorusGeometry(.72,.026,5,26).rotateX(Math.PI/2).translate(0,-.034,0),finPaint('#9ed6eb')),
    ...Array.from({length:4},(_,i)=>{const a=i*Math.PI/2;return blob({s:[.19,.09,.16],p:[.16*Math.cos(a),.065,.16*Math.sin(a)],top:'#9a81c4',belly:'#8c71bb',detail:1});}),
  ]));
  const arms = Array.from({length:10},(_,i) => {
    const angle=i*Math.PI/5;
    const inner=i%3===0;
    const radius=inner?.21:.69;
    const length=inner?.37+i%4*.027:.39+i%4*.045;
    return arm(bell,[radius*Math.cos(angle),inner?-.015:-.025,radius*Math.sin(angle)],
      angle,length,inner?.105:.023,inner?'#aa8ed2':i%2?'#729dd9':'#9584ca',angle);
  });
  return {root,anim(t){
    const pulse=Math.sin(t*2.2);
    bell.scale.set(1+.08*pulse,1-.09*pulse,1+.08*pulse);
    arms.forEach(move=>move(t));
  }};
}

function squid(): Built {
  const root = new THREE.Group();
  const coral='#ca6258', salmon='#e78f79', pale='#f4c1ac';
  const mantle = piece([
    loft([[1.88,0,0,0],[1.63,.10,.12,0],[1.26,.22,.25,0],
      [.85,.34,.37,0],[.47,.43,.46,0],[.16,.45,.47,0],
      [-.03,.36,.39,0],[-.12,.27,.31,0]],
      (_x,y,_z,f)=>shade(col(y<-.18?salmon:coral),f,.22),12).rotateZ(Math.PI/2),
  ]);
  root.add(mantle);
  mantle.name='squid-contracting-mantle';
  root.add(piece([
    loft([[.19,.28,.30,0],[.02,.35,.39,0],[-.21,.31,.33,0],[-.39,.18,.21,0]],
      finPaint(salmon),12).rotateZ(Math.PI/2),
    ...eyes(.20,-.10,.31,.087),
  ]));
  const fins = [-1,1].map(side => flap(root,[
    sculptFin([[0,-.62,0],[0,-.34,side*.32],[0,.02,side*.51],
      [0,.63,-side*.15],[0,.15,-side*.17]],
      [1,0,0],.048,finPaint('#b95354')),
  ],[0,1.23,side*.16]));
  const finMotion=fins.map((fin,i)=>{fin.name=`squid-mantle-fin-${i}`;return flexibleFin(fin,'tall',i*Math.PI,4.2,.12);});
  const arms=Array.from({length:10},(_,i)=>{
    const angle=i*Math.PI/5;
    const tentacle=i===2||i===7;
    return arm(root,[.17*Math.cos(angle),-.32,.17*Math.sin(angle)],-angle,
      tentacle?.64:.33+.025*(i%3),tentacle?.091:.086,
      tentacle||i%2===0?pale:salmon,angle,tentacle?.72:.49+.09*(i%3),tentacle?.19:.09);
  });
  root.rotation.z = -Math.PI*.4;
  return {root,anim(t){
    const phase=t*2;
    const jet=smooth(-.25,.95,Math.sin(phase));
    const width=1.055-.17*smooth(-.38,.93,Math.sin(phase-.25));
    mantle.scale.set(width,1+.025*jet,width);
    root.rotation.z=-Math.PI*.47+.045*Math.sin(t*2-.5);
    fins.forEach((fin,i)=>{
      const side=i*2-1;
      const finStroke=1-.72*jet;
      fin.rotation.x=side*(.19*jet+.33*finStroke*Math.sin(t*4.2));
      fin.rotation.y=side*.15*finStroke*Math.sin(t*4.2-.60);
      finMotion[i](t);
    });
    arms.forEach(move=>move(t));
  }};
}

// ---------------------------------------------------------------------------------------------
// Hand-made GLB creatures (src/reef-models.ts). Each rig keeps the model rigid and attached: every
// displacement is weighted to zero where a fin, flipper, arm or tail meets the body. Shader motion
// is mirrored on the CPU in `sample` (picking, bounds, audits) and is a pure function of t.
// ---------------------------------------------------------------------------------------------
/** `?models=classic` stand-ins for the two newest animals: a round, spotted puffer on the shared body wave
 * and a rigid king crab (carapace, claws and six walking legs) that the seabed walker carries. */
function pufferfish():Built{
  const brown='#7f735f',pale='#e6dfcf';
  const spots=(x:number,y:number,z:number,f:number)=>{
    const spot=hash(Math.round(x*26)*3.1+Math.round(y*26)*5.7+Math.round(z*26)*1.3)>.78&&y>-.08;
    return shade(spot?col(pale):mix(col(pale),col(brown),smooth(-.12,0,y)),f,.07,3);
  };
  const parts:Geo[]=[
    blob({s:[.31,.24,.235],p:[.02,0,0],top:brown,detail:2,color:spots}),
    blob({s:[.07,.05,.06],p:[.31,-.03,0],top:'#b9ad94',detail:1}),
    fin([-.25,.02,0],[-.47,.15,0],[-.47,-.13,0],brown,.035),
    fin([-.12,.21,0],[-.24,.30,0],[-.22,.17,0],brown,.03),
    fin([-.12,-.2,0],[-.24,-.28,0],[-.22,-.15,0],brown,.03),
    ...[-1,1].map(side=>fin([.08,-.02,side*.2],[-.02,.06,side*.31],[-.02,-.09,side*.29],'#a89a80',.025)),
    ...eyes(.2,.09,.17,.045),
  ];
  return swimmer(parts,2.6,.045,.55);
}
function kingCrab():Built{
  const red='#a24a3b',dark='#6a2d27',pale='#dcae92';
  const parts:Geo[]=[blob({s:[.19,.085,.2],p:[0,.03,0],top:red,belly:pale,bellyAt:.0,detail:1,jit:.12})];
  const segment=(a:V3,b:V3,thick:number,hex:string)=>{
    const d=new THREE.Vector3(b[0]-a[0],b[1]-a[1],b[2]-a[2]),len=d.length();
    const yaw=Math.atan2(-d.z,d.x),pitch=Math.atan2(d.y,Math.hypot(d.x,d.z));
    return blob({s:[len*.55,thick,thick],p:[(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2],r:[0,yaw,pitch],top:hex,detail:0,jit:.12});
  };
  for(const side of [-1,1]){
    for(let k=0;k<3;k++){
      const hip:V3=[.09-.11*k,.01,side*.15],angle=(.75-.75*k)*side,reach=.36-.02*Math.abs(k-1);
      const kneePoint:V3=[hip[0]+Math.sin(angle)*side*reach*.55,.09,side*(hip[2]*side+Math.cos(angle)*reach*.55)];
      const foot:V3=[hip[0]+Math.sin(angle)*side*reach,-.12,side*(hip[2]*side+Math.cos(angle)*reach)];
      parts.push(segment(hip,kneePoint,.026,red),segment(kneePoint,foot,.02,dark));
    }
    parts.push(segment([.15,0,side*.06],[.25,.0,side*.1],.03,red),
      blob({s:[.07,.04,.045],p:[.3,-.01,side*.1],top:side>0?red:dark,belly:pale,detail:1}));
  }
  parts.push(...eyes(.19,.08,.04,.025));
  return {root:(()=>{const g=new THREE.Group();g.add(piece(parts));return g;})(),anim(){}};
}

/** Procedural golden seahorse (`?models=classic`, or if seahorse_v1.glb fails to load): the same pose as the GLB
 * (snout +X, Y up, height 1, centred), built from faceted rings along an S-shaped spine with a curled tail. */
function goldenSeahorse():Built{
  const gold='#d8a43c',pale='#ecc764',dark='#a8742a';
  const banded=(x:number,y:number,z:number,f:number)=>shade(mix(col(gold),col(pale),smooth(-.02,.06,x)).multiplyScalar(((y*30)%1+1)%1<.28?.84:1),f,.08,2);
  const parts:Geo[]=[];
  // Trunk and neck: rings from the belly up to the head, the belly bulging forward (+X).
  for(let k=0;k<=9;k++){
    const u=k/9,y=-.12+u*.42,x=-.035+.055*Math.sin(Math.PI*(u*.85+.1))-.03*u,r=.05+.03*Math.sin(Math.PI*Math.min(1,u*1.25));
    parts.push(blob({s:[r,.042,r*.72],p:[x,y,0],top:gold,detail:1,color:banded}));
  }
  // Head, crown and snout.
  parts.push(blob({s:[.075,.068,.058],p:[-.03,.37,0],top:gold,detail:1,color:banded}),
    blob({s:[.1,.026,.026],p:[.1,.345,0],r:[0,0,-.12],top:gold,detail:1}),
    blob({s:[.022,.02,.02],p:[.19,.333,0],top:dark,detail:0}),
    spike([-.04,.43,0],[-.1,1,0],.022,.06,dark,4));
  // Tail: tapering rings down, then a forward spiral at the bottom.
  for(let k=0;k<=8;k++){
    const u=k/8,y=-.15-u*.27,x=-.045+.02*Math.sin(u*Math.PI);
    parts.push(blob({s:[.04-.018*u,.03,.03-.012*u],p:[x,y,0],top:gold,detail:0,color:banded}));
  }
  for(let k=0;k<=10;k++){
    const a=Math.PI+k/10*Math.PI*1.7,rad=.055-.025*k/10;
    parts.push(blob({s:[.02-.008*k/10,.02-.008*k/10,.016],p:[.01+Math.cos(a)*-rad,-.45+Math.sin(a)*-rad,0],top:dark,detail:0}));
  }
  parts.push(fin([-.085,.02,0],[-.16,-.04,0],[-.09,-.11,0],pale,.02),
    ...[-1,1].map(side=>fin([-.06,.28,side*.045],[-.1,.32,side*.07],[-.1,.25,side*.065],pale,.012)),
    ...eyes(-.005,.385,.05,.022));
  const geometry=merge(parts);geometry.computeBoundingBox();
  const box=geometry.boundingBox!,c=box.getCenter(new THREE.Vector3()),h=box.max.y-box.min.y;
  geometry.translate(-c.x,-c.y,-c.z);geometry.scale(1/h,1/h,1/h);geometry.computeBoundingBox();geometry.computeBoundingSphere();
  const root=new THREE.Group();root.add(new THREE.Mesh(geometry,bodyMat));
  root.userData.fitScale=.46;root.userData.seahorseTip=lowestPoint(geometry);
  return {root,anim(){}};
}
/** Lowest vertex of a geometry (optionally displaced by `offset`, a vec3 attribute times `amount`). */
function lowestPoint(geometry:Geo,offset?:string,amount=0){
  const pos=geometry.getAttribute('position'),off=offset?geometry.getAttribute(offset):undefined,low=new THREE.Vector3(0,Infinity,0);
  for(let i=0;i<pos.count;i++){
    const y=pos.getY(i)+(off?off.getY(i)*amount:0);
    if(y<low.y)low.set(pos.getX(i)+(off?off.getX(i)*amount:0),y,pos.getZ(i)+(off?off.getZ(i)*amount:0));
  }
  return low;
}

type ModelSample=(p:THREE.Vector3,t:number,index?:number)=>THREE.Vector3;
const modelMesh=(geometry:Geo)=>new THREE.Mesh(geometry,bodyMat);
const firstPart=(model:CreatureModel)=>model.parts.values().next().value as Geo;
const partNamed=(model:CreatureModel,needle:string)=>[...model.parts].find(([name])=>name.includes(needle))?.[1];
/** Right-handed rotations of a relative vector (TSL), matching Vector3.applyAxisAngle. */
const rotX=(v:ShaderVec3,a:ShaderVec3)=>vec3((v as any).x,(v as any).y.mul(cos(a)).sub((v as any).z.mul(sin(a))),(v as any).y.mul(sin(a)).add((v as any).z.mul(cos(a))));
const rotY=(v:ShaderVec3,a:ShaderVec3)=>vec3((v as any).x.mul(cos(a)).add((v as any).z.mul(sin(a))),(v as any).y,(v as any).z.mul(cos(a)).sub((v as any).x.mul(sin(a))));
const rotZ=(v:ShaderVec3,a:ShaderVec3)=>vec3((v as any).x.mul(cos(a)).sub((v as any).y.mul(sin(a))),(v as any).x.mul(sin(a)).add((v as any).y.mul(cos(a))),(v as any).z);
const AXIS_X=new THREE.Vector3(1,0,0),AXIS_Y=new THREE.Vector3(0,1,0),AXIS_Z=new THREE.Vector3(0,0,1);
const weightOf=(geometry:Geo,name:string)=>{const a=geometry.getAttribute(name);return (i?:number)=>i===undefined||!a?0:a.getX(i);};

/** Sea turtle: baked `_flipper` (side x weight, 0 at the shell edge). Front flippers lift and sweep
 * about a hinge under the shell rim; rear flippers trim. Stroke effort matches the procedural turtle. */
const TURTLE_SKEW=.55;
/** Glide pose offsets [lift, sweep, trim] (radians at full flipper weight). */
const TURTLE_HOLD:[number,number,number]=[.06,-.62,.06];
/** Neck pivot (model space): the shell's front rim ends at x ~ .25; head and neck lie ahead of it. */
const TURTLE_NECK:V3=[.25,.12,0];
function turtleModel(model:CreatureModel):Built{
  const root=new THREE.Group(),geometry=firstPart(model),mesh=modelMesh(geometry);root.add(mesh);
  // reefHold (0..1, default motion): glide phases fold the front flippers back along the shell.
  // reefHeadLift / reefHeadYaw (signature hover move, 0 at rest): the head and neck lift and turn about the neck.
  const uniforms={reefTime:uniform(0),reefStroke:uniform(1),reefHold:uniform(0),reefHeadLift:uniform(0),reefHeadYaw:uniform(0)};
  const {reefTime,reefStroke,reefHold,reefHeadLift,reefHeadYaw}=uniforms;
  const f=attribute('_flipper','float'),w=abs(f),side=sign(f),p=positionGeometry as any;
  const front=smoothstep(-.22,-.12,p.x),rear=float(1).sub(front);
  const effort=float(.58).add(float(.42).mul(smoothstep(-.4,.8,sin(reefTime.mul(.49))))).mul(reefStroke);
  // Default motion: a quick power downstroke and an unhurried recovery (skewed phase), the rear
  // flippers trailing a little behind; while holding, flippers ease into the swept-back glide pose.
  const raw=reefTime.mul(1.65),phase=ANIM?raw.sub(sin(raw).mul(TURTLE_SKEW)):raw;
  const keep=ANIM?float(1).sub(reefHold):float(1);
  let lift=sin(phase).mul(.42).mul(effort).mul(keep),sweep=cos(phase).mul(.22).mul(effort).mul(keep),trim=sin(phase.add(1.2)).mul(.16).mul(effort).mul(keep);
  if(ANIM){lift=lift.add(reefHold.mul(TURTLE_HOLD[0]));sweep=sweep.add(reefHold.mul(TURTLE_HOLD[1]));trim=trim.add(reefHold.mul(TURTLE_HOLD[2]));}
  const pivot=vec3(tslMix(float(-.33),float(.15),front),tslMix(float(-.05),float(-.03),front),side.mul(.22));
  let v:ShaderVec3=p.sub(pivot);
  v=rotY(v,side.mul(front).mul(w).mul(sweep));
  v=rotX(v,side.negate().mul(w).mul(front.mul(lift).add(rear.mul(trim))));
  // Head and neck: everything ahead of the shell's front rim (x > .25, never a flipper) bends about the neck.
  const headOf=(x:number,flipperWeight:number)=>smooth(TURTLE_NECK[0],TURTLE_NECK[0]+.08,x)*(1-smooth(0,.05,flipperWeight));
  const headMask=smoothstep(TURTLE_NECK[0],TURTLE_NECK[0]+.08,p.x).mul(float(1).sub(smoothstep(0,.05,w)));
  const neck=vec3(...TURTLE_NECK);
  const flipped=(pivot as any).add(v);
  const headed=neck.add(rotY(rotZ(flipped.sub(neck),reefHeadLift.mul(headMask)),reefHeadYaw.mul(headMask)));
  const flipper=weightOf(geometry,'_flipper'),NECK=new THREE.Vector3(...TURTLE_NECK);
  const sample:ModelSample=(q,t,i)=>{
    const out=flipperSample(q,t,i),hl=uniforms.reefHeadLift.value,hy=uniforms.reefHeadYaw.value;
    if(!hl&&!hy)return out;
    const m=headOf(q.x,Math.abs(flipper(i)));if(!m)return out;
    return out.sub(NECK).applyAxisAngle(AXIS_Z,hl*m).applyAxisAngle(AXIS_Y,hy*m).add(NECK);
  };
  const flipperSample:ModelSample=(q,t,i)=>{
    const fw=flipper(i),ww=Math.abs(fw),sd=Math.sign(fw);if(!ww)return q.clone();
    const fr=smooth(-.22,-.12,q.x),re=1-fr,eff=(.58+.42*smooth(-.4,.8,Math.sin(t*.49)))*uniforms.reefStroke.value,ph=ANIM?skew(t*1.65,TURTLE_SKEW):t*1.65;
    const H=ANIM?uniforms.reefHold.value:0,keep=1-H;
    const pv=new THREE.Vector3(THREE.MathUtils.lerp(-.33,.15,fr),THREE.MathUtils.lerp(-.05,-.03,fr),sd*.22);
    const li=.42*Math.sin(ph)*eff*keep+H*TURTLE_HOLD[0],sw=.22*Math.cos(ph)*eff*keep+H*TURTLE_HOLD[1],tr=.16*Math.sin(ph+1.2)*eff*keep+H*TURTLE_HOLD[2];
    return q.clone().sub(pv).applyAxisAngle(AXIS_Y,sd*fr*ww*sw)
      .applyAxisAngle(AXIS_X,-sd*ww*(fr*li+re*tr)).add(pv);
  };
  const animate=deform(mesh,"turtle-flippers",headed,uniforms,ANIM?[.22,.17,.22]:[.17,.17,.17],sample);
  return {root,anim:animate};
}

/** Manta: one surface. Wings flap with a delayed, curling tip by distance from the centreline;
 * cephalic fins and dorsal fin (inside |z|<.1) stay rigid; the whip tail sways from its root. */
const MANTA_SPAN_LAG=1.35,MANTA_CHORD_LAG=.9,MANTA_SKEW=.42;
function mantaModel(model:CreatureModel):Built{
  const root=new THREE.Group(),geometry=firstPart(model),mesh=modelMesh(geometry);root.add(mesh);
  const uniforms={reefTime:uniform(0),reefAmplitude:uniform(.15),reefTail:uniform(.035)};
  const {reefTime,reefAmplitude,reefTail}=uniforms,p=positionGeometry as any;
  const s=tslMax(0,abs(p.z).sub(.10)).div(.465);
  // Default motion: the wave runs out along the span with more delay (tips whip after the root)
  // and back along the chord (trailing edge after leading edge); the downstroke is the quick half.
  const wingPhase=ANIM?reefTime.mul(1.4).sub(s.mul(MANTA_SPAN_LAG)).add(p.x.mul(MANTA_CHORD_LAG)):reefTime.mul(1.4).sub(s.mul(.9));
  const lift=reefAmplitude.mul(s.mul(.45).add(s.mul(s).mul(.55))).mul(sin(ANIM?wingPhase.sub(sin(wingPhase).mul(MANTA_SKEW)):wingPhase));
  const u=clamp(p.x.negate().div(.5),0,1).mul(float(1).sub(smoothstep(.02,.05,abs(p.z))));
  const sway=reefTail.mul(u).mul(u).mul(sin(reefTime.mul(1.65).sub(u.mul(3))));
  const sample:ModelSample=(q,t)=>{
    const sp=Math.max(0,Math.abs(q.z)-.10)/.465,uu=clamp01(-q.x/.5)*(1-smooth(.02,.05,Math.abs(q.z)));
    const wp=ANIM?t*1.4-sp*MANTA_SPAN_LAG+q.x*MANTA_CHORD_LAG:t*1.4-sp*.9;
    return q.clone().add(new THREE.Vector3(0,uniforms.reefAmplitude.value*(.45*sp+.55*sp*sp)*Math.sin(ANIM?skew(wp,MANTA_SKEW):wp),
      uniforms.reefTail.value*uu*uu*Math.sin(t*1.65-uu*3)));
  };
  return {root,anim:deform(mesh,'manta-wings',p.add(vec3(0,lift,sway)),uniforms,[0,.15,.035],sample)};
}

/** Manatee: baked `_tail` (0..1 behind x=-.2) and `_flipper` (side x weight). The paddle tail
 * beats up and down; the flippers row and scull. Effort matches the procedural manatee. */
const MANATEE_FOLLOW=.8,MANATEE_SKEW=.3;
function manateeModel(model:CreatureModel):Built{
  const root=new THREE.Group(),geometry=firstPart(model),mesh=modelMesh(geometry);root.add(mesh);
  const uniforms={reefTime:uniform(0),reefStroke:uniform(1)};
  const {reefTime,reefStroke}=uniforms,p=positionGeometry as any;
  const tail=attribute('_tail','float'),f=attribute('_flipper','float'),w=abs(f),side=sign(f);
  const effort=float(.68).add(float(.32).mul(smoothstep(-.5,.8,sin(reefTime.mul(.38))))).mul(reefStroke);
  const phase=reefTime.mul(1.55);
  const tailPivot=vec3(-.20,-.02,0);
  // Default motion: the paddle's trailing edge follows through behind its root (phase lag by tail
  // weight) and the upstroke is the slow half, so the fluke reads as a soft, heavy paddle.
  const tailPhase=ANIM?phase.sub(tail.mul(MANATEE_FOLLOW)):phase;
  const afterTail=tailPivot.add(rotZ(p.sub(tailPivot),tail.mul(.21).mul(sin(ANIM?tailPhase.sub(sin(tailPhase).mul(MANATEE_SKEW)):tailPhase)).mul(effort)));
  const finPivot=vec3(.30,-.05,side.mul(.13));
  let v:ShaderVec3=afterTail.sub(finPivot);
  v=rotZ(v,w.mul(.11).mul(sin(phase.add(tslMix(float(0),float(.6),step(0,f))))).mul(effort));
  v=rotX(v,side.mul(w).mul(.12).mul(sin(phase.add(.8))).mul(effort));
  const tailOf=weightOf(geometry,'_tail'),finOf=weightOf(geometry,'_flipper');
  const sample:ModelSample=(q,t,i)=>{
    const tw=tailOf(i),fw=finOf(i),ww=Math.abs(fw),sd=Math.sign(fw);
    const eff=(.68+.32*smooth(-.5,.8,Math.sin(t*.38)))*uniforms.reefStroke.value,ph=t*1.55;
    const tph=ANIM?skew(ph-tw*MANATEE_FOLLOW,MANATEE_SKEW):ph;
    const tp=new THREE.Vector3(-.20,-.02,0),out=q.clone().sub(tp).applyAxisAngle(AXIS_Z,tw*.21*Math.sin(tph)*eff).add(tp);
    if(!ww)return out;
    const fp=new THREE.Vector3(.30,-.05,sd*.13);
    return out.sub(fp).applyAxisAngle(AXIS_Z,ww*.11*Math.sin(ph+(fw>=0?.6:0))*eff)
      .applyAxisAngle(AXIS_X,sd*ww*.12*Math.sin(ph+.8)*eff).add(fp);
  };
  return {root,anim:deform(mesh,"manatee-paddles",(finPivot as any).add(v),uniforms,[.07,.07,.07],sample)};
}

/** Squid (mantle tip +X, swims tip first): the mantle squeezes on each jet (every pi seconds, in
 * step with the route's surge), fins scull between jets, arms trail, bunch during the jet and wave. */
const SQUID_FIN_WAVE=22;
function squidModel(model:CreatureModel):Built{
  const root=new THREE.Group(),geometry=firstPart(model),mesh=modelMesh(geometry);root.add(mesh);
  // reefFinGain (signature hover move, 1 at rest) scales the fin ripple.
  const uniforms={reefTime:uniform(0),reefFinGain:uniform(1)};
  const {reefTime,reefFinGain}=uniforms,p=positionGeometry as any;
  const jet=smoothstep(-.25,.95,sin(reefTime.mul(2)));
  const width=float(1.055).sub(float(.17).mul(smoothstep(-.38,.93,sin(reefTime.mul(2).sub(.25)))));
  const q=vec3(0,p.y.add(.01),p.z),r=tslMax(length(q),1e-4);
  const squeeze=q.mul(tslMin(r,.085).div(r)).mul(float(1).sub(width)).mul(smoothstep(.03,.10,p.x)).negate();
  const finStroke=float(1).sub(jet.mul(.72));
  // Default motion: a ripple runs back along the fin (from the mantle tip) instead of a rigid flap.
  const fin=tslMax(0,abs(p.z).sub(.055)).mul(smoothstep(.26,.32,p.x)).mul(.6).mul(finStroke).mul(reefFinGain).mul(sin(ANIM?reefTime.mul(4.2).add(p.x.mul(SQUID_FIN_WAVE)):reefTime.mul(4.2)));
  const u=clamp(p.x.negate().sub(.06).div(.44),0,1),wave=u.mul(u).mul(.05).mul(float(1).sub(jet.mul(.6)));
  const gather=float(1).sub(jet.mul(.3).mul(u));
  const arms=vec3(0,p.y.add(.01).mul(gather.sub(1)).add(wave.mul(sin(reefTime.mul(2).sub(u.mul(2.6)).add(p.z.mul(9))))),
    p.z.mul(gather.sub(1)).add(wave.mul(sin(reefTime.mul(2).add(1.3).sub(u.mul(2.6)).add(p.y.mul(9))))));
  const sample:ModelSample=(v,t)=>{
    const j=smooth(-.25,.95,Math.sin(t*2)),wd=1.055-.17*smooth(-.38,.93,Math.sin(t*2-.25));
    const qy=v.y+.01,rr=Math.max(Math.hypot(qy,v.z),1e-4),k=-Math.min(rr,.085)/rr*(1-wd)*smooth(.03,.10,v.x);
    const fn=Math.max(0,Math.abs(v.z)-.055)*smooth(.26,.32,v.x)*.6*(1-.72*j)*uniforms.reefFinGain.value*Math.sin(t*4.2+(ANIM?v.x*SQUID_FIN_WAVE:0));
    const uu=clamp01((-v.x-.06)/.44),wv=uu*uu*.05*(1-.6*j),g=1-.3*j*uu;
    return new THREE.Vector3(v.x,v.y+qy*k+fn+qy*(g-1)+wv*Math.sin(t*2-uu*2.6+v.z*9),
      v.z+v.z*k+v.z*(g-1)+wv*Math.sin(t*2+1.3-uu*2.6+v.y*9));
  };
  return {root,anim:deform(mesh,'squid-jet',p.add(squeeze).add(vec3(0,fin,0)).add(arms),uniforms,[.06,.06,.06],sample)};
}

/** Jellyfish: the bell, oral arms and tentacles pulse together about the bell rim (x/z), the bell
 * also flattens; arms and tentacles sway by depth below the rim, so their roots never move off it.
 * The bell keeps its inward-facing, double-sided translucent look at the site's .74 opacity. */
const JELLY_SKEW=.6,JELLY_LAG=.42;
/** Bell pulse in [-1,1] (1 relaxed and wide): a quick contraction and a slow, buoyant relaxation. */
const jellyBeat=(t:number)=>Math.sin(skew(t*2.2,JELLY_SKEW));
function jellyModel(model:CreatureModel):Built{
  const RIM=.201,root=new THREE.Group(),pulse=new THREE.Group();pulse.position.y=RIM;root.add(pulse);pulse.name='jelly-pulsing-mantle';
  root.userData.skin='site';
  const bellGeometry=partNamed(model,'bell')!.clone().translate(0,-RIM,0);
  const bell=new THREE.Mesh(bellGeometry,new THREE.MeshLambertMaterial({vertexColors:true,flatShading:true,side:THREE.DoubleSide,transparent:true,opacity:.74,depthWrite:false}));
  bell.name='jelly-translucent-bell';pulse.add(bell);
  const sway=(geometry:Geo,name:string,amplitude:number,stalk=1)=>{
    const mesh=modelMesh(geometry.clone().translate(0,-RIM,0));pulse.add(mesh);
    // reefSquash: the part above the rim (the oral stalk inside the bell) flattens with the bell. `stalk`
    // trims the stalk top (by 9%) so its cap sits under the pale inner layer instead of poking through it.
    const uniforms={reefTime:uniform(0),reefSway:uniform(amplitude),reefSquash:uniform(1)};
    const {reefTime,reefSway,reefSquash}=uniforms,p=positionGeometry as any;
    const u=clamp(p.y.negate().div(.7),0,1),k=reefSway.mul(u).mul(u);
    // Default motion: lower tentacles follow the bell's pulse late (lag grows with depth), so the
    // skirt flares after each contraction instead of breathing in lockstep with the bell.
    const beatAt=(x:any)=>{const ph=x.mul(2.2);return sin(ph.sub(sin(ph).mul(JELLY_SKEW)));};
    const lag=ANIM?float(1).add(beatAt(reefTime.sub(u.mul(JELLY_LAG))).mul(.08)).div(float(1).add(beatAt(reefTime).mul(.08))):float(1);
    const vertex=vec3(p.x.mul(lag).add(k.mul(sin(reefTime.mul(2.1).sub(u.mul(4)).add(p.z.mul(6))))),
      tslMin(p.y,0).add(tslMax(p.y,0).mul(reefSquash).mul(stalk)),p.z.mul(lag).add(k.mul(sin(reefTime.mul(1.7).add(1).sub(u.mul(3.6)).add(p.x.mul(6))))));
    const move=deform(mesh,name,vertex,uniforms,[amplitude,0,amplitude],(q,t)=>{
      const uu=clamp01(-q.y/.7),kk=uniforms.reefSway.value*uu*uu;
      const lg=ANIM?(1+.08*jellyBeat(t-uu*JELLY_LAG))/(1+.08*jellyBeat(t)):1;
      return new THREE.Vector3(q.x*lg+kk*Math.sin(t*2.1-uu*4+q.z*6),Math.min(q.y,0)+Math.max(q.y,0)*uniforms.reefSquash.value*stalk,q.z*lg+kk*Math.sin(t*1.7+1-uu*3.6+q.x*6));
    });
    return {move,squash:uniforms.reefSquash};
  };
  const parts=[sway(partNamed(model,'tentacles')!,'jelly-tentacles',.07),sway(partNamed(model,'oral')!,'jelly-oral-arms',.04,.91)];
  return {root,anim(t){
    const beat=ANIM?jellyBeat(t):Math.sin(t*2.2);
    pulse.scale.set(1+.08*beat,1,1+.08*beat);
    bell.scale.y=1-.09*beat;
    parts.forEach(part=>{part.move(t);part.squash.value=1-.09*beat;});
  }};
}

/** Octopus (sprawled, mantle +X): baked `_arm` (0 on the mantle, 1 at the tips). Arms lift together
 * in a slow umbrella beat with a travelling wave and gather slightly; the body hovers. */
const OCTO_SKEW=.5;
/** Hover curl at full strength: arm-tip lift, inward gather (fractions of the model) and mantle swell. */
const OCTO_CURL:V3=[.075,.05,.07];
function octopusModel(model:CreatureModel):Built{
  const root=new THREE.Group(),body=new THREE.Group();root.add(body);
  const geometry=firstPart(model),mesh=modelMesh(geometry);body.add(mesh);
  // reefCurl (signature hover move, 0 at rest): the arm tips curl up and in and the mantle swells.
  const uniforms={reefTime:uniform(0),reefAmplitude:uniform(1),reefCurl:uniform(0)};
  const {reefTime,reefAmplitude,reefCurl}=uniforms,p=positionGeometry as any,a=attribute('_arm','float');
  const a2=a.mul(a).mul(reefAmplitude);
  let vertex:ShaderVec3;
  if(ANIM){
    // Default motion: a skewed umbrella beat (arms snap down and together, then drift open),
    // a curl wave that travels out to the tips, and a slow breathing swell of the mantle.
    const raw=reefTime.mul(1.5),umbrella=sin(raw.sub(sin(raw).mul(OCTO_SKEW)));
    const lift=a2.mul(float(.06).mul(umbrella).add(float(.045).mul(sin(reefTime.mul(2.2).sub(a.mul(4)).add(p.x.mul(6)).add(p.z.mul(5))))))
      .add(a.mul(a).mul(reefCurl).mul(OCTO_CURL[0]));
    const gather=a2.mul(.07).mul(float(.5).sub(float(.5).mul(umbrella))).negate().sub(a.mul(reefCurl).mul(OCTO_CURL[1]));
    const mantle=smoothstep(.02,.12,p.y).mul(smoothstep(-.02,.12,p.x)).mul(float(1).sub(smoothstep(0,.05,a)));
    const swell=mantle.mul(float(.05).mul(sin(reefTime.mul(1.1).add(.5))).add(reefCurl.mul(OCTO_CURL[2])));
    vertex=vec3(p.x.add(p.x.sub(.08).mul(gather)).add(p.x.sub(.13).mul(swell)),p.y.add(lift).add(p.y.sub(.07).mul(swell)),p.z.add(p.z.mul(gather)).add(p.z.mul(swell)));
  }else{
    const lift=a2.mul(float(.05).mul(sin(reefTime.mul(1.5))).add(float(.035).mul(sin(reefTime.mul(2).sub(a.mul(3)).add(p.x.mul(6)).add(p.z.mul(5))))));
    const gather=a2.mul(.06).mul(float(.5).add(float(.5).mul(sin(reefTime.mul(1.5).add(.6))))).negate();
    vertex=vec3(p.x.add(p.x.sub(.08).mul(gather)),p.y.add(lift),p.z.add(p.z.mul(gather)));
  }
  const arm=weightOf(geometry,'_arm');
  const sample:ModelSample=(q,t,i)=>{
    const aa=arm(i),k=aa*aa*uniforms.reefAmplitude.value;
    if(ANIM){
      const um=Math.sin(skew(t*1.5,OCTO_SKEW));
      const cu=uniforms.reefCurl.value;
      const l=k*(.06*um+.045*Math.sin(t*2.2-aa*4+q.x*6+q.z*5))+aa*aa*cu*OCTO_CURL[0],g=-k*.07*(.5-.5*um)-aa*cu*OCTO_CURL[1];
      const sw=smooth(.02,.12,q.y)*smooth(-.02,.12,q.x)*(1-smooth(0,.05,aa))*(.05*Math.sin(t*1.1+.5)+cu*OCTO_CURL[2]);
      return new THREE.Vector3(q.x+(q.x-.08)*g+(q.x-.13)*sw,q.y+l+(q.y-.07)*sw,q.z+q.z*g+q.z*sw);
    }
    if(!k)return q.clone();
    const l=k*(.05*Math.sin(t*1.5)+.035*Math.sin(t*2-aa*3+q.x*6+q.z*5)),g=-k*.06*(.5+.5*Math.sin(t*1.5+.6));
    return new THREE.Vector3(q.x+(q.x-.08)*g,q.y+l,q.z+q.z*g);
  };
  const animate=deform(mesh,'octopus-arms',vertex,uniforms,ANIM?[.06,.11,.06]:[.04,.09,.04],sample);
  // Default motion: each umbrella snap lifts the body a touch, then it settles (a small jet bob).
  return {root,anim(t){animate(t);body.position.y=ANIM?-.035*Math.sin(skew(t*1.5,OCTO_SKEW)-.5):.03*Math.sin(t*1.5+1);}};
}

/** Submarine: hull, unlit warm porthole glow and a propeller spinning about its own hub. */
function submarineModel(model:CreatureModel):Built{
  const root=new THREE.Group(),body=new THREE.Group();root.add(body);
  const hull=modelMesh(partNamed(model,'hull')!);hull.name='submarine-hull';body.add(hull);
  const glowGeometry=partNamed(model,'glow');
  if(glowGeometry){
    const glow=new THREE.Mesh(glowGeometry,new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide}));
    glow.material.userData.unlit=true;glow.name='submarine-porthole-glow';body.add(glow);
  }
  const hub=new THREE.Vector3(-.463,-.092,0);
  const propeller=modelMesh(partNamed(model,'propeller')!.clone().translate(-hub.x,-hub.y,-hub.z));
  propeller.position.copy(hub);propeller.name='submarine-propeller';body.add(propeller);
  return {root,anim(t){
    propeller.rotation.x=t*7;
    const wash=root.userData.washTime as THREE.UniformNode<number>|undefined;if(wash)wash.value=t;
    body.rotation.x=.025*Math.sin(t*.7);
    body.rotation.z=.018*Math.sin(t*.55);
  }};
}

/**
 * Round 3b propeller wash: a short, cheap trail of small bubbles streaming back from the submarine's
 * propeller hub and rising a little as they fade. One sprite batch (16 points) in the sub's own frame,
 * driven only by the sub's animation clock, so it is deterministic and stops with pause / calm water.
 * Added after the creature's bounds are measured, so hit boxes and routes are unchanged.
 */
function addPropWash(root:THREE.Object3D){
  const propeller=root.getObjectByName('submarine-propeller');
  // Only the GLB submarine (its hub and units); `?models=classic` keeps the procedural one as it was.
  if(!propeller?.parent||!root.getObjectByName('submarine-hull'))return;
  const N=16,seed=new Float32Array(N*4);
  for(let i=0;i<N;i++)seed.set([(i+hash(i*3.7)*.6)/N,hash(i*5.3)*2-1,hash(i*7.1)*2-1,.75+hash(i*9.7)*.5],i*4);
  const a=instancedBufferAttribute(new THREE.InstancedBufferAttribute(seed,4));
  const time=uniform(0);root.userData.washTime=time;
  const canvas=document.createElement('canvas');canvas.width=canvas.height=32;
  const ctx=canvas.getContext('2d')!;const g=ctx.createRadialGradient(16,16,0,16,16,15);
  g.addColorStop(0,'rgba(255,255,255,.15)');g.addColorStop(.7,'rgba(255,255,255,.35)');g.addColorStop(.88,'rgba(255,255,255,.95)');g.addColorStop(1,'rgba(255,255,255,0)');
  ctx.fillStyle=g;ctx.beginPath();ctx.arc(16,16,15,0,Math.PI*2);ctx.fill();
  const map=new THREE.CanvasTexture(canvas);map.colorSpace=THREE.SRGBColorSpace;
  const material=new THREE.PointsNodeMaterial({map,color:'#eafcff',transparent:true,depthWrite:false,sizeAttenuation:true});
  const LIFE=1.5;
  const p=time.div(LIFE).add(a.x).fract();
  const spread=p.mul(.16).add(.02);
  const hub=propeller.position;
  material.positionNode=vec3(
    float(hub.x).sub(p.mul(1.05)).sub(.06),
    float(hub.y).add(a.y.mul(spread)).add(p.mul(p).mul(.32)).add(sin(time.mul(3.1).add(a.x.mul(40))).mul(spread).mul(.35)),
    float(hub.z).add(a.z.mul(spread)).add(cos(time.mul(2.7).add(a.x.mul(31))).mul(spread).mul(.35)));
  material.sizeNode=a.w.mul(p.mul(.6).add(.55)).mul(.22);
  material.opacityNode=smoothstep(0,.08,p).mul(float(1).sub(smoothstep(.5,1,p))).mul(.7);
  const wash=new THREE.Sprite(material);
  wash.count=N;wash.frustumCulled=false;wash.name='submarine-prop-wash';wash.renderOrder=3;
  wash.raycast=()=>{};
  propeller.parent.add(wash);
}

/** King crab (front +X, +Z = its right side): baked `_leg` (signed limb id: 0 body, ±1 claw, ±2..4 walking legs
 * front to back) and `_legw` (0 at the hip, .5 at the knee, 1 at the tip), with each limb's hip and knee pivots
 * and hinge axis in the root extras `rig`. Limbs are piecewise rigid: knee flex about the knee (outer half only),
 * then lift about the hip hinge axis, then swing about +Y through the hip. The walking legs step in an
 * alternating tripod (R2 L3 R4 against L2 R3 L4, half a cycle apart) on `reefWalk`, the gait cycle count the
 * walker route derives from distance walked, so a planted foot travels back exactly as fast as the body moves
 * forward. Each leg's swing is scaled by its forward lever so all six share one stride. Claws sway on the clock. */
type CrabRig=Record<string,{hip:number[];knee:number[];axis:number[];out:number[]}>;
/** Duty factor (fraction of a cycle a foot is planted; both tripods are down for .1 of each half cycle),
 * middle-leg swing (rad), swing-phase lift (rad, negative raises) and knee fold (rad). */
const CRAB_DUTY=.6,CRAB_SWING=.18,CRAB_LIFT=-.40,CRAB_KNEE=.32;
const CRAB_LIMBS=[1,2,3,4,-1,-2,-3,-4],CRAB_GROUP_A=new Set([2,-3,4]);
/** Claw raise at full strength (rad): knee flex, lift about the hip hinge (negative raises) and outward swing. */
const CRAB_RAISE:V3=[-.55,-.35,.25];
/** Rotation of a relative vector about a unit axis (TSL), matching Vector3.applyAxisAngle. */
const rotAxis=(v:ShaderVec3,axis:ShaderVec3,angle:ShaderVec3)=>{
  const c=cos(angle as any),s=sin(angle as any);
  return (v as any).mul(c).add(cross(axis as any,v as any).mul(s)).add((axis as any).mul(dot(axis as any,v as any)).mul(float(1).sub(c)));
};
function crabModel(model:CreatureModel):Built{
  const root=new THREE.Group(),geometry=firstPart(model),mesh=modelMesh(geometry);root.add(mesh);
  const rig=(model.extras?.rig??{}) as CrabRig;
  const legOf=weightOf(geometry,'_leg'),weightAt=weightOf(geometry,'_legw');
  const positions=geometry.getAttribute('position');
  // Tip of each limb (largest _legw) gives its forward lever about the hip's vertical axis.
  const tips=new Map<number,{w:number;z:number;x:number;index:number}>();
  for(let i=0;i<positions.count;i++){
    const k=Math.round(legOf(i)),w=weightAt(i);if(!k)continue;
    const best=tips.get(k);if(!best||w>best.w)tips.set(k,{w,z:positions.getZ(i),x:positions.getX(i),index:i});
  }
  const lever=(k:number)=>Math.max(.05,Math.abs((tips.get(k)?.z??0)-(rig[String(k)]?.hip[2]??0)));
  const reference=lever(3);
  const amplitude=(k:number)=>CRAB_SWING*reference/lever(k);
  root.userData.crabStride=2*CRAB_SWING*reference/CRAB_DUTY;
  root.userData.groundY=(model.extras?.ground_y as number|undefined)??geometry.boundingBox?.min.y;
  // reefRaise (signature hover move, 0 at rest): both claws lift about their hips and open outward a little.
  const uniforms={reefTime:uniform(0),reefWalk:uniform(.05),reefGait:uniform(1),reefRaise:uniform(0)};
  // Per-leg ground correction (rad about the hip hinge, + lowers), set each frame by the walker so every foot
  // meets the sand under it even where the sand is not flat.
  const feet=new Map(CRAB_LIMBS.filter(k=>Math.abs(k)>1).map(k=>[k,uniform(0)]));
  const {reefTime,reefWalk,reefGait,reefRaise}=uniforms,p=positionGeometry as any;
  const leg=attribute('_leg','float'),w=attribute('_legw','float');
  /** Knee, lift and swing angles of limb k (CPU mirror of the shader below). */
  const angles=(k:number,walk:number,t:number,gait:number):[number,number,number]=>{
    const side=Math.sign(k);
    if(Math.abs(k)===1){
      const phase=k>0?0:1.9;
      const raise=uniforms.reefRaise.value;
      return [.06*Math.sin(t*.83+phase)+CRAB_RAISE[0]*raise,(-.03+.05*Math.sin(t*.41+phase))*gait+CRAB_RAISE[1]*raise,side*(.05*Math.sin(t*.57+phase)*gait+CRAB_RAISE[2]*raise)];
    }
    const u=walk+(CRAB_GROUP_A.has(k)?0:.5),f=u-Math.floor(u),A=amplitude(k);
    const foot=feet.get(k)!.value;
    if(f<CRAB_DUTY)return [0,foot,side*A*(1-2*f/CRAB_DUTY)*gait];
    const s=(f-CRAB_DUTY)/(1-CRAB_DUTY),e=Math.sin(Math.PI*s)*gait;
    return [CRAB_KNEE*e,CRAB_LIFT*e+foot,side*(-A+2*A*s*s*(3-2*s))*gait];
  };
  let hip:any=vec3(0,0,0),knee:any=vec3(0,0,0),axis:any=vec3(0,0,0),kneeAngle:any=float(0),liftAngle:any=float(0),swingAngle:any=float(0);
  for(const k of CRAB_LIMBS){
    const r=rig[String(k)];if(!r)continue;
    const mask=float(1).sub(step(.5,abs(leg.sub(k)))),side=Math.sign(k);
    hip=hip.add(vec3(...r.hip as V3).mul(mask));knee=knee.add(vec3(...r.knee as V3).mul(mask));axis=axis.add(vec3(...r.axis as V3).mul(mask));
    let kn:any,li:any,sw:any;
    if(Math.abs(k)===1){
      const phase=k>0?0:1.9;
      kn=sin(reefTime.mul(.83).add(phase)).mul(.06).add(reefRaise.mul(CRAB_RAISE[0]));
      li=float(-.03).add(sin(reefTime.mul(.41).add(phase)).mul(.05)).mul(reefGait).add(reefRaise.mul(CRAB_RAISE[1]));
      sw=sin(reefTime.mul(.57).add(phase)).mul(.05*side).mul(reefGait).add(reefRaise.mul(CRAB_RAISE[2]*side));
    }else{
      const A=amplitude(k),f=fract(reefWalk.add(CRAB_GROUP_A.has(k)?0:.5));
      const lifted=step(CRAB_DUTY,f),s=clamp(f.sub(CRAB_DUTY).div(1-CRAB_DUTY),0,1);
      const e=sin(s.mul(Math.PI)).mul(lifted).mul(reefGait);
      kn=e.mul(CRAB_KNEE);li=e.mul(CRAB_LIFT).add(feet.get(k)!);
      const planted=float(1).sub(f.mul(2/CRAB_DUTY)).mul(A),swinging=s.mul(s).mul(float(3).sub(s.mul(2))).mul(2*A).sub(A);
      sw=tslMix(planted,swinging,lifted).mul(side).mul(reefGait);
    }
    kneeAngle=kneeAngle.add(kn.mul(mask));liftAngle=liftAngle.add(li.mul(mask));swingAngle=swingAngle.add(sw.mul(mask));
  }
  const outer=step(.5,w);
  let v:any=rotAxis(p.sub(knee),axis,kneeAngle.mul(outer)).add(knee);
  v=rotAxis(v.sub(hip),axis,liftAngle).add(hip);
  v=rotY(v.sub(hip),swingAngle).add(hip);
  const H=new THREE.Vector3(),K=new THREE.Vector3(),X=new THREE.Vector3();
  const sample:ModelSample=(q,t,i)=>{
    const k=Math.round(legOf(i)),r=rig[String(k)];if(!k||!r)return q.clone();
    const [kn,li,sw]=angles(k,uniforms.reefWalk.value,t,uniforms.reefGait.value);
    H.fromArray(r.hip);K.fromArray(r.knee);X.fromArray(r.axis);
    const out=q.clone();
    if(weightAt(i)>=.5)out.sub(K).applyAxisAngle(X,kn).add(K);
    return out.sub(H).applyAxisAngle(X,li).applyAxisAngle(AXIS_Y,sw).add(H);
  };
  root.userData.crabFeet={mesh,sample,feet,
    tips:[...feet.keys()].map(k=>{const r=rig[String(k)],tip=tips.get(k)!;
      return {k,index:tip.index,lever:Math.max(.05,Math.hypot(tip.x-(r?.hip[0]??0),tip.z-(r?.hip[2]??0)))};})};
  return {root,anim:deform(mesh,'crab-legs',v,uniforms,[.09,.09,.09],sample)};
}

/** Golden seahorse (snout +X, Y up, +Z = its left side, height 1). Baked weights: `_curlin` / `_curlout` (full
 * offsets to a tighter / looser tail curl: pos += _curlin*max(c,0) + _curlout*max(-c,0), c in -1..1), `_head` (nod
 * about +Z through the neck pivot in the root extras), `_fin` / `_finu` (dorsal fin: 0 root .. 1 edge, and position
 * along its base) and `_pec` (pectorals, sign = side). The modeler's offline check found no self-intersection, seam gap
 * or flipped face anywhere inside these limits: curl +-1, nod +-.12 rad, dorsal ripple .03 at .8 waves, pectorals .02.
 * The tail curls and uncurls slowly while hovering and closes fully (c = 1) to grip while perched; nods come in short
 * bursts. `reefGrip` (0 hover .. 1 perched) follows the perch schedule, so all motion is a pure function of t. */
const SEAHORSE={curlFreq:.55,curlHover:.6,nodAngle:.1,nodFreq:1.6,nodEvery:9.3,finAmp:.03,finWaves:.8,finFreq:9,pecAmp:.016,pecFreq:7};
/** Each 75 s: hover, then settle the tail on the coral (50-56 s), sway there, and lift off (66-72 s).
 * `early` (s) starts the landing that much sooner and ends the lift-off that much later (the approach glides over
 * the perch before it settles, and leaves upward before it drifts away). */
const SEAHORSE_CYCLE=75;
const seahorsePerch=(t:number,early=0)=>{
  const k=((t%SEAHORSE_CYCLE)+SEAHORSE_CYCLE)%SEAHORSE_CYCLE,e=(x:number)=>{const u=clamp01(x);return u*u*u*(u*(u*6-15)+10);};
  return k<40?0:k<61?e((k-50+early)/6):e((72+early-k)/6);
};
/** The animation clock runs `key.length * .37` s ahead of the route clock (see `animate`). */
const SEAHORSE_CLOCK='goldgamer'.length*.37;
function seahorseModel(model:CreatureModel):Built{
  const root=new THREE.Group(),geometry=firstPart(model),mesh=modelMesh(geometry);root.add(mesh);
  const extras=(model.extras??{}) as {nod?:{pivot?:number[]}};
  const [px,py,pz]=extras.nod?.pivot??[-.0823,.3292,-.0007],pivot=new THREE.Vector3(px,py,pz);
  // reefNodGain (1 at rest) scales the idle nod; reefNod (0 at rest) adds the signature hover nod (rad, within +-.12).
  const S=SEAHORSE,uniforms={reefTime:uniform(0),reefGrip:uniform(0),reefNodGain:uniform(1),reefNod:uniform(0)},{reefTime,reefGrip,reefNodGain,reefNod}=uniforms,p=positionGeometry as any;
  // 1) tail curl
  const c=tslMix(sin(reefTime.mul(S.curlFreq)).mul(S.curlHover),float(1),reefGrip);
  let v:any=p.add(attribute('_curlin','vec3').mul(tslMax(c,0))).add(attribute('_curlout','vec3').mul(tslMax(c.negate(),0)));
  // 2) head nod, in bursts (cubed envelope)
  const burst=float(.5).add(float(.5).mul(sin(reefTime.mul(2*Math.PI/S.nodEvery).add(.7))));
  const nod=sin(reefTime.mul(S.nodFreq)).mul(S.nodAngle).mul(burst.mul(burst).mul(burst)).mul(reefNodGain).add(reefNod).mul(attribute('_head','float'));
  const piv=vec3(pivot.x,pivot.y,pivot.z);
  v=rotZ(v.sub(piv),nod).add(piv);
  // 3) dorsal ripple travelling down the fin base, sideways; 0 at the root
  const fin=attribute('_fin','float'),finU=attribute('_finu','float');
  v=v.add(vec3(0,0,fin.mul(S.finAmp).mul(sin(reefTime.mul(S.finFreq).sub(finU.mul(2*Math.PI*S.finWaves))))));
  // 4) pectorals: out from rest and back, never into the body
  const pw=attribute('_pec','float'),aw=abs(pw),ph=reefTime.mul(S.pecFreq);
  v=v.add(vec3(aw.mul(S.pecAmp).mul(-.5).mul(cos(ph)),0,sign(pw).mul(aw).mul(S.pecAmp).mul(float(.5).add(float(.5).mul(sin(ph))))));
  // CPU twin (picking, envelopes): identical maths.
  const ci=geometry.getAttribute('_curlin'),co=geometry.getAttribute('_curlout');
  const headOf=weightOf(geometry,'_head'),finOf=weightOf(geometry,'_fin'),finUOf=weightOf(geometry,'_finu'),pecOf=weightOf(geometry,'_pec');
  const sample:ModelSample=(q,t,i)=>{
    const out=q.clone();if(i===undefined)return out;
    const g=uniforms.reefGrip.value,cc=(1-g)*Math.sin(t*S.curlFreq)*S.curlHover+g,a=Math.max(cc,0),b=Math.max(-cc,0);
    out.x+=ci.getX(i)*a+co.getX(i)*b;out.y+=ci.getY(i)*a+co.getY(i)*b;out.z+=ci.getZ(i)*a+co.getZ(i)*b;
    const e=.5+.5*Math.sin(t*2*Math.PI/S.nodEvery+.7);
    out.sub(pivot).applyAxisAngle(AXIS_Z,(Math.sin(t*S.nodFreq)*S.nodAngle*e*e*e*uniforms.reefNodGain.value+uniforms.reefNod.value)*headOf(i)).add(pivot);
    out.z+=finOf(i)*S.finAmp*Math.sin(t*S.finFreq-finUOf(i)*2*Math.PI*S.finWaves);
    const w=pecOf(i),wa=Math.abs(w),ph2=t*S.pecFreq;
    out.x+=-.5*wa*S.pecAmp*Math.cos(ph2);out.z+=Math.sign(w)*wa*S.pecAmp*(.5+.5*Math.sin(ph2));
    return out;
  };
  // Largest offsets: curl .037 (x, y), dorsal .03 (z), pectorals .016, head nod about .03 at the snout tip.
  const move=deform(mesh,'seahorse',v as ShaderVec3,uniforms,[.07,.07,.05],sample);
  // Tail contact point while gripping (curl fully in), in model units.
  root.userData.seahorseTip=lowestPoint(geometry,'_curlin',1);
  return {root,anim:t=>{reefGrip.value=seahorsePerch(t-SEAHORSE_CLOCK,1);move(t);}};
}

/** Fish with baked weights: `_tail` (0 at the head, 1 at the caudal fin) drives the body wave, so
 * rigid parts (a cowfish carapace, a sunfish body) stay rigid; `_fin` (0 at the root, 1 at the tip)
 * drives fin motion. Fin kinds: `pectoral` (paddles outward from rest and back, never into the
 * body), `fan` (lionfish pectoral fans: outward stroke and lift), `tall` (sunfish dorsal and anal
 * fins scull to opposite sides, tips lagging). Turn bend and gait effort use the shared uniforms. */
function weightedFish(model:CreatureModel):Built{
  const root=new THREE.Group(),geometry=firstPart(model),mesh=modelMesh(geometry);root.add(mesh);
  const spec=model.spec,[frequency,amplitude]=spec.swim??[3,.08,0],fins=spec.fins??{kind:'pectoral',frequency:frequency*1.4,amplitude:.5};
  geometry.computeBoundingBox();
  const {min,max}=geometry.boundingBox!,length=max.x-min.x;
  const hasFin=!!geometry.getAttribute('_fin'),hasTail=!!geometry.getAttribute('_tail');
  // Pufferfish: `_puffoff` is the full-inflation offset (puffed = position + _puffoff * reefPuff).
  const puffAttr=geometry.getAttribute('_puffoff') as THREE.BufferAttribute|undefined;
  let puffReach=0;const puffUniform=uniform(0);
  if(puffAttr)for(let i=0;i<puffAttr.count;i++)puffReach=Math.max(puffReach,Math.hypot(puffAttr.getX(i),puffAttr.getY(i),puffAttr.getZ(i)));
  const uniforms={reefTime:uniform(0),reefFrequency:uniform(frequency),reefAmplitude:uniform(amplitude*length),
    reefHead:uniform(max.x),reefLength:uniform(length),reefTurn:uniform(0),reefFin:uniform(fins.amplitude),reefWave:uniform(3),
    ...(puffAttr?{reefPuff:puffUniform}:{})};
  const {reefTime,reefFrequency,reefAmplitude,reefHead,reefLength,reefTurn,reefFin,reefWave}=uniforms,p=positionGeometry as any;
  const along=clamp(reefHead.sub(p.x).div(reefLength),0,1);
  const tail=hasTail?attribute('_tail','float'):tslMax(0,along.sub(.45).div(.55));
  const bend=tail.mul(tail);
  const effort=float(.72).add(float(.28).mul(smoothstep(-.5,.8,sin(reefTime.mul(.63)))));
  const wave=reefAmplitude.mul(bend).mul(effort).mul(sin(reefTime.mul(reefFrequency).sub(along.mul(reefWave)))).add(reefTurn.mul(reefLength).mul(bend));
  const w=hasFin?abs(attribute('_fin','float')):float(0),side=sign(p.z),finPhase=reefTime.mul(fins.frequency);
  let finMove:ShaderVec3;
  if(fins.kind==='tall'){
    finMove=vec3(0,0,sign(p.y).mul(w).mul(reefFin).mul(sin(finPhase.sub(w.mul(.6)))));
  }else if(fins.kind==='fan'){
    const out=float(.5).add(float(.5).mul(sin(finPhase)));
    finMove=vec3(0,w.mul(reefFin).mul(.6).mul(sin(finPhase.sub(.6))),side.mul(w).mul(reefFin).mul(out));
  }else{
    const out=float(.5).add(float(.5).mul(sin(finPhase)));
    finMove=vec3(w.mul(reefFin).mul(-.5).mul(cos(finPhase)),0,side.mul(w).mul(reefFin).mul(out));
  }
  let vertex=p.add(vec3(0,0,wave)).add(finMove);
  if(puffAttr)vertex=vertex.add(attribute('_puffoff','vec3').mul(puffUniform));
  const tailOf=weightOf(geometry,'_tail'),finOf=weightOf(geometry,'_fin');
  const sample:ModelSample=(q,t,i)=>{
    const al=clamp01((max.x-q.x)/length),tl=hasTail?tailOf(i):Math.max(0,(al-.45)/.55),b=tl*tl;
    const out=q.clone();
    out.z+=uniforms.reefAmplitude.value*b*(.72+.28*smooth(-.5,.8,Math.sin(t*.63)))*Math.sin(t*frequency-uniforms.reefWave.value*al)+uniforms.reefTurn.value*length*b;
    const puff=puffAttr?puffUniform.value:0;
    if(puffAttr&&puff&&i!==undefined)out.set(out.x+puff*puffAttr.getX(i),out.y+puff*puffAttr.getY(i),out.z+puff*puffAttr.getZ(i));
    const ww=Math.abs(finOf(i));if(!ww)return out;
    const A=uniforms.reefFin.value,ph=t*fins.frequency,sd=Math.sign(q.z);
    if(fins.kind==='tall')out.z+=Math.sign(q.y)*ww*A*Math.sin(ph-ww*.6);
    else if(fins.kind==='fan'){out.y+=ww*A*.6*Math.sin(ph-.6);out.z+=sd*ww*A*(.5+.5*Math.sin(ph));}
    else{out.x+=-.5*ww*A*Math.cos(ph);out.z+=sd*ww*A*(.5+.5*Math.sin(ph));}
    return out;
  };
  const pad=fins.amplitude+.02+puffReach;
  return {root,anim:deform(mesh,'body-wave',vertex,uniforms,[pad,pad,amplitude*length+.05+pad],sample)};
}

/** Builds the GLB animal for `key`, or null (procedural fallback). */
function modelCreature(model:CreatureModel|undefined):Built|null{
  if(!model)return null;
  const {spec}=model;let built:Built;
  switch(spec.rig){
    case 'fish':{const [f,a,s]=spec.swim??[3,.08,.3];built=swimmer(firstPart(model),f,a,s);break;}
    case 'finfish':built=weightedFish(model);break;
    case 'turtle':built=turtleModel(model);break;
    case 'manta':built=mantaModel(model);break;
    case 'manatee':built=manateeModel(model);break;
    case 'squid':built=squidModel(model);break;
    case 'jelly':built=jellyModel(model);break;
    case 'octopus':built=octopusModel(model);break;
    case 'submarine':built=submarineModel(model);break;
    case 'crab':built=crabModel(model);break;
    case 'seahorse':built=seahorseModel(model);break;
  }
  built.root.userData.skin??=spec.skin??'matte';
  built.root.userData.model=spec.file;
  built.root.userData.fitScale=spec.scale??1;
  return built;
}

function gradientTexture(stops:[number,string][],w=4,h=512){
  const c=document.createElement('canvas');c.width=w;c.height=h;const ctx=c.getContext('2d')!;
  const g=ctx.createLinearGradient(0,0,0,h);stops.forEach(([p,hex])=>g.addColorStop(p,hex));ctx.fillStyle=g;ctx.fillRect(0,0,w,h);
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t;
}
function glowTexture(inner:string,outer:string){
  const c=document.createElement('canvas');c.width=c.height=128;const ctx=c.getContext('2d')!;
  const g=ctx.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,inner);g.addColorStop(1,outer);ctx.fillStyle=g;ctx.fillRect(0,0,128,128);
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t;
}
function shaftTexture(){
  const c=document.createElement('canvas');c.width=64;c.height=256;const ctx=c.getContext('2d')!;
  const gx=ctx.createLinearGradient(0,0,64,0);gx.addColorStop(0,'rgba(255,255,255,0)');gx.addColorStop(.5,'rgba(255,255,255,1)');gx.addColorStop(1,'rgba(255,255,255,0)');
  ctx.fillStyle=gx;ctx.fillRect(0,0,64,256);
  ctx.globalCompositeOperation='destination-in';
  const gy=ctx.createLinearGradient(0,0,0,256);gy.addColorStop(0,'rgba(0,0,0,1)');gy.addColorStop(.55,'rgba(0,0,0,.45)');gy.addColorStop(1,'rgba(0,0,0,0)');
  ctx.fillStyle=gy;ctx.fillRect(0,0,64,256);
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t;
}

function rockWarp(sd:number){return (v:THREE.Vector3)=>{const k=.82+.36*hash(Math.round(v.x*9)*1.3+Math.round(v.y*9)*2.1+Math.round(v.z*9)*3.7+sd);v.multiplyScalar(k);};}

/** `models`: preloaded GLB animals by project key (src/reef-models.ts); any key without one stays procedural. */
/** Smooth helpers for the motion layer: C2 step, layered-sine noise in about [-1,1], rare episodes in [0,1]. */
const lifeSmoother=(a:number,b:number,v:number)=>{const t=clamp01((v-a)/(b-a));return t*t*t*(t*(t*6-15)+10);};
const lifeWave=(t:number,s:number)=>.55*Math.sin(t+s)+.3*Math.sin(t*1.618+s*2.3+1.1)+.15*Math.sin(t*2.718+s*3.7+2.3);
const lifeEpisode=(t:number,period:number,seed:number,sharp=4)=>Math.pow(.5+.5*Math.sin(2*Math.PI*t/period+seed),sharp);
/** Per-species secondary motion for the default motion layer (see `Life`). */
const LIFE:Record<string,Life>={
  // Sharks: long, powerful sweeps; the hammerhead swings its head noticeably more.
  futwar:{wave:4.2,yaw:.018,turn:.06},
  game:{wave:4.8,yaw:.05,turn:.18},
  // Fast pelagics: thunniform tuna keep the body stiff and drive from the tail.
  ds310project2:{wave:3.8,yaw:.026,turn:.16},
  shotmake:{wave:3.4,yaw:.012,turn:.16},
  allstar:{wave:4.6,yaw:.04,turn:.2},
  singapore:{wave:4.2,yaw:.035,turn:.2},
  // Reef dwellers: recoil wobble while swimming; look around and pick at the reef while hovering.
  moneyball:{wave:4.2,yaw:.045,look:.32,nibble:.3,turn:.32},
  archetypes:{wave:3,yaw:.06,roll:.05,rollRate:4.3,look:.25,nibble:.22,turn:.32},
  nbawins:{wave:3.8,yaw:.045,look:.3,nibble:.28,turn:.32},
  macropad:{wave:4.6,yaw:.07,look:.35,turn:.36},
  skillissue:{wave:4,yaw:.02,look:.22,sway:.1,turn:.3},
  lineup:{scull:.055,turn:.18},
  engineering:{wave:5,yaw:.03,flash:true},
  // Strokers: heave and nod with each power stroke.
  spotify:{stroke:1.65,skew:TURTLE_SKEW,heave:.016,nod:.02,hold:true,turn:.22},
  rag:{stroke:1.55,skew:MANATEE_SKEW,nod:.03,strokeLag:.6,roll:.035,rollRate:.31,turn:.1},
  gas:{stroke:1.4,skew:MANTA_SKEW,heave:.022,nod:.025,strokeLag:-.25,turn:.12},
  letterboxd:{look:.2,turn:.3},
  purchase:{turn:.2},
  submarine:{turn:.12},
  // Pufferfish: slow, fin-driven hovering by the reef; looks around and picks at the sand.
  aisafety:{wave:3.4,yaw:.04,look:.3,nibble:.22,turn:.32},
};

/** One frame of a signature move at full strength. Angles in radians (added to the visual group), offsets in body
 * radii (the visual group's frame), scale and gain fields are fractions added to 1; the rest drive motion uniforms. */
type SigPose={yaw:number;pitch:number;roll:number;x:number;y:number;z:number;sx:number;sy:number;fin:number;amp:number;turn:number;
  hold:number;curl:number;raise:number;nod:number;grip:number;finGain:number;headLift:number;headYaw:number;spin:number;blink:number;tighten:number;flash:number};
const sigPose=():SigPose=>({yaw:0,pitch:0,roll:0,x:0,y:0,z:0,sx:0,sy:0,fin:0,amp:0,turn:0,hold:0,curl:0,raise:0,nod:0,grip:0,finGain:0,headLift:0,headYaw:0,spin:0,blink:0,tighten:0,flash:0});
const TAU=Math.PI*2;
/** Building blocks; every one is 0 at s = 0, so a move always starts from the swimming pose. */
const sigWave=(s:number,period:number)=>Math.sin(TAU*s/period);
/** A smooth (sin²) bump of width `w` once every `period` seconds, starting `at` seconds in. */
const sigBump=(s:number,period:number,w:number,at=0)=>{const u=(((s-at)%period)+period)%period/w;return s<at||u>=1?0:Math.sin(Math.PI*u)**2;};
/** Ease into a held pose over `time` seconds. */
const sigRise=(s:number,time:number)=>lifeSmoother(0,time,s);
/** Signature hover move per animal: `side` is +1 when the viewer is on the animal's +Z side, `toward` the yaw that
 * would face the viewer. `peak` (s) is the moment of the move used for the selection reaction. */
const SIGNATURES:Record<string,{peak:number;move:(s:number,o:SigPose,side:number,toward:number)=>void}>={
  // Whale shark: a slow, lazy roll onto its side toward you and back.
  futwar:{peak:4,move:(s,o,side)=>{o.roll=side*.2*(1-Math.cos(TAU*s/8))/2;o.pitch=.025*sigWave(s,8);}},
  // Hammerhead: the head sweeps side to side while the tail holds its line.
  game:{peak:.475,move:(s,o)=>{o.yaw=.16*sigWave(s,1.9);o.turn=-.42*o.yaw;}},
  // Turtle: lifts its head and turns it toward you; the flippers ease back into a glide.
  spotify:{peak:.9,move:(s,o,_side,toward)=>{const r=sigRise(s,.9);o.headLift=.3*r+.05*sigWave(s,3.1);
    o.headYaw=THREE.MathUtils.clamp(toward,-.5,.5)*r;o.pitch=.035*r;o.hold=.55*r;}},
  // Manatee: a slow, heavy bow and a lazy half-roll.
  rag:{peak:.9,move:(s,o)=>{o.pitch=-.07*sigWave(s,3.6);o.roll=.06*sigWave(s,5.3);}},
  // Manta: banks slowly toward you to show its wing, wingbeat softening into a glide.
  gas:{peak:1.4,move:(s,o,side)=>{const r=sigRise(s,1.4);o.roll=side*(.3*r+.05*sigWave(s,5));o.amp=-.45*r;o.pitch=.03*sigWave(s,5);}},
  // Jellyfish: a quick double pulse, rising a little on each.
  kaggle:{peak:.21,move:(s,o)=>{const e=sigBump(s,2.4,.42)+sigBump(s,2.4,.42,.5);o.sx=-.07*e;o.sy=.06*e;o.y=.05*e;}},
  // Sailfish: quick bill slashes in short bursts.
  ds310project2:{peak:.875,move:(s,o)=>{const b=sigBump(s,2.8,1.4),w=sigWave(s,.7);o.yaw=.11*w*b;o.roll=.05*w*b;}},
  // Sunfish: big, slow flaps of the tall fins, rolling against them.
  lineup:{peak:.55,move:(s,o)=>{o.fin=.9*sigRise(s,.6);o.roll=.1*sigWave(s,2.2);}},
  // Tuna: a short power flex of the tail, flank flashing toward you.
  shotmake:{peak:.55,move:(s,o,side)=>{const b=sigBump(s,2.2,1.1);o.amp=.5*b;o.roll=side*.12*b;o.fin=.5*b;}},
  // Squid: the fin ripple quickens and the body jets back a short way, then drifts forward again.
  purchase:{peak:.3,move:(s,o)=>{const u=s%2.6,j=u<.3?lifeSmoother(0,.3,u):1-lifeSmoother(.3,2.5,u);o.finGain=1.3*sigRise(s,.5);o.x=.22*j;o.sx=-.05*sigBump(s,2.6,.5);}},
  // Mahi-mahi: rolls its bright flank toward you in a quick flash.
  allstar:{peak:.6,move:(s,o,side)=>{const b=sigBump(s,2.6,1.2);o.roll=side*.3*b;o.yaw=.06*sigWave(s,.5)*b;}},
  // Octopus: the arms curl up and in and the mantle swells; the body lifts a little.
  letterboxd:{peak:.8,move:(s,o)=>{const r=sigRise(s,.8);o.curl=r*(.8+.2*sigWave(s,2.6));o.y=.06*r;}},
  // Lionfish: fans flare wide and the head tips down, in display.
  skillissue:{peak:1.2,move:(s,o)=>{const r=sigRise(s,1.2);o.fin=1.2*sigRise(s,.8);o.pitch=-.12*r+.02*sigWave(s,3);o.yaw=.05*sigWave(s,4);}},
  // Butterflyfish: tilts its flat, patterned side toward you, fins fluttering.
  moneyball:{peak:1,move:(s,o,side)=>{o.roll=side*.28*sigRise(s,1)*(.85+.15*sigWave(s,3.2));o.fin=.8*sigRise(s,.5);}},
  // Cowfish: little bouncing hops, fins buzzing.
  archetypes:{peak:.45,move:(s,o)=>{o.y=.08*Math.sin(Math.PI*s/.9)**2;o.pitch=.06*sigWave(s,.9);o.fin=1*sigRise(s,.4);}},
  // Napoleon wrasse: a slow, considering nod while it leans its flank toward you.
  singapore:{peak:.6,move:(s,o,side)=>{o.pitch=.06*sigWave(s,2.4);o.roll=side*.08*sigRise(s,1.5);}},
  // Triggerfish: head-down dips, as if picking at the reef.
  nbawins:{peak:.5,move:(s,o)=>{const b=sigBump(s,2.4,1);o.pitch=-.18*b;o.roll=.08*b;o.y=-.04*b;}},
  // Clownfish: quick wiggles in short bursts.
  macropad:{peak:.4,move:(s,o)=>{const b=sigBump(s,1.6,.8);o.yaw=.14*sigWave(s,.32)*b;o.roll=.07*Math.cos(TAU*s/.32)*b;}},
  // Pufferfish: keeps its puff (see animate) and turns slowly on the spot.
  aisafety:{peak:1,move:(s,o)=>{o.yaw=.1*sigWave(s,4);o.y=.04*sigWave(s,2);}},
  // Sardines: the school tightens and flashes together.
  engineering:{peak:.8,move:(s,o)=>{o.tighten=.35*sigRise(s,.8);o.flash=.5*sigBump(s,3,.8);}},
  // King crab: raises both claws and waves them a little.
  kotc:{peak:.6,move:(s,o)=>{o.raise=sigRise(s,.6)*(.75+.12*sigWave(s,1.6));}},
  // Golden seahorse: the tail curls in and it nods.
  goldgamer:{peak:.8,move:(s,o)=>{o.grip=.75*sigRise(s,.8);o.nod=.09*sigWave(s,1.1)*sigBump(s,3.3,2.2);}},
  // Submarine: the propeller spins up and the lamps blink twice.
  submarine:{peak:.11,move:(s,o)=>{o.spin=1;o.blink=sigBump(s,1.8,.22)+sigBump(s,1.8,.22,.32);o.pitch=.02*sigWave(s,3);}},
};

export function buildAquarium(models:CreatureModels=new Map()){
  const scene=new THREE.Scene();
  scene.background=gradientTexture([[0,'#40b9cf'],[.27,'#248eaa'],[.55,'#165e84'],[.83,'#164d70'],[1,'#164d70']]);
  scene.fog=new THREE.Fog('#164d70',89,172);
  scene.add(new THREE.HemisphereLight('#c9f0ff','#3c78a2',1.25));
  const sun=new THREE.DirectionalLight('#fff3dd',1.55);sun.position.set(-8,22,10);scene.add(sun);
  const fill=new THREE.DirectionalLight('#a7daff',.55);fill.position.set(12,4,-10);scene.add(fill);

  const occluders:THREE.Object3D[]=[];
  const hits:HitTarget[]=[];
  const creatures:Creature[]=[];
  const swayers:{g:THREE.Object3D;ph:number;amp:number}[]=[];

  let seabed: THREE.Mesh;
  // ---- sea floor: a polar grid of faceted triangles, fine near the island and coarse far away
  {
    const radii:number[]=[0];let rr=2.4;while(rr<370){radii.push(rr);rr*=1.15;}
    const SEG=64;const verts:THREE.Vector3[][]=[];
    radii.forEach((r,i)=>{
      const row:THREE.Vector3[]=[];
      for(let j=0;j<SEG;j++){
        const th=(j+(i%2)*.5)/SEG*Math.PI*2+(hash(i*7+j*3)-.5)*.05,rad=r*(1+(hash(i*3.1+j*5.7)-.5)*.06);
        const x=Math.cos(th)*rad,z=Math.sin(th)*rad,k=smooth(10,50,r);
        row.push(new THREE.Vector3(x,i===0?0:(hash(x*.173+z*.911)-.5)*1.0*(.12+k)+Math.sin(x*.05)*Math.cos(z*.04)*2.6*k-.05,z));
      }
      verts.push(row);
    });
    const pts:THREE.Vector3[]=[];
    for(let i=0;i<verts.length-1;i++)for(let j=0;j<SEG;j++){
      const a0=verts[i][j],b0=verts[i][(j+1)%SEG],c0=verts[i+1][j],d0=verts[i+1][(j+1)%SEG];
      if(i===0)pts.push(a0,c0,d0);else pts.push(a0,c0,b0,b0,c0,d0);
    }
    const sand=col('#ecdfae'),sandDark=col('#d3c797'),water=col('#317d97'),deep=col('#164d70');
    const floorGeometry=new THREE.BufferGeometry().setFromPoints(pts);
    refineSandGeometry(floorGeometry);
    const mesh=new THREE.Mesh(finish(floorGeometry,(x,_y,z,f)=>{
      const d=Math.hypot(x,z),edge=smooth(19,46,d+(hash(f*.37)-.5)*2);
      const near=mix(mix(sand,sandDark,hash(f*1.3)*.5),water,edge);
      return shade(mix(near,deep,smooth(29,95,d)),f,.055,5);
    }),bodyMat);
    seabed=mesh; mesh.name='seabed';
    scene.add(mesh);occluders.push(mesh);
  }

  // ---- the island: sand, stacked rocks, a cave, weed, coral
  const island=new THREE.Group();island.name='island';island.scale.set(3.6, 4.2, 3.2);island.rotation.y=.46;scene.add(island);
  {
    // An irregular bank grades down into the actual seabed rather than ending at a tall rim.
    const sandRows:THREE.Vector3[][]=[],sandVertices:THREE.Vector3[]=[];
    const bankRadii=[0,3.0,4.8,6.25,7.7],bankHeights=[.80,.78,.68,.18,0],bankSegments=32;
    const bankRay=new THREE.Raycaster();island.updateMatrixWorld(true);
    bankRadii.forEach((radius,ring)=>{
      const row:THREE.Vector3[]=[];
      for(let j=0;j<bankSegments;j++){
        const angle=j/bankSegments*Math.PI*2;
        const irregular=1+.035*Math.sin(angle*3+.6)+.024*Math.cos(angle*5);
        const x=Math.cos(angle)*radius*irregular,z=Math.sin(angle)*radius*irregular;
        const worldPoint=island.localToWorld(new THREE.Vector3(x,0,z));
        bankRay.set(new THREE.Vector3(worldPoint.x,30,worldPoint.z),new THREE.Vector3(0,-1,0));
        const bed=bankRay.intersectObject(seabed,false)[0];
        const ground=bed?island.worldToLocal(bed.point.clone()).y:0;
        const height=Math.max(bankHeights[ring],ground+.008);
        row.push(new THREE.Vector3(x,height-.35,z));
      }
      sandRows.push(row);
    });
    for(let ring=0;ring<sandRows.length-1;ring++)for(let j=0;j<bankSegments;j++){
      const next=(j+1)%bankSegments,a=sandRows[ring][j],b=sandRows[ring][next],
        c=sandRows[ring+1][j],d=sandRows[ring+1][next];
      if(ring===0)sandVertices.push(a,d,c);else sandVertices.push(a,b,c,b,d,c);
    }
    const sandPad=new THREE.BufferGeometry().setFromPoints(sandVertices);
    refineSandGeometry(sandPad,true);
    const pad=new THREE.Mesh(finish(sandPad,(_x,y,_z,f)=>shade(
      mix(col('#d7cb9a'),col('#f1e6b6'),smooth(-.30,.42,y)),f,.035,6)),bodyMat);pad.name='sand-bank';
    pad.position.y=.35;island.add(pad);occluders.push(pad);

    const rocks:Geo[]=[];
    const R=(x:number,y:number,z:number,sx:number,sy:number,sz:number,ry:number,sd:number,top='#c09570',side='#88674f')=>
      rocks.push(blob({s:[sx,sy,sz],p:[x,y,z],r:[0,ry,0],top,belly:side,bellyAt:-.2,detail:2,warp:rockWarp(sd),jit:.16,seed:sd}));
    // Fuse offset crags into one solid, then carve the passage out of the same field.
    const resolution = 60;
    const rearEdge=-6.4, frontEdge=4.8;
    const depth=frontEdge-rearEdge;
    const surface = new MarchingCubes(resolution,bodyMat,false,false,90000);
    surface.isolation = 0;
    const crags = [
      [-.25,1.0,0,6.15,1.85,3.45],
      [-3.7,1.8,-.38,2.35,2.15,2.55],
      [3.85,1.7,-.42,2.15,2.08,2.5],
      [3.08,3.5,-.65,1.74,2.8,2.02],
      [-.7,3.3,-1.65,3.6,3.7,1.85],
      [-2.47,3.15,-.05,2.26,3.45,2.15],
      [-2.45,5.15,-.32,1.63,1.62,1.67],
      [1.65,3.3,-.24,2.12,3.62,2.26],
      [1.95,5.95,-.64,1.51,2.45,1.74],
      [2.24,7.85,-.72,.95,1.20,.92],
      [-.13,.98,1.36,2.52,1.16,1.81],
      [-1.45,1.18,2.25,1.9,1.46,1.64],
      [-.87,.85,2.87,1.36,.94,1.28],
      [-.53,1.58,1.76,1.88,1.65,2.15],
      [-.88,2.48,1.18,1.05,1.46,1.55],
      // Offset shelves and a small buttress break up the outer faces.
      [-3.65,3.05,1.45,1.55,.56,1.47],
      [3.66,2.3,1.15,1.49,.66,1.58],
      [2.96,5.12,-.26,1.07,.60,1.30],
      [-3.14,5.12,-1.72,.87,1.39,.92],
      // Offset slabs and a leaning spur add a second silhouette at the rear.
      [-2.64,2.30,-2.72,1.85,.92,1.24],
      [-2.86,3.69,-2.93,.82,1.82,.92],
      [2.25,2.18,-2.88,1.57,1.02,1.13],
      [2.79,4.20,-2.40,1.06,1.58,1.10],
      [3.31,4.86,-2.51,1.14,.57,1.10],
      // Stagger the shoulders and break the taller crown into two offset crests.
      [-4.37,2.56,.19,1.33,.72,1.83],
      [-3.32,4.39,.80,.93,1.57,1.05],
      [3.64,3.80,.46,1.19,.68,1.23],
      [2.80,7.58,-1.61,.76,1.48,.79],
      [1.61,7.61,-.32,.72,.86,.65],
      // A low, offset ridge closes the rear of the cleft.
      [-.55,2.07,-2.87,2.24,1.95,1.16],
      [.37,3.63,-2.78,1.20,1.74,.91],
      [.91,4.57,-2.50,.87,1.13,.75],
      // Overlapping shoulders step down from the back face to the sand.
      [-2.53,1.06,-3.22,2.15,1.24,1.57],
      [-1.55,2.36,-3.67,1.36,1.28,1.12],
      [.46,1.35,-4.14,1.94,1.29,1.39],
      [.95,2.85,-3.31,1.29,1.40,1.13],
      [2.72,.88,-3.60,1.45,.96,1.12],
      [2.22,3.62,-2.89,.85,1.38,1.05],
    ];
    for(let k=0;k<resolution;k++)for(let j=0;j<resolution;j++)for(let i=0;i<resolution;i++){
      const x=14.8*i/resolution-7.4;
      const y=11.2*j/resolution-1.0;
      const z=rearEdge+depth*k/resolution;
      let stone=-Infinity;
      for(const [cx,cy,cz,rx,ry,rz] of crags){
        const lean=(y-cy)*(.08+.14*Math.sin(cx*2+cz));
        const u=(x-cx-lean)/rx, v=(y-cy)/ry, w=(z-cz)/rz;
        const radius=Math.sqrt(u*u+v*v+w*w);
        // Tilted structural planes vary by mass; the small facets describe the larger slabs.
        const block=Math.max(Math.abs(u+.12*v),Math.abs(v),Math.abs(w-.09*v));
        const slab=.32+.10*Math.sin(cx*1.3+cz)**2;
        const crag=1-(radius*(1-slab)+block*slab);
        const blend=Math.max(0,.20-Math.abs(stone-crag));
        stone=Math.max(stone,crag)+blend*blend/0.8;
      }
      const bedding=y+.18*x-.11*z+.09*Math.sin(z*2+x);
      const fracture=bedding+.20*Math.sin(x*1.6+z*1.3)*Math.cos(y*.83);
      const ledges=(.018+.010*Math.sin(x*1.7-z*1.8)**2)*Math.sin(6*fracture)
        +.006*Math.sin(12*fracture+.65);
      const seams=ledges+.026*Math.sin(4*x-3*z+2*y)
        +.011*Math.cos(11*x+7*z-5*y)+.005*Math.sin(18*x-13*z+9*y);
      const tunnel=Math.hypot((x+.35-.12*z-.055*y)/(.72+.075*Math.abs(z)),(y-3.12-.08*z)/2.43);
      // Rounded, overlapping ribs rise into the left wall and fall toward the front.
      const lowerRib=1-Math.hypot((x+.72)/1.8,(y-1.42)/1.65,(z-1.8)/2.32);
      const upperRib=1-Math.hypot((x+1.06-.18*(y-2.4))/1.12,(y-2.27)/1.74,(z-.75)/1.94);
      const shoulder=Math.max(lowerRib,upperRib)+seams*.85;
      // Shallow recesses in the outer faces leave irregular overhangs.
      const frontNotch=Math.hypot((x-2.54)/.78,(y-3.10)/.44,(z-2.51)/.84)-1;
      const cleft=Math.max(tunnel-1,(-z-1.65)*.76);
      const core=Math.min(stone+seams,cleft,frontNotch);
      const crownFracture=Math.hypot((x-2.50-.1*(y-7))/.16,(y-7.75)/1.4,(z+.48)/.6)-1;
      const rock=Math.min(Math.max(core,shoulder),crownFracture);
      surface.field[i+resolution*(j+resolution*k)]=Math.min(rock,(y+.12)*.8);
    }
    surface.update();
    const positions = surface.geometry.getAttribute('position');
    const vertices = new Float32Array(surface.count*3);
    for(let i=0;i<surface.count;i++){
      vertices[i*3]=positions.getX(i)*7.4;
      vertices[i*3+1]=positions.getY(i)*5.6+4.6;
      vertices[i*3+2]=rearEdge+(positions.getZ(i)+1)*depth*.5;
    }
    surface.geometry.dispose();
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position',new THREE.BufferAttribute(vertices,3));
    rocks.push(finish(geometry,reefStoneColor));
    R(2.8,.65,.4,1.0,.6,.9,.9,8);
    R(.3,.5,2.8,.7,.45,.7,.4,9);
    R(3.4,.45,-1.2,.7,.45,.6,.9,10);
    R(-3.1,.5,-.6,.8,.5,.8,.2,11);
    R(-1.2,.45,-2.6,.9,.55,.8,.6,12);
    R(1.2,.5,-2.7,1.0,.55,.9,.1,13);
    // small stones on the sand
    [[2.6,2.2],[-3.0,2.2],[.8,3.7],[-1.8,3.1],[3.7,1.1],[-3.9,.6]].forEach(([x,z],i)=>R(x,.45,z,.28+.1*hash(i),.18,.26,i,20+i,'#7b94c4','#5c78ab'));
    const rockMesh=piece(rocks);rockMesh.name='mountain';island.add(rockMesh);occluders.push(rockMesh);
    accelerateTerrain(rockMesh);
    // Plant the entire outcrop, from the outer walls to the summit.
    island.updateMatrixWorld(true);
    const growthParts:Geo[]=[];
    const ray=new THREE.Raycaster();
    const localNormal=new THREE.Vector3();
    const up=new THREE.Vector3(0,1,0);
    const palette=['#b86d72','#c18a66','#8e789e','#689d99','#b5a16a'];
    const leaves=['#527d61','#738b59','#899b67'];
    function tube(from:V3,to:V3,base:number,tip:number,color:string){
      const start=new THREE.Vector3(...from), end=new THREE.Vector3(...to);
      const axis=end.clone().sub(start);
      const geometry=new THREE.CylinderGeometry(tip,base,axis.length(),7,1);
      geometry.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(up,axis.normalize()));
      const center=start.lerp(end,.5);
      return finish(geometry.translate(center.x,center.y,center.z),finPaint(color));
    }
    // Sample the same field used to build the rock mesh.
    function stoneAt(point:THREE.Vector3){
      const x=(point.x+7.4)*resolution/14.8;
      const y=(point.y+1)*resolution/11.2;
      const z=(point.z-rearEdge)*resolution/depth;
      const i=Math.floor(x), j=Math.floor(y), k=Math.floor(z);
      if(Math.min(i,j,k)<0 || Math.max(i,j,k)>=resolution-1)return -1;
      let density=0;
      for(let dz=0;dz<2;dz++)for(let dy=0;dy<2;dy++)for(let dx=0;dx<2;dx++){
        const weight=(dx?x-i:1-x+i)*(dy?y-j:1-y+j)*(dz?z-k:1-z+k);
        density+=weight*surface.field[i+dx+resolution*(j+dy+resolution*(k+dz))];
      }
      return density;
    }
    function colony(seed:number,point:THREE.Vector3,normal:THREE.Vector3,ledge=false){
      const parts:Geo[]=[];
      const color=palette[Math.floor(hash(seed*7.1)*palette.length)];
      const leaf=leaves[seed%leaves.length];
      const size=ledge ? .57 : .43+hash(seed*3.33)*.39;
      switch(seed%5){
        case 0:
          for(let branch=-1;branch<=1;branch++){
            const base:V3=[branch*.16,0,0], elbow:V3=[branch*.23,.35,.04], tip:V3=[branch*.40,.61+hash(seed+branch)*.29,.02];
            parts.push(tube(base,elbow,.10,.086,color),tube(elbow,tip,.086,.057,color));
            parts.push(tube(elbow,[elbow[0]-.16,.58,.18],.059,.038,color));
            parts.push(blob({s:[.061,.065,.061],p:tip,top:color,detail:1}));
          }
          break;
        case 1:
          for(let i=0;i<5;i++){
            const angle=i*2.4, x=Math.cos(angle)*.25,z=Math.sin(angle)*.25;
            const height=.29+hash(seed*5+i)*.48, radius=.10+hash(seed+i*7)*.065;
            parts.push(finish(new THREE.CylinderGeometry(radius,radius*.69,height,9,1,true).translate(x,height*.5,z),
              (_x,y,_z,f)=>shade(col(color),f,.14).multiplyScalar(.78+.28*y/height)));
            parts.push(finish(new THREE.TorusGeometry(radius*.90,.023,5,9).rotateX(Math.PI/2).translate(x,height,z),finPaint('#c7ac80')));
            parts.push(finish(new THREE.CircleGeometry(radius*.77,9).rotateX(-Math.PI/2).translate(x,height*.57,z),finPaint('#593960')));
          }
          break;
        case 2:
          for(let i=0;i<3;i++){
            const radius=.30+i*.068, y=.12+i*.17, x=(i-1)*.14;
            const outline:V3[]=Array.from({length:13},(_,j)=>{
              const angle=j*Math.PI*2/13, r=radius*(.84+.22*hash(seed+i*13+j));
              return [x+r*Math.cos(angle),y+.042*Math.sin(angle*3),r*Math.sin(angle)];
            });
            parts.push(sculptFin(outline,[0,1,0],.047,(_x,py,_z,f)=>shade(col(f%4===3?'#8c666b':color),f,.20).multiplyScalar(.85+py*.32)));
          }
          break;
        case 3:
          for(let stem=-1;stem<=1;stem++){
            const lean=stem*.22;
            parts.push(tube([stem*.13,0,0],[lean,.89,0],.046,.019,leaf));
            for(let i=0;i<5;i++){
              const side=i%2?1:-1, y=.22+i*.14, x=lean*y/.89;
              parts.push(sculptFin([[x,y,0],[x+side*.16,y+.024,.07],[x+side*.28,y+.17,.11],
                [x+side*.13,y+.16,.06],[x,y+.055,0]],[0,0,1],.035,finPaint(i%2?'#91a578':leaf)));
            }
          }
          break;
        default:
          for(let i=0;i<9;i++){
            const angle=i*2.4, radius=.10+.06*hash(seed*3+i);
            const x=Math.cos(angle)*radius*2.0,z=Math.sin(angle)*radius*2.0;
            parts.push(blob({s:[radius,.14+hash(seed+i)*.15,radius],p:[x,.12,z],top:color,belly:'#796c80',detail:1}));
          }
      }
      const rotation=new THREE.Quaternion().setFromUnitVectors(up,normal.clone().lerp(up,.68).normalize());
      rotation.multiply(new THREE.Quaternion().setFromAxisAngle(up,hash(seed*8.3)*Math.PI*2));
      const transform=new THREE.Matrix4().compose(point,rotation,new THREE.Vector3(size,size*.58,size));
      if(ledge){
        const vertex=new THREE.Vector3();
        let embedded=false, clear=true;
        for(const part of parts){
          const positions=part.getAttribute('position');
          for(let i=0;i<positions.count;i++){
            vertex.fromBufferAttribute(positions,i);
            const root=vertex.y<.19;
            const density=stoneAt(vertex.applyMatrix4(transform));
            if(root && density>.003)embedded=true;
            if(!root && density>.015)clear=false;
          }
        }
        if(!embedded || !clear){
          for(const part of parts)part.dispose();
          return false;
        }
      }
      for(const part of parts){
        if(seed%5===3){
          const positions=part.getAttribute('position'),weights=new Float32Array(positions.count);
          for(let i=0;i<positions.count;i++)weights[i]=Math.max(0,(positions.getY(i)-.12)/.85)**1.6;
          part.userData.reefFlexWeights=weights;
        }
        growthParts.push(part.applyMatrix4(transform));
      }
      return true;
    }
    function plant(origin:THREE.Vector3,target:THREE.Vector3,seed:number){
      const direction=island.localToWorld(target).sub(island.localToWorld(origin)).normalize();
      ray.set(origin,direction);
      const hit=ray.intersectObject(rockMesh)[0];
      if(!hit?.face)return;
      const point=island.worldToLocal(hit.point);
      if(point.y<.45)return;
      localNormal.copy(hit.face.normal);
      const localOrigin=island.worldToLocal(origin);
      if(localNormal.dot(localOrigin.sub(point))<0)localNormal.negate();
      // Keep taller colonies on shelves and use low plate or mound growth on steep faces.
      const shelf=localNormal.y>.44;
      if(!shelf && seed%5!==2 && seed%5!==4)return;
      colony(seed,point.addScaledVector(localNormal,-.105),localNormal);
    }
    for(let level=0;level<11;level++){
      const y=.7+level*.70;
      for(let i=0;i<24;i++){
        const seed=level*24+i, angle=(i+(level%2)*.5)*Math.PI/12;
        if(hash(seed*13.7)<.14)continue;
        plant(new THREE.Vector3(Math.cos(angle)*8,y+hash(seed*6.1)*.48,Math.sin(angle)*6),
          new THREE.Vector3(0,y,0),seed);
      }
    }
    for(let i=0;i<36;i++){
      const angle=i*2.39996,radius=5.4*Math.sqrt((i+.5)/36);
      const x=Math.cos(angle)*radius,z=Math.sin(angle)*radius*.66;
      plant(new THREE.Vector3(x,11,z),new THREE.Vector3(x,0,z),270+i);
    }
    // Stagger colonies on the terraces where the rear rock steps down to the sand.
    for(let row=0;row<5;row++){
      for(let column=0;column<8;column++){
        const seed=810+row*8+column;
        const x=-3.9+column*1.06+(hash(seed*9.8)-.5)*.57;
        const z=-2.25-row*.66+(hash(seed*5.3)-.5)*.43;
        plant(new THREE.Vector3(x,11,z),new THREE.Vector3(x,0,z),seed);
      }
    }
    // Probe each new shelf for a spot with an embedded root and exposed growth.
    for(const [x,y,z,seed] of [[-3.8,3.05,2.28,503],[-4.42,3.05,1.9,510],
      [3.9,2.3,2.12,518],[4.52,2.3,1.55,525],[3.32,5.12,.65,533],
      [3.63,5.12,.24,540],[-3.48,5.12,-2.1,548],
      [-3.45,3.05,2.45,553],[-4.65,3.05,1.44,557],[4.45,2.3,1.85,563],
      [3.55,2.3,2.31,569],[3.62,5.12,.46,574],[-3.47,5.12,-2.42,578]]){
      for(const [dx,dz] of [[0,0],[.23,0],[-.23,0],[0,.23],[0,-.23]]){
        ray.set(island.localToWorld(new THREE.Vector3(x+dx,y+1.1,z+dz)),new THREE.Vector3(0,-1,0));
        const hit=ray.intersectObject(rockMesh)[0];
        if(!hit?.face || Math.abs(hit.face.normal.y)<.45)continue;
        const point=island.worldToLocal(hit.point);
        if(point.y<y || point.y>y+1)continue;
        point.y-=.052;
        if(colony(seed,point,up,true))break;
      }
    }
    // A few low patches in the sand around the foot of the reef.
    for(const [x,z,seed] of [[-2.4,3.5,403],[-1.25,4.1,407],[1.7,3.65,413],
      [2.45,3.1,419],[4.1,1.1,423],[-4.25,-.3,427],[2.6,-3.1,433],[-1.7,-3.9,439],
      [-2.75,3.37,443],[-.6,4.15,447],[.87,4.18,449],[1.38,3.92,453],
      [3.02,3.03,457],[4.28,1.65,463],[-4.35,.65,468],[-3.61,-2.3,472],
      [-.95,-4.13,478],[2.95,-2.95,484],
      [-2.65,2.95,773],[-1.55,3.55,775],[-.3,3.72,779],[.62,3.58,783],
      [2.68,2.68,786],[3.54,2.08,788]]){
      ray.set(island.localToWorld(new THREE.Vector3(x,10,z)),new THREE.Vector3(0,-1,0));
      const sandHit=ray.intersectObject(pad)[0];
      if(!sandHit || ray.intersectObject(rockMesh).some(hit=>hit.distance<sandHit.distance))continue;
      const point=island.worldToLocal(sandHit.point);
      point.y-=.045;
      colony(seed,point,up);
    }
    // Small colonies trace the sides of the wreck, leaving gaps between them.
    for(const [x,z,seed] of [[-3,28,603],[.5,31,605],[3.7,31.6,608],
      [7.2,30.9,612],[10.5,28.7,618],[13.3,25.8,620],[7.1,23.4,624]]){
      ray.set(new THREE.Vector3(x,12,z),new THREE.Vector3(0,-1,0));
      const sandHit=ray.intersectObjects([seabed,pad])[0];
      if(!sandHit)continue;
      const point=island.worldToLocal(sandHit.point);
      point.y-=.035;
      colony(seed,point,up);
    }
    // Loose patches on the middle and outer sand, away from the wreck.
    for(const [x,z,seed] of [[-24,14,703],[-25,10,705],[-20,23,708],[-17,25,714],
      [-11,33,718],[-8,34,721],[15,34,723],[18,32,729],[24,25,733],[27,22,737],
      [30,12,738],[30,8,744],[27,-13,748],[24,-17,752],[10,-27,753],
      [6,-29,757],[-16,-24,763],[-19,-22,769],
      [-16,16,773],[-13,19,775],[-9,22,778],[16,17,783],[19,15,787],
      [21,8,789],[19,-10,793],[-15,-15,798],
      [-26,-15,900],[-23,-19,903],[-21,-16,907],[-19,-24,910],
      [-16,-26,913],[-14,-22,917],[-12,-27,922],[-9,-24,925],
      [-7,-27,928],[-5,-22,934],[-3,-26,938],[-1,-29,942],
      [2,-24,945],[4,-26,948],[8,-23,954],[10,-20,958],
      [14,-21,963],[15,-17,967],[18,-21,969],[22,-18,973],
      [-29,2,978],[-26,7,982],[-22,12,985],[25,5,988],
      [27,-2,993],[24,-6,997],[20,29,1003],[24,28,1007]]){
      ray.set(new THREE.Vector3(x,12,z),new THREE.Vector3(0,-1,0));
      const sandHit=ray.intersectObjects([seabed,pad])[0];
      if(!sandHit || ray.intersectObject(rockMesh).some(hit=>hit.distance<sandHit.distance))continue;
      const point=island.worldToLocal(sandHit.point);
      point.y-=.04;
      colony(seed,point,up);
      growthParts.push(blob({s:[.18,.085,.14],p:[point.x+.24,point.y+.025,point.z],
        top:'#a59377',detail:1,seed}));
    }
    if(growthParts.length){
      for(const part of growthParts)part.setAttribute('reefFlex',new THREE.BufferAttribute(
        part.userData.reefFlexWeights??new Float32Array(part.getAttribute('position').count),1));
      const growth=piece(growthParts);growth.name='established-coral';island.add(growth);
    }

    const rubble:Geo[]=[];
    for(let i=0;i<29;i++){
      const angle=i*2.39996, radius=4.05+1.47*hash(i*3.74);
      const x=Math.cos(angle)*radius,z=Math.sin(angle)*radius*.76;
      const size=.09+.25*hash(i*8.2);
      rubble.push(blob({s:[size*1.45,size*.65,size],p:[x,.67,z],top:i%3===0?'#b49b79':'#8f806b',
        detail:1,jit:.20,warp:rockWarp(i+70)}));
    }
    const footScree=piece(rubble);footScree.name='foot-scree';island.add(footScree);
  }

  // A sunken pirate ship rests off the left shoulder of the reef.
  const wreck=new THREE.Group();wreck.name='shipwreck';
  wreck.position.set(5,1.0,28);
  wreck.scale.setScalar(2.45);
  wreck.rotation.set(.18,.28,-.06);
  const wreckParts:Geo[]=[];
  const frames=[
    [-4.25,.10,.80],[-3.40,1.12,.22],[-2.25,1.48,0],[-.85,1.58,-.08],[.60,1.42,-.02],[1.78,1.11,.16],[2.95,.60,.44],[3.62,.12,.82],
  ];
  function plankPoint(station:number, band:number, side:number){
    const [x,width,keel]=frames[station];
    const t=band/5;
    return new THREE.Vector3(x,keel+1.38*t,side*width*(.17+.83*Math.sin(t*Math.PI*.52)));
  }
  const boards:THREE.Vector3[]=[];
  for(const side of [-1,1])for(let i=0;i<frames.length-1;i++)for(let j=0;j<5;j++){
    if((side===1&&i>=4&&j>=3)||(i===6&&j===4))continue;
    const a=plankPoint(i,j+.035,side), b=plankPoint(i+1,j+.035,side);
    const c=plankPoint(i,j+.96,side), d=plankPoint(i+1,j+.96,side);
    boards.push(a,b,c,b,d,c);
  }
  const timber=col('#6d7160'), darkTimber=col('#363c35'), algae=col('#4d6b52');
  wreckParts.push(finish(new THREE.BufferGeometry().setFromPoints(boards),
    (x,y,z,f)=>{
      const wood=mix(darkTimber,timber,smooth(0,1.8,y));
      const growth=smooth(.12,.75,Math.sin(x*4+z*9)*Math.cos(y*8+x));
      return shade(mix(wood,algae,growth*.76),Math.floor(f/2),.36,72);
    }));
  function beam(from:THREE.Vector3,to:THREE.Vector3,width:number,color:string){
    const direction=to.clone().sub(from);
    const wood=new THREE.BoxGeometry(width,direction.length(),width);
    wood.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),direction.normalize()));
    const center=from.clone().lerp(to,.5);
    wood.translate(center.x,center.y,center.z);
    wreckParts.push(finish(wood,finPaint(color)));
  }
  for(const side of [-1,1]){
    for(let i=1;i<frames.length-1;i++)for(let j=0;j<5;j++){
      beam(plankPoint(i,j,side).multiply(new THREE.Vector3(1,1,.93)),
        plankPoint(i,j+1,side).multiply(new THREE.Vector3(1,1,.93)),.14,'#593c2c');
    }
    for(let i=0;i<(side===1?4:6);i++)beam(plankPoint(i,5,side),plankPoint(i+1,5,side),.18,'#8c6548');
  }
  for(let i=0;i<6;i++){
    const x=-3.20+i*.46, width=.69+i*.06;
    beam(new THREE.Vector3(x,.87,-width),new THREE.Vector3(x,.87,width),.19,'#856044');
  }
  // The raised stern, bowsprit, and two square-rigged masts define the silhouette.
  for(let i=0;i<5;i++){
    const z=(i-2)*.36;
    beam(new THREE.Vector3(-3.35,1.53,z),new THREE.Vector3(-1.9,1.53,z),.34,'#896044');
  }
  for(const side of [-1,1]){
    const z=side*.91;
    beam(new THREE.Vector3(-3.4,1.45,z),new THREE.Vector3(-3.4,2.22,z),.16,'#604431');
    beam(new THREE.Vector3(-2.1,1.35,z),new THREE.Vector3(-2.1,2.12,z),.16,'#604431');
    beam(new THREE.Vector3(-3.4,2.22,z),new THREE.Vector3(-2.1,2.12,z),.18,'#997151');
  }
  beam(new THREE.Vector3(2.6,1.56,0),new THREE.Vector3(4.8,2.65,0),.23,'#896044');
  for(const [x,height,span] of [[-.85,7.3,2.0],[1.65,5.5,1.45]]){
    beam(new THREE.Vector3(x,.68,0),new THREE.Vector3(x-.5,height,0),.26,'#775439');
    const top=height-.64, bottom=top-span*1.25;
    beam(new THREE.Vector3(x-.44,top,-span),new THREE.Vector3(x-.44,top,span),.14,'#896044');
    // Curved scraps hang from each yard with open gaps and frayed hems.
    for(let i=0;i<9;i++){
      const left=span*(-.94+i*.21), right=left+span*.205;
      const hem=bottom+hash(i*7.5+x)*.72;
      const tear=(i===3||i===7)? .46 : .10;
      wreckParts.push(sculptFin([
        [x-.43,top,left],[x-.43,top,right],
        [x+.16,hem+tear,right],[x+.24,hem+.14,left+span*.14],
        [x+.29,hem-.19,left+span*.085],[x+.13,hem+.25,left],
      ],[1,0,0],.066,(_x,y,z,f)=>shade(col(Math.sin(z*18+y*5)>.29?'#596c65':'#78857a'),f,.22)));
    }
    for(const side of [-1,1]){
      beam(new THREE.Vector3(x-.47,top+.18,0),new THREE.Vector3(x-.85,1.51,side*1.35),.047,'#62513b');
    }
  }
  wreckParts.push(sculptFin([[-1.34,7.23,0],[-2.58,7.14,0],[-2.25,6.91,0],
    [-2.55,6.65,0],[-1.34,6.72,0]],[0,0,1],.035,finPaint('#313336')));
  for(let i=0;i<13;i++){
    const x=-3.6+i*.55, side=i%2===0?1:-1;
    const z=side*(.65+.8*Math.sin(Math.PI*(i+1)/14));
    const y=1.36+.36*hash(i*5);
    wreckParts.push(blob({s:[.12,.095,.10],p:[x,y,z],top:i%3===0?'#8b876b':'#526a50',detail:1,seed:i}));
  }
  const wreckMesh=piece(wreckParts);wreckMesh.name='wreck-hull';
  // Seat the central keel in the actual terrain under the tilted hull.
  const seabedRay=new THREE.Raycaster();
  const down=new THREE.Vector3(0,-1,0);
  const keelOffsets:number[]=[];
  for(const [x,,keel] of frames.slice(2,6)){
    const contact=wreck.localToWorld(new THREE.Vector3(x,keel,0));
    seabedRay.set(new THREE.Vector3(contact.x,20,contact.z),down);
    const sand=seabedRay.intersectObject(seabed)[0];
    if(sand)keelOffsets.push(sand.point.y-contact.y);
  }
  if(keelOffsets.length)wreck.position.y+=Math.min(...keelOffsets)-.85;
  wreck.add(wreckMesh);scene.add(wreck);occluders.push(wreckMesh);

  const chestParts:Geo[]=[];
  const chestWood=['#72503a','#906346','#80583d'];
  for(let i=0;i<5;i++){
    chestParts.push(finish(new THREE.BoxGeometry(.43,.85,1.42)
      .translate((i-2)*.437,.38,0),finPaint(chestWood[i%3])));
  }
  for(let i=0;i<9;i++){
    const angle=(i-4)*Math.PI/10;
    const y=.79+Math.cos(angle)*.48, z=Math.sin(angle)*.70;
    chestParts.push(finish(new THREE.BoxGeometry(2.23,.15,.25)
      .rotateX(-angle).translate(0,y,z),finPaint(chestWood[i%3])));
    for(const x of [-.76,.76]){
      chestParts.push(finish(new THREE.BoxGeometry(.14,.047,.25)
        .rotateX(-angle).translate(x,y+.075*Math.cos(angle),z+.065*Math.sin(angle)),finPaint('#ad8a45')));
    }
  }
  chestParts.push(finish(new THREE.BoxGeometry(.31,.30,.10).translate(0,.77,.72),finPaint('#b79855')));
  chestParts.push(finish(new THREE.BoxGeometry(.059,.092,.019).translate(0,.76,.779),finPaint('#362e25')));
  const chest=piece(chestParts);chest.name='treasure-chest';
  seabedRay.set(new THREE.Vector3(14,20,31),down);
  const chestBed=seabedRay.intersectObject(seabed)[0];
  chest.position.set(14,(chestBed?.point.y??0)-.12,31);
  chest.rotation.y=.53;
  scene.add(chest);
  occluders.push(chest);

  // ---- light shafts; conforming contact shadows are supplied by the environment pass
  const shafts=new THREE.Group();shafts.name='light-shafts';scene.add(shafts);
  const shaftMap=shaftTexture();
  for(let i=0;i<6;i++){
    const mat=new THREE.MeshBasicMaterial({map:shaftMap,color:'#a8e8ea',transparent:true,
      opacity:.065+.045*hash(i),depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide});
    const beam=new THREE.Mesh(new THREE.PlaneGeometry(15+hash(i*3.3)*15,100),mat);
    beam.position.set(-48+i*16,50,-16+hash(i*8.7)*14);
    beam.rotation.set(0,.55,.19+.09*hash(i*2),'YXZ');
    shafts.add(beam);
  }

  // Small suspended particles carry the current through the scene.
  const particlePositions:number[]=[];
  for(let i=0;i<185;i++){
    particlePositions.push((hash(i*2.1)-.5)*128,2+hash(i*4.3)*53,(hash(i*6.7)-.5)*128);
  }
  // WebGPU draws point primitives at 1px, so the motes are instanced sprites that keep the
  // old size-attenuated point look (size .34, same glow texture, colour and opacity).
  const moteMaterial=new THREE.PointsNodeMaterial({
    map:glowTexture('rgba(255,255,255,1)','rgba(255,255,255,0)'),
    color:'#b8e4e8',size:.34,sizeAttenuation:true,transparent:true,opacity:.52,depthWrite:false,
  });
  moteMaterial.positionNode=instancedBufferAttribute(new THREE.InstancedBufferAttribute(new Float32Array(particlePositions),3));
  const motes=new THREE.Sprite(moteMaterial);
  motes.count=particlePositions.length/3;motes.frustumCulled=false;motes.name='motes';
  scene.add(motes);

  // Low reef shelves overlap at two distances and dissolve into the water.
  const distantReefs:Geo[]=[];
  for(let layer=0;layer<2;layer++){
    const count=layer===0?15:20;
    for(let i=0;i<count;i++){
      const angle=(i+layer*.5)/count*Math.PI*2;
      const distance=67+layer*33+hash(i*5.1+layer)*10;
      const height=4+hash(i*5.3+layer)*9;
      const width=8+hash(i*7.7)*9;
      distantReefs.push(blob({s:[width,height,width*.57],p:[Math.cos(angle)*distance,height*.32-2,Math.sin(angle)*distance],
        r:[0,-angle+Math.PI*.5,0],top:layer===0?'#296679':'#29617a',belly:'#224e62',bellyAt:-.15,
        detail:1,jit:.07,seed:i,warp:rockWarp(i+layer*30)}));
    }
  }
  const distantTerrain=piece(distantReefs);distantTerrain.name='distant-reefs';scene.add(distantTerrain);

  const environment=polishReefEnvironment(scene,{
    seabed,island,sand:island.getObjectByName('sand-bank') as THREE.Mesh,
    mountain:island.getObjectByName('mountain') as THREE.Mesh,
    growth:island.getObjectByName('established-coral') as THREE.Mesh,
    rubble:island.getObjectByName('foot-scree') as THREE.Mesh,
    wreck,wreckMesh,chest,distantReefs:distantTerrain,shafts,
  });
  let quality:'low'|'medium'|'high'='high';

  // ---- creatures
  const label=(id: keyof typeof names) => names[id];
  /** The approved GLB animal for `key` when it loaded, else the procedural builder. */
  const creature=(key:string,make:()=>Built)=>modelCreature(models.get(key))??make();
  /** Scale a creature so its longest horizontal extent is `size`. */
  const fit=(b:Built,size:number)=>{
    // Precise rest vertices retain established proportions; padded GPU bounds are
    // reserved for culling, route envelopes, and pointer targets.
    b.root.updateMatrixWorld(true);const box=new THREE.Box3().setFromObject(b.root,true);const s=box.getSize(new THREE.Vector3());
    const k=size/Math.max(s.x,s.z);b.root.scale.setScalar(k);const c=box.getCenter(new THREE.Vector3());b.root.position.set(-c.x*k,-c.y*k,-c.z*k);
    return Math.max(s.x,s.y,s.z)*k;
  };
  /** Gaits registered by the default movers, looked up by mover in `add`. */
  const gaits=new Map<(holder:THREE.Group,t:number)=>void,Gait>();
  const add=(key:string,b:Built,size:number,label:string,move:(holder:THREE.Group,t:number)=>void,minHit=1.4)=>{
    const holder=new THREE.Group(),visual=new THREE.Group();holder.add(visual);visual.add(b.root);
    const species=speciesByProject[key]??'Sardine';
    holder.name=`creature:${key}`;visual.name=`visual:${key}`;b.root.name=`anatomy:${key}`;
    holder.userData={creature:true,creatureKey:key,species};visual.userData={creature:true,creatureKey:key};
    const materials=prepareCreature(b.root,key);
    const extraScale = key === "futwar" ? 1 : 1.2;
    const currentSize = size * 1.15 * extraScale;
    const displaySize = key === 'futwar' || key === 'rag'
      ? currentSize
      : Math.max(1.54, currentSize * 1.89);
    fit(b, (key === 'submarine' ? displaySize : displaySize * 1.10) * ((b.root.userData.fitScale as number|undefined) ?? 1));
    // Include complete articulated strokes as well as shader displacement. A rest
    // box alone misses turtle flippers, manta tips, and the opposed sunfish fins.
    const bb=new THREE.Box3(),poseBox=new THREE.Box3();
    for(let frame=0;frame<=40;frame++){
      b.anim(frame*.30);b.root.updateMatrixWorld(true);
      bb.union(poseBox.setFromObject(b.root));
    }
    bb.expandByScalar(.045);
    b.anim(0);b.root.updateMatrixWorld(true);
    const bs=bb.getSize(new THREE.Vector3()),bc=bb.getCenter(new THREE.Vector3());
    const proxy=new THREE.Mesh(new THREE.BoxGeometry(Math.max(minHit,bs.x*1.05),Math.max(minHit*.8,bs.y*1.15),Math.max(minHit,bs.z*1.05)),new THREE.MeshBasicMaterial({visible:false}));
    proxy.position.copy(bc);
    proxy.name=`target:${key}`;
    visual.add(proxy);scene.add(holder);
    const c:Creature={key,species,holder,visual,anim:b.anim,move:(t)=>move(holder,t),hover:0,
      materials,restBounds:bb.clone(),radius:Math.hypot(bs.x,bs.y,bs.z)/2};
    holder.userData.routeRadius=c.radius;
    const gait=gaits.get(move);
    if(gait){
      // Couple stroke amplitude and turn bend to motion through the existing TSL uniforms.
      gait.length=bs.x;
      b.root.traverse(node=>{
        const motion=node.userData.motion as {kind:string;uniforms:MotionUniforms}|undefined;
        if(!motion)return;
        const amp=motion.uniforms.reefAmplitude;if(amp)gait.amps.push({u:amp,base:amp.value});
        if(motion.kind==='body-wave'&&motion.uniforms.reefTurn)gait.turns.push(motion.uniforms.reefTurn);
      });
      c.gait=gait;
    }
    if(ANIM){
      const life=LIFE[key.startsWith('engineering')?'engineering':key];
      if(life){
        c.life=life;c.look=0;c.lift=0;c.flash=0;c.fins=[];c.holds=[];
        b.root.traverse(node=>{
          const motion=node.userData.motion as {uniforms:MotionUniforms}|undefined;
          if(!motion)return;
          const u=motion.uniforms;
          if(u.reefWave&&life.wave)u.reefWave.value=life.wave;
          if(u.reefFin)c.fins!.push({u:u.reefFin,base:u.reefFin.value});
          if(u.reefHold)c.holds!.push(u.reefHold);
          if(u.reefFrequency)c.stroke=u.reefFrequency.value;
        });
        // Fin sculling phase for tall-finned fish (the sunfish rolls against its own fins).
        const spec=models.get(key)?.spec;if(life.scull&&spec?.fins)c.stroke=spec.fins.frequency;
        if(life.stroke)c.stroke=life.stroke;
      }
    }
    b.root.traverse(node=>{
      const puff=(node.userData.motion as {uniforms:MotionUniforms}|undefined)?.uniforms.reefPuff;
      if(puff){(c.puffs??=[]).push(puff);c.puffLevel=0;}
    });
    if(BEHAVE){
      c.u={};c.sig=0;c.sigClock=0;c.react=-1;c.side=1;c.viewYaw=0;c.spin=0;
      b.root.traverse(node=>{const u=(node.userData.motion as {uniforms:MotionUniforms}|undefined)?.uniforms;if(u)for(const k in u)c.u![k]??=u[k];});
    }
    creatures.push(c);
    hits.push({object:proxy,label,visual});
    (proxy.userData as {key:string}).key=key;
    return c;
  };
  /** Smooth currents and a broad wreck detour keep the full body outside the sails.
   * Heading, pitch and banking follow the actual curved path, including detours. */
  const orbit=(R0:number,y0:number,w:number,th0:number,o:{wobble?:number;bob?:number;cx?:number;cz?:number;clearWreck?:boolean}={})=>swim((t,point)=>{
    const phase=w*t*.68,th=th0+phase+.035*Math.sin(phase*.73);
    const radius=R0*1.87*(1+(o.wobble??.05)*Math.sin(th*1.7+th0));
    // Ease outward on the wreck side of the reef and return to the usual route.
    const angle=Math.atan2(Math.sin(th),Math.cos(th));
    const distance=Math.abs(Math.atan2(Math.sin(angle-1.34),Math.cos(angle-1.34)));
    const detour=o.clearWreck!==false?1-smooth(.59,1.11,distance):0;
    const rr=radius+Math.max(0,49-radius)*detour;
    const x=(o.cx??0)+Math.cos(th)*rr,z=(o.cz??0)+Math.sin(th)*rr;
    point.set(x,y0*2.25+(o.bob??.35)*Math.sin(t*.23+th0*2),z);
  });
  // Use the path tangent for heading, including climbs and dives.
  const swim = (path: (t: number, point: THREE.Vector3) => void) => {
    const ahead = new THREE.Vector3(),behind=new THREE.Vector3(),velocity=new THREE.Vector3(),acceleration=new THREE.Vector3();
    return (holder: THREE.Group, t: number) => {
      path(t, holder.position);
      path(t+.06,ahead);path(t-.06,behind);
      velocity.subVectors(ahead,behind).multiplyScalar(1/.12);
      acceleration.copy(ahead).add(behind).addScaledVector(holder.position,-2).multiplyScalar(1/.0036);
      const horizontal=Math.hypot(velocity.x,velocity.z);
      const turn=(velocity.x*acceleration.z-velocity.z*acceleration.x)/Math.max(.04,horizontal*horizontal);
      const bank=THREE.MathUtils.clamp(turn*1.15,-.17,.17);
      holder.rotation.set(bank,Math.atan2(-velocity.z,velocity.x),
        Math.atan2(velocity.y,horizontal),'YXZ');
    };
  };
  const patrol = (x: number, y: number, z: number, width: number, depth: number,
    rise: number, speed: number, phase = 0) => swim((t, point) => {
    const a = t * speed + phase;
    point.set(x + width * Math.sin(a), y + rise * Math.sin(a * 2), z + depth * Math.cos(a));
  });

  const jellyDrift = (holder: THREE.Group, t: number) => {
    const pulse = (t + 'kaggle'.length * .37) * 2.2;
    holder.position.set(-15 + 1.45 * Math.sin(t * .13),
      21 + 2.5 * Math.sin(t * .38) - .23 * Math.cos(pulse),
      24 + .8 * Math.sin(t * .17));
    holder.rotation.z = .085 * Math.sin(t * .54);
  };
  // The butterflyfish passes the mouth of the cleft and circles the outside.
  const butterflySwim = patrol(26,9,19,4,3,1.4,.19,.8);
  const squidJets = swim((t, point) => {
    const phase=t*2;
    // The second harmonic concentrates acceleration into the mantle squeeze.
    const a=t*.19-.055*Math.cos(phase)-.011*Math.sin(2*phase);
    point.set(30 * Math.sin(a), 24 + 2.4 * Math.sin(a * 2), 26 * Math.cos(a));
  });
  /** Sand height under (x, z): the seabed and sand pads only (props, stone and coral are not ground), sampled on
   * a half-unit grid and read bilinearly. The samples reset whenever a ground surface changes (the reef rock
   * reshapes the seabed after this scene is built), so the walker always follows the sand on screen. */
  const groundRay=new THREE.Raycaster() as THREE.Raycaster&{firstHitOnly?:boolean};groundRay.firstHitOnly=true;
  const groundCache=new Map<number,number>(),groundDown=new THREE.Vector3(0,-1,0),groundProbe=new THREE.Vector3();
  let groundKey='',groundMeshes:THREE.Mesh[]=[];
  const shown=(object:THREE.Object3D)=>{for(let o:THREE.Object3D|null=object;o;o=o.parent)if(!o.visible)return false;return true;};
  const refreshGround=()=>{
    const list=['seabed','reef-sand-pad','sand-bank'].map(name=>scene.getObjectByName(name) as THREE.Mesh|undefined)
      .filter((mesh):mesh is THREE.Mesh=>!!mesh?.isMesh&&shown(mesh));
    const key=list.map(mesh=>`${mesh.uuid}:${mesh.geometry.uuid}:${(mesh.geometry.getAttribute("position") as THREE.BufferAttribute).version}`).join('|');
    if(key!==groundKey){groundKey=key;groundMeshes=list;groundCache.clear();scene.updateMatrixWorld(true);}
  };
  const GROUND_CELL=.5;
  const groundSample=(i:number,j:number)=>{
    const id=(i+4096)*8192+(j+4096);let height=groundCache.get(id);
    if(height===undefined){
      groundProbe.set(i*GROUND_CELL,80,j*GROUND_CELL);groundRay.set(groundProbe,groundDown);
      height=groundRay.intersectObjects(groundMeshes,false)[0]?.point.y??0;groundCache.set(id,height);
    }
    return height;
  };
  const groundAt=(x:number,z:number)=>{
    const fx=x/GROUND_CELL,fz=z/GROUND_CELL,i=Math.floor(fx),j=Math.floor(fz),u=fx-i,v=fz-j;
    return (groundSample(i,j)*(1-u)+groundSample(i+1,j)*u)*(1-v)+(groundSample(i,j+1)*(1-u)+groundSample(i+1,j+1)*u)*v;
  };
  /** The king crab, the reef's seabed walker: a slow loop on the open sand north-east of the reef, in view of the
   * home camera and at least 3 units (more than half its leg span) from the wreck, rocks, coral, seagrass and every
   * piece of scene dressing (loop chosen by searching the dressing layout). Closed form in t: distance walked s(t)
   * eases into every start and stop and pauses for a few seconds after each stretch; the gait clock is
   * s / stride, so planted feet never skate, and every pause lands where both tripods have all feet down.
   * Height, pitch and roll follow the sand under the legs. */
  const CRAB_LOOP={cx:28.63,cz:-30.29,ax:6.75,az:6.97,phi:2.35,lobe:.11},CRAB_SPEED=.5,CRAB_RAMP=1.2,CRAB_PAUSE=3.5,CRAB_STRETCH=16;
  const crabWalker=(b:Built)=>{
    const N=1440,points:THREE.Vector3[]=[],arc=[0];
    for(let i=0;i<=N;i++){
      const th=i/N*Math.PI*2;
      const lx=CRAB_LOOP.ax*Math.cos(th)+CRAB_LOOP.lobe*Math.sin(2*th),lz=CRAB_LOOP.az*Math.sin(th),c=Math.cos(CRAB_LOOP.phi),sn=Math.sin(CRAB_LOOP.phi);
      points.push(new THREE.Vector3(CRAB_LOOP.cx+lx*c-lz*sn,0,CRAB_LOOP.cz+lx*sn+lz*c));
      if(i)arc.push(arc[i-1]+points[i].distanceTo(points[i-1]));
    }
    const loop=arc[N];
    const pointAt=(s:number,out:THREE.Vector3)=>{
      s=((s%loop)+loop)%loop;let lo=0,hi=N;
      while(hi-lo>1){const mid=(lo+hi)>>1;if(arc[mid]<=s)lo=mid;else hi=mid;}
      return out.lerpVectors(points[lo],points[hi],(s-arc[lo])/Math.max(1e-6,arc[hi]-arc[lo]));
    };
    const walks:THREE.UniformNode<number>[]=[];
    b.root.traverse(node=>{const u=(node.userData.motion as {uniforms:MotionUniforms}|undefined)?.uniforms.reefWalk;if(u)walks.push(u);});
    // Set on the first call, once `add` has scaled the animal: stride and foot level in world units.
    let stride=0,stretch=0,walking=0,period=0,footY=0;
    const ease=(x:number)=>CRAB_SPEED*CRAB_RAMP*(x*x*x-x*x*x*x/2);
    const distance=(t:number)=>{
      const k=Math.floor(t/period),tau=t-k*period;
      const s=tau<CRAB_RAMP?ease(tau/CRAB_RAMP):tau<walking-CRAB_RAMP?CRAB_SPEED*(tau-CRAB_RAMP/2)
        :tau<walking?stretch-ease((walking-tau)/CRAB_RAMP):stretch;
      return k*stretch+s;
    };
    const here=new THREE.Vector3(),ahead=new THREE.Vector3(),behind=new THREE.Vector3(),rest=new THREE.Vector3();
    return (holder:THREE.Group,t:number)=>{
      if(!period){
        holder.position.set(0,0,0);holder.rotation.set(0,0,0);holder.updateMatrixWorld(true);
        footY=new THREE.Box3().setFromObject(b.root,true).min.y;
        stride=((b.root.userData.crabStride as number|undefined)??.22)*b.root.scale.x;
        // Each stretch is a whole number of half strides, so every stop falls in a both-tripods-down window.
        stretch=Math.max(1,Math.round(CRAB_SPEED*CRAB_STRETCH/(stride/2)))*stride/2;
        walking=stretch/CRAB_SPEED+CRAB_RAMP;period=walking+CRAB_PAUSE;
      }
      refreshGround();
      const s=distance(Math.max(0,t));
      pointAt(s,here);pointAt(s+.6,ahead);pointAt(s-.6,behind);
      const hx=ahead.x-behind.x,hz=ahead.z-behind.z,h=Math.hypot(hx,hz)||1,fx=hx/h,fz=hz/h,rx=-fz,rz=fx;
      const F=1.5,W=1.9;
      const hF=groundAt(here.x+fx*F,here.z+fz*F),hB=groundAt(here.x-fx*F,here.z-fz*F);
      const hR=groundAt(here.x+rx*W,here.z+rz*W),hL=groundAt(here.x-rx*W,here.z-rz*W);
      holder.position.set(here.x,(hF+hB+hR+hL)/4-footY+.02,here.z);
      holder.rotation.set(-Math.atan2(hR-hL,2*W),Math.atan2(-fz,fx),Math.atan2(hF-hB,2*F),'YXZ');
      for(const u of walks)u.value=s/stride+.05;
      // Each foot meets the sand under it: one small hip-hinge correction per leg from its posed tip height.
      const feet=b.root.userData.crabFeet as {mesh:THREE.Mesh;sample:ModelSample;feet:Map<number,THREE.UniformNode<number>>;tips:{k:number;index:number;lever:number}[]}|undefined;
      if(feet){
        holder.updateMatrixWorld(true);
        const position=feet.mesh.geometry.getAttribute('position'),scale=b.root.scale.x,clock=t+'kotc'.length*.37;
        for(const u of feet.feet.values())u.value=0;
        for(const tip of feet.tips){
          const q=feet.sample(rest.fromBufferAttribute(position,tip.index),clock,tip.index).applyMatrix4(feet.mesh.matrixWorld);
          feet.feet.get(tip.k)!.value=THREE.MathUtils.clamp((q.y-groundAt(q.x,q.z))/(tip.lever*scale),-.3,.3);
        }
      }
    };
  };
  /** The golden seahorse hovers upright over the reef's sunny front shelf, beside the large pink brain coral: a slow
   * vertical bob, a gentle drift and a slow turn. Once each cycle (`seahorsePerch`) it glides over the brain coral,
   * settles the tip of its gripping tail on the dome's crown and sways there, pivoting on the tail, then lifts off.
   * The crown is found by a ray down onto the kit brain coral once the reef has loaded (no perch without it). The
   * hover box was chosen clear of coral, rock and dressing and of every other animal's route, so once the crown is
   * found this body keeps its own clearance (`selfClear`): the reef's lift fields, sized for swimmers, would hold it
   * far above the coral. */
  // `?rock=classic` keeps the old procedural island, whose rock fills that shelf: there it hovers over open sand on
  // the same flank instead, without perching.
  const rockClassic=typeof location!=='undefined'&&new URLSearchParams(location.search).get('rock')==='classic';
  const SEAHORSE_HOME=rockClassic?new THREE.Vector3(27,4.4,6):new THREE.Vector3(15.6,4.6,3.2);
  const SEAHORSE_CROWN=new THREE.Vector3(14.7,2.78,2.77),SEAHORSE_YAW=1;
  const seahorseHover=(b:Built)=>{
    let tip:THREE.Vector3|null=null,anchor:THREE.Vector3|null=null,looked=0;
    const hover=new THREE.Vector3(),perch=new THREE.Vector3(),euler=new THREE.Euler(0,0,0,'YXZ'),turn=new THREE.Quaternion();
    const findCrown=()=>{
      const brain=scene.getObjectByName('kitcoral-brain');if(!brain||!brain.visible)return null;
      scene.updateMatrixWorld();const ray=new THREE.Raycaster(SEAHORSE_CROWN.clone().setY(12),new THREE.Vector3(0,-1,0),0,20);
      const hit=ray.intersectObject(brain,false)[0];
      return hit&&Math.abs(hit.point.y-SEAHORSE_CROWN.y)<.6?hit.point.clone().setY(hit.point.y+.02):null;
    };
    return (holder:THREE.Group,t:number)=>{
      if(!tip){b.root.updateMatrix();tip=(b.root.userData.seahorseTip as THREE.Vector3).clone().applyMatrix4(b.root.matrix);}
      if(!anchor&&!rockClassic&&(looked++<900||looked%60===0))anchor=findCrown();
      // Without the kit brain coral (still loading, or `?rock=classic`) the reef's own lift fields keep it clear.
      holder.userData.selfClear=!!anchor;
      // Hover: slow bob, layered drift, a slow turn about the vertical and a slight, slow lean.
      const dx=.75*Math.sin(t*.071+.4)+.3*Math.sin(t*.19+1.3),dz=.65*Math.cos(t*.063+.2)+.28*Math.sin(t*.23+2);
      hover.set(SEAHORSE_HOME.x+dx,SEAHORSE_HOME.y+.22*Math.sin(t*.62)+.08*Math.sin(t*1.37+1),SEAHORSE_HOME.z+dz);
      const yawHover=SEAHORSE_YAW+.4*Math.sin(t*.047+.6);
      const leanX=.04*Math.sin(t*.29+.8),leanZ=.05*Math.sin(t*.41);
      const across=anchor?seahorsePerch(t,1.5):0,down=anchor?seahorsePerch(t):0;
      // Perched: the body sways about the gripping tail tip.
      const swayX=.07*Math.sin(t*.83)+.02*Math.sin(t*1.9+.5),swayZ=.06*Math.sin(t*.61+1.1);
      euler.set(leanX+(swayX-leanX)*across,yawHover+(SEAHORSE_YAW-yawHover)*across,leanZ+(swayZ-leanZ)*across,'YXZ');
      holder.rotation.copy(euler);
      if(anchor){perch.copy(tip).applyQuaternion(turn.setFromEuler(euler)).negate().add(anchor);}else perch.copy(hover);
      holder.position.set(hover.x+(perch.x-hover.x)*across,hover.y+(perch.y-hover.y)*down,hover.z+(perch.z-hover.z)*across);
    };
  };
  // Sizes approximate adult animals in meters: length for fish, wingspan for the ray, and bell diameter for the jelly.
  if(classicSwim){
  const wanted: [keyof typeof names, () => Built, number, ReturnType<typeof orbit>][] = [
    ['futwar', whaleShark, 12, orbit(17,10,.095,1.2)],
    ['game', hammerhead, 3.1, orbit(26.8,12.2,-.115,.18,{bob:1.25,wobble:.025,clearWreck:true})],
    // The turtle's wider route clears the wreck and both sails.
    ['spotify', turtle, 1.65, orbit(20.8,6.1,.19,1.0,{bob:2.1,wobble:.025,clearWreck:true})],
    ['rag', manatee, 3.6, orbit(17.1,4.0,-.15,.12,{bob:1.25,clearWreck:true})],
    ['gas', mantaRay, 2.8, orbit(16.4,10.7,.22,2.55,{bob:2.7})],
    ['kaggle', jelly, 0.65, jellyDrift],
    ['ds310project2', sailfish, 2.7, orbit(20.0,13.8,-.29,3.25,{bob:2.4})],
    ['lineup', oceanSunfish, 1.95, orbit(22.8,11.8,.135,1.02,{bob:1.6,wobble:.028,clearWreck:true})],
    ['shotmake', bluefinTuna, 2.1, orbit(21.8,8.1,-.245,.18,{bob:1.45,wobble:.035,clearWreck:true})],
    ['purchase', squid, 0.85, squidJets],
    ['allstar', mahi, 1.35, orbit(18.8,10.5,.32,5.2,{bob:1.9})],
    ['letterboxd', dumbo, 0.48, patrol(-19,5,21,3.5,2.5,1.2,.26,1.25)],
    ['skillissue', lionfish, 0.38, patrol(23,5,24,2.4,2.2,.5,.22,.86)],
    ['moneyball', butterflyfish, .63, butterflySwim],
    ['archetypes', cowfish, 0.43, patrol(-16,6,28,5,3,.9,.24,2.75)],
    ['singapore', napoleonWrasse, 2.05, orbit(16.7,8.9,-.15,4.5,{bob:1.3,clearWreck:true})],
    ['nbawins', triggerfish, 0.56, orbit(16.0,4.9,.21,3.45,{bob:1.6,clearWreck:true})],
    ['macropad', clownfish, 0.15, patrol(4,3.5,41,1.25,1.1,.3,.52,.55)],
    ['aisafety', pufferfish, 0.4, patrol(34,6.5,-2,2.4,2.2,.5,.2,1.9)],
  ];
  for (const [id,make,size,move] of wanted) add(id,creature(id,make),size,label(id),move);

  // Eight sardines share the same route with fixed offsets in the school's frame.
  const bio=creature('submarine',submarine);
  add('submarine',bio,1.42,'About me',patrol(-29,9,-22,4.3,5,1.1,.32,.8));

  const school = orbit(18.1,4.7,-.25,2.12,{bob:1.6,clearWreck:true});
  for (let i = 0; i < 8; i++) {
    const offset = new THREE.Vector3((i % 3 - 1) * 1.89, (i % 2 - .5) * .672, (Math.floor(i / 3) - 1) * 1.19);
    const drift = new THREE.Vector3();
    const fish=creature('engineering',sardine);
    const animateTail=fish.anim;
    fish.anim=t=>animateTail(t+i*.089);
    add('engineering-' + i, fish, .24, names.engineering, (holder,t) => {
      school(holder,t);
      drift.copy(offset);
      drift.y += .045 * Math.sin(t * 2 + i);
      holder.position.add(drift.applyQuaternion(holder.quaternion));
    });
  }
  } else {
  // ---- Default motion (?swim=classic restores the routes above). Every route, speed, turn and
  // stroke is a closed-form function of t: pausing, calm water and time jumps stay deterministic.
  type Mover=(holder:THREE.Group,t:number)=>void;
  type Path=(t:number,point:THREE.Vector3)=>void;
  /** Smooth limits: tanh keeps pitch and bank continuous where a hard clamp would kink. */
  const soft=(v:number,limit:number)=>limit*Math.tanh(v/limit);
  type SteerOptions={maxPitch?:number;maxBank?:number;bankGain?:number;
    /** Path whose curvature sets bank and body bend (a school banks with its leader, not per fish). */
    turnPath?:Path;
    /** Also measure how fast the turn itself is changing (gait.turnChange; sardine flashes). */
    turnChange?:boolean;
    /** Extra roll into the current turn, in radians (the manta's occasional banked glide). */
    roll?:(t:number)=>number};
  /** Heading, pitch and bank follow the path tangent; turn rate and speed feed the gait. */
  const steer=(path:Path,o:SteerOptions,gait:Gait):Mover=>{
    const ahead=new THREE.Vector3(),behind=new THREE.Vector3(),velocity=new THREE.Vector3(),acceleration=new THREE.Vector3(),probe=new THREE.Vector3();
    const maxPitch=o.maxPitch??.4,maxBank=o.maxBank??.2,gain=o.bankGain??1.15;
    // Yaw rate (lateral acceleration over speed) gives a coordinated, smoothly varying bank. It is
    // read over a wide stencil (+-0.35 s), a cheap low-pass, so bank and bend ease into and out of
    // turns and never flip between frames; heading and pitch use the local tangent.
    const yawRate=(p:Path,t:number,h:number)=>{
      p(t,probe);p(t+h,ahead);p(t-h,behind);
      velocity.subVectors(ahead,behind).multiplyScalar(.5/h);
      acceleration.copy(ahead).add(behind).addScaledVector(probe,-2).multiplyScalar(1/(h*h));
      const horizontal=Math.hypot(velocity.x,velocity.z);
      return (velocity.x*acceleration.z-velocity.z*acceleration.x)/Math.max(.25,horizontal*horizontal);
    };
    const mover:Mover=(holder,t)=>{
      const turn=yawRate(o.turnPath??path,t,.35);
      const wideX=velocity.x,wideZ=velocity.z;
      path(t,holder.position);path(t+.06,ahead);path(t-.06,behind);
      velocity.subVectors(ahead,behind).multiplyScalar(1/.12);
      const horizontal=Math.hypot(velocity.x,velocity.z);
      // Heading blends the local tangent with the wide one, so a hovering fish holds its heading
      // instead of spinning to follow each tiny drift (the two agree whenever it is swimming).
      const headX=velocity.x+(o.turnPath?0:wideX),headZ=velocity.z+(o.turnPath?0:wideZ);
      const roll=o.roll?o.roll(t)*Math.tanh(turn/.03):0;
      // Pitch reads against at least a slow cruising speed, so a hovering bob never tips the body.
      holder.rotation.set(soft(turn*gain,maxBank)+roll,Math.atan2(-headZ,headX),
        soft(Math.atan2(velocity.y,Math.max(horizontal,.6)),maxPitch),'YXZ');
      gait.turn=turn;gait.speed=horizontal;
      if(o.turnChange)gait.turnChange=(turn-yawRate(o.turnPath??path,t-.5,.35))/.5;
    };
    gaits.set(mover,gait);
    return mover;
  };
  const newGait=(clock:(t:number)=>number,effort:(t:number)=>number,bendGain:number,bend:{bendDead?:number;bendCap?:number}={}):Gait=>
    ({clock,effort,bendGain,bendDead:bend.bendDead,bendCap:bend.bendCap,turn:0,speed:0,length:1,amps:[],turns:[]});
  /** Smooth floor / ceiling: no kink where a route meets the limit. */
  const softMax=(v:number,floor:number,k:number)=>.5*(v+floor+Math.sqrt((v-floor)*(v-floor)+k*k));
  const softMin=(v:number,ceil:number,k:number)=>.5*(v+ceil-Math.sqrt((v-ceil)*(v-ceil)+k*k));
  /** Layered incommensurate sines: cheap 1D "noise" in about [-1,1] that never visibly repeats. */
  const wave=(t:number,s:number)=>.55*Math.sin(t+s)+.3*Math.sin(t*1.618+s*2.3+1.1)+.15*Math.sin(t*2.718+s*3.7+2.3);
  const WRECK_ANGLE=Math.atan2(28,5); // bearing of the shipwreck
  // Home camera (main.ts `home()`, landscape): bearing, horizontal distance and height. Cruisers
  // ease inward when their loop would pass within CAM_CLEAR of it, so no big body fills the lens.
  const CAM_ANGLE=Math.atan2(41.2,63.8),CAM_R=76,CAM_Y=52.8,CAM_CLEAR=31;
  /** C2 smootherstep: route blends without acceleration steps, so bank and bend never snap. */
  const smoother=(a:number,b:number,v:number)=>{const t=clamp01((v-a)/(b-a));return t*t*t*(t*(t*6-15)+10);};
  /** Smooth, rare event envelope in [0,1]: mostly 0, rising to 1 for a few seconds each period. */
  const episode=(t:number,period:number,seed:number,sharp=4)=>Math.pow(.5+.5*Math.sin(2*Math.PI*t/period+seed),sharp);

  /** Give way to another body's route: while the two routes pass close, a smooth dip (dir -1) or
   * rise (dir 1), or with `out` a swing wider of the reef (dir 1) or tighter (dir -1). Only the
   * missing part of the gap along that axis is made up, eased in over a long approach, so the
   * separation pass in `animate` rarely has anything left to correct. Uses raw routes only. */
  type Yield={path:Path;need:number;dir:1|-1;out?:boolean};
  const giveWay=(path:Path,others:Yield[]):Path=>{
    if(!others.length)return path;
    const q=new THREE.Vector3();
    return (t,p)=>{
      path(t,p);let up=0,out=0;
      const rho=Math.max(1e-3,Math.hypot(p.x,p.z));
      for(const o of others){
        o.path(t,q);
        const dy=p.y-q.y,across=Math.hypot(p.x-q.x,p.z-q.z),dRho=rho-Math.hypot(q.x,q.z);
        // Distance measured off the dodge axis, and the gap already present along it.
        const off=o.out?Math.hypot(dy,Math.sqrt(Math.max(0,across*across-dRho*dRho))):across;
        const gap=o.dir*(o.out?dRho:dy);
        const missing=softMin(softMax(o.need*1.15-gap,0,.5),o.need*1.3,.5);
        const w=o.dir*missing*smoother(o.need*1.6+12,o.need*1.1,off);
        if(o.out)out+=w;else up+=w;
      }
      const k=softMin(softMax(rho+out,3,1),73,3)/rho;
      p.set(p.x*k,softMin(softMax(p.y+up,3,2),45,2),p.z*k);
    };
  };

  /** Open water: a private, squashed, tilted loop around a drifting centre that swings in and out
   * from the reef. `speed` is mean speed (units/s), `surge` the fractional speed swing. The route
   * parameter is the integral of that speed, and the tail clock is the integral of beat frequency.
   * `square` rounds the loop toward a squircle: long straight runs, then turns entered and left
   * at reduced speed. `rise` adds a rare slow climb (units) followed by a long, gliding descent. */
  type Cruise={r:number;y:number;speed:number;seed:number;dir?:1|-1;rA?:number;yA?:number;surge?:number;
    cx?:number;cz?:number;stretch?:number;tilt?:number;lobes?:number;lobeA?:number;rMin?:number;
    overTop?:boolean;wreck?:boolean;maxPitch?:number;maxBank?:number;beat?:number;glide?:number;bend?:number;
    bendDead?:number;bendCap?:number;square?:number;rise?:number;risePeriod?:number;roll?:number;rollPeriod?:number;
    /** Lane limits on distance from the reef axis at any height (rMin fades out above the peak). */
    rFloor?:number;rCeil?:number};
  const surgeOf=(c:Cruise)=>{
    const s=c.seed,surge=c.surge??.2,f1=.13+.03*Math.sin(s*3.1),f2=.053+.015*Math.cos(s*1.7);
    const warp=(t:number)=>surge*(.62*Math.sin(f1*t+s)/f1+.38*Math.sin(f2*t+2.3*s)/f2);
    const pace=(t:number)=>(.62*Math.cos(f1*t+s)+.38*Math.cos(f2*t+2.3*s)); // -1 slowest .. 1 fastest
    const beat=Math.min(c.beat??1.3,.85/Math.max(surge,1e-3)),glide=c.glide??.3;
    return {warp,clock:(t:number)=>t+beat*warp(t),effort:(t:number)=>1-glide*.5*(1-pace(t))};
  };
  /** Rare climb: height offset and how strongly the body is gliding back down (0..1). */
  const riseOf=(c:Cruise)=>{
    const A=c.rise??0,om=2*Math.PI/(c.risePeriod??70),s=c.seed*3.3;
    return {y:(t:number)=>{if(!A)return 0;const q=.5+.5*Math.sin(om*t+s);return A*q*q*q;},
      descent:(t:number)=>{if(!A)return 0;const x=om*t+s,q=.5+.5*Math.sin(x);return clamp01(-1.5*q*q*Math.cos(x)/.65);}};
  };
  const cruiseRoute=(c:Cruise,warp:(t:number)=>number):Path=>{
    const dir=c.dir??1,s=c.seed,w=c.speed/c.r,rA=c.rA??3,yA=c.yA??2;
    const stretch=c.stretch??.1,tilt=c.tilt??s,cosT=Math.cos(tilt),sinT=Math.sin(tilt);
    const lobes=c.lobes??0,lobeA=c.lobeA??0,rMin=c.rMin??31,cx=c.cx??0,cz=c.cz??0;
    const square=c.square??0,ease=.25*square,rise=riseOf(c);
    return (t,p)=>{
      const th=s*2.1+dir*w*(t+warp(t));
      const phi=th+ease*Math.sin(4*th)/4;
      const c2=Math.cos(phi)**2,corner=1+square*(Math.pow(c2*c2+(1-c2)*(1-c2),-.25)/1.09-1);
      const radius=(c.r+rA*wave(t*.071,s)+lobeA*Math.sin(lobes*th+s*1.3))*corner;
      const ex=Math.cos(phi)*radius*(1+stretch),ez=Math.sin(phi)*radius*(1-stretch);
      const x=cx+ex*cosT-ez*sinT+3*wave(t*.029,s+4);
      const z=cz+ex*sinT+ez*cosT+3*wave(t*.025,s+7);
      let y=c.y+yA*wave(t*.061,s+2)+rise.y(t);
      const rho=Math.max(1e-3,Math.hypot(x,z));
      // Rays may glide inward over the peak: they rise above it before crossing the rock mass.
      if(c.overTop)y+=softMax(43-y,0,2)*smoother(rMin+14,rMin-12,rho);
      const level=softMin(softMax(y,3,2),45,2);
      // Stay outside the rock mass at low and middle heights.
      let target=softMax(rho,rMin*(1-smoother(36,42.5,level)),4);
      // Swing wide around the wreck while low enough to meet its masts.
      if(c.wreck!==false){
        const a=Math.atan2(z,x),d=Math.abs(Math.atan2(Math.sin(a-WRECK_ANGLE),Math.cos(a-WRECK_ANGLE)));
        target+=softMax(44-target,0,3)*(1-smoother(.45,1.05,d))*(1-smoother(22,28,level));
      }
      if(c.rFloor)target=softMax(target,c.rFloor,4);
      target=softMin(target,c.rCeil??72,4);
      // Ease inward past the home camera instead of sweeping through its near zone.
      const room=CAM_CLEAR*CAM_CLEAR-(CAM_Y-level)*(CAM_Y-level);
      if(room>0){
        // Fades in with `room`, so the limit appears without a step as a body climbs toward the lens.
        const a=Math.atan2(z,x),near=(1-smoother(.3,.85,Math.abs(Math.atan2(Math.sin(a-CAM_ANGLE),Math.cos(a-CAM_ANGLE)))))*smoother(0,120,room);
        if(near>0)target+=near*(softMin(target,CAM_R-Math.sqrt(room),3)-target);
      }
      const k=target/rho;
      p.set(x*k,level,z*k);
    };
  };
  const cruiseParts=(c:Cruise)=>{const g=surgeOf(c);return {c,g,path:cruiseRoute(c,g.warp)};};
  const cruise=(parts:ReturnType<typeof cruiseParts>,yields:Yield[]=[])=>{
    const {c,g,path}=parts,rise=riseOf(c),rollPeriod=c.rollPeriod??50,rollSeed=c.seed*2.7;
    const rolling=(t:number)=>c.roll?episode(t,rollPeriod,rollSeed):0;
    // Strokes ease off while gliding down from a climb or through a banked glide.
    const effort=(t:number)=>g.effort(t)*(1-.45*rise.descent(t))*(1-.5*rolling(t));
    return steer(giveWay(path,yields),{maxPitch:c.maxPitch??.3,maxBank:c.maxBank,
      roll:c.roll?(t=>c.roll!*rolling(t)):undefined},
      newGait(g.clock,effort,c.bend??.22,{bendDead:c.bendDead,bendCap:c.bendCap}));
  };

  /** Reef dwellers loiter near home: irregular loops where warped time eases almost to a hover,
   * then dart on with quicker beats. The fin clock slows far less than the route, so pectorals
   * keep sculling while the body hangs still. */
  type Wander={x:number;y:number;z:number;ax:number;az:number;ay:number;speed:number;seed:number;
    dart?:number;rMin?:number;maxPitch?:number;maxBank?:number};
  const wanderParts=(c:Wander)=>{
    const s=c.seed,dart=c.dart??.6,k1=dart*.62,k2=dart*.38,f1=1.1+.25*Math.sin(s*5),f2=.43+.1*Math.cos(s*3);
    const warp=(t:number)=>-(k1*Math.sin(f1*t+s)/f1+k2*Math.sin(f2*t+2*s)/f2);
    const pace=(t:number)=>-(.62*Math.cos(f1*t+s)+.38*Math.cos(f2*t+2*s));
    const gait=newGait(t=>t+.25*warp(t),t=>1-.6*dart*.5*(1-pace(t)),.25);
    gait.idle=t=>smoother(-.2,-.8,pace(t));
    const path:Path=(t,p)=>{
      const u=c.speed*(t+warp(t))+s;
      let x=c.x+c.ax*(Math.sin(u)+.22*Math.sin(1.83*u+s)+.35*Math.sin(t*.037+s));
      let z=c.z+c.az*(Math.cos(u)+.2*Math.cos(1.61*u+2*s)+.35*Math.sin(t*.029+s*2));
      // Hovering bob: a slow breath that stays visible while the route itself stalls.
      const y=c.y+c.ay*(.7*Math.sin(2*u+s)+.3*Math.sin(t*.11+s))+.12*Math.sin(t*.9+s*4);
      if(c.rMin){const rho=Math.max(1e-3,Math.hypot(x,z)),k=softMax(rho,c.rMin,2)/rho;x*=k;z*=k;}
      p.set(x,y,z);
    };
    return {path,gait};
  };
  const wander=(c:Wander)=>{const {path,gait}=wanderParts(c);return steer(path,{maxPitch:c.maxPitch??.45,maxBank:c.maxBank??.24},gait);};

  // Medusae have no heading: they pulse and ride slow, layered currents. Each bell contraction
  // gives a quick lift; the relaxing bell then settles slowly, like a buoyant body.
  const jellyPath:Path=(t,p)=>{
    // Default motion: the lift peaks just after the (now quicker) bell contraction.
    const x=(t+'kaggle'.length*.37)*2.2-(ANIM?3.64:4.4);
    const lift=.05*(3.75*Math.sin(x)+.75*Math.sin(2*x)+.25/3*Math.sin(3*x));
    p.set(-15+2.2*wave(t*.061,1.3)+.5*Math.sin(t*.13),
      21+2.5*Math.sin(t*.38)+1.3*wave(t*.041,2.2)+lift,
      24+1.7*wave(t*.053,4.1));
  };
  const jellyCurrent=(holder:THREE.Group,t:number)=>{
    jellyPath(t,holder.position);
    holder.rotation.z=.085*Math.sin(t*.54)+.05*wave(t*.061,2.9);
    holder.rotation.x=.06*wave(t*.053,5.4);
  };
  // The squid keeps its jet rhythm (mantle squeeze every pi seconds): a sharp surge as the mantle
  // contracts, then a long coasting decay (a smoothed sawtooth in speed, integrated in closed form).
  const SAW=[.9355,.7568,.5046,.2339];
  const squidPath:Path=(t,point)=>{
    const x=2*t-1.3;let coast=0;
    for(let n=1;n<=4;n++)coast-=SAW[n-1]*Math.cos(n*x)/(2*n*n);
    const a=.19*t+.19*.7*coast;
    const rx=30+2.6*wave(t*.07,.5),rz=26+2.2*wave(t*.083,1.9);
    point.set(rx*Math.sin(a)+1.6*wave(t*.033,3.3),24+2.4*Math.sin(a*2)+1.4*wave(t*.05,6.1),rz*Math.cos(a)+1.6*wave(t*.029,8.2));
  };
  const squidRoute=steer(giveWay(squidPath,[{path:jellyPath,need:2.6,dir:1}]),{maxPitch:.35,maxBank:.12,bankGain:.6},newGait(t=>t,()=>1,0));

  // Pelagics hold distinct radius/height bands with alternating directions so routes rarely cross;
  // the few remaining close passes are resolved inside the routes by giving way.
  const whaleLoop=cruiseParts({r:41,y:27,speed:2.2,seed:1.2,rA:3,yA:1.5,surge:.12,beat:1.2,glide:.45,stretch:.1,square:1,cx:3,cz:-4,rMin:36,maxPitch:.1,maxBank:.08,bend:.1,bendDead:.03,bendCap:.025,rCeil:50});
  const hammerLoop=cruiseParts({r:58,y:32.5,speed:3.8,seed:.18,dir:-1,rA:4,yA:2,surge:.3,beat:1.5,glide:.5,stretch:.12,square:.5,lobes:3,lobeA:2,cx:-3,cz:2,rMin:51,maxPitch:.28});
  const turtleLoop=cruiseParts({r:62,y:11.5,speed:2.8,seed:1.0,rA:4,yA:1.5,surge:.3,beat:1.2,glide:.35,stretch:.1,lobes:4,lobeA:3,cx:2,cz:3,rMin:50,maxPitch:.3,rise:4,risePeriod:64,rFloor:57,rCeil:70});
  const manateeLoop=cruiseParts({r:47,y:5.5,speed:1.4,seed:.12,dir:-1,rA:3,yA:1,surge:.2,beat:1,glide:.3,stretch:.1,cx:-2,cz:1,rMin:46,maxPitch:.12,maxBank:.08});
  const mantaLoop=cruiseParts({r:34,y:37.5,speed:3.5,seed:2.55,rA:6,yA:2.5,surge:.18,beat:1.5,glide:.55,stretch:.2,lobes:2,lobeA:6,cx:-4,cz:-2,overTop:true,maxPitch:.22,maxBank:.26,roll:.42,rollPeriod:47,dir:-1,rCeil:43});
  const sailfishLoop=cruiseParts({r:52,y:41,speed:6.2,seed:3.25,dir:-1,rA:5,yA:1.8,surge:.45,beat:1.6,glide:.55,stretch:.16,square:.7,cx:4,cz:-3,rMin:44,maxPitch:.3,bend:.12,bendDead:.015,bendCap:.03,rFloor:50});
  const sunfishLoop=cruiseParts({r:62,y:25,speed:1.3,seed:1.02,rA:4,yA:2.2,surge:.25,beat:.9,glide:.2,stretch:.08,cx:-2,cz:-3,maxPitch:.22,maxBank:.08});
  const tunaLoop=cruiseParts({r:49,y:19,speed:5.6,seed:.18,dir:-1,rA:3,yA:2,surge:.4,beat:1.4,glide:.3,stretch:.12,square:.4,lobes:3,lobeA:2,cx:3,cz:4,rMin:46,maxPitch:.3,rCeil:55,rFloor:47});
  const mahiLoop=cruiseParts({r:66,y:20.5,speed:5.4,seed:5.2,rA:3,yA:1.8,surge:.45,beat:1.4,glide:.3,stretch:.08,square:.3,lobes:5,lobeA:1.5,cx:-4,cz:5,rMin:60,maxPitch:.32,rFloor:61});
  const wrasseLoop=cruiseParts({r:34.5,y:17.5,speed:2.4,seed:4.5,dir:-1,rA:3,yA:2,surge:.3,beat:1.2,glide:.3,stretch:.06,lobes:3,lobeA:1.5,cx:1,cz:-2,rMin:33,maxPitch:.28});
  // Routes after giving way, for bodies that others in turn give way to.
  const mantaRoute={...mantaLoop,path:giveWay(mantaLoop.path,[{path:sailfishLoop.path,need:4.5,dir:-1,out:true},{path:whaleLoop.path,need:6.7,dir:1}])};
  const sunfishRoute={...sunfishLoop,path:giveWay(sunfishLoop.path,[{path:whaleLoop.path,need:6.3,dir:1,out:true}])};
  const tunaRoute={...tunaLoop,path:giveWay(tunaLoop.path,[{path:whaleLoop.path,need:5.7,dir:-1},{path:turtleLoop.path,need:3,dir:1},{path:wrasseLoop.path,need:3,dir:1}])};
  const wanted: [keyof typeof names, () => Built, number, Mover][] = [
    // Whale shark: slow, mouth-forward cruise on long straight runs; the body bends only in the turns.
    ['futwar', whaleShark, 12, cruise(whaleLoop)],
    // Hammerhead: wide outer patrol, sweeping turns, bursts then glides.
    ['game', hammerhead, 3.1, cruise(hammerLoop,[{path:whaleLoop.path,need:6.6,dir:1,out:true},{path:sailfishLoop.path,need:4.3,dir:-1},{path:mantaRoute.path,need:4.9,dir:1,out:true}])],
    // Turtle: unhurried loops in and out from the reef; now and then a slow climb and a long glide down.
    ['spotify', turtle, 1.65, cruise(turtleLoop)],
    // Manatee: very slow, low and level.
    ['rag', manatee, 3.6, cruise(manateeLoop)],
    // Manta: high, graceful glides that sometimes sweep inward over the peak, with an occasional
    // slow banked glide, wings held still.
    ['gas', mantaRay, 2.8, cruise(mantaRoute)],
    ['kaggle', jelly, 0.65, jellyCurrent],
    // Sailfish: fast, high and roaming; sprints, then glides with the tail almost still.
    ['ds310project2', sailfish, 2.7, cruise(sailfishLoop)],
    // Sunfish: drifts lazily far out, wandering up and down.
    ['lineup', oceanSunfish, 1.95, cruise(sunfishRoute)],
    // Bluefin tuna: fast cruiser with bursts in the middle band.
    ['shotmake', bluefinTuna, 2.1, cruise(tunaRoute)],
    ['purchase', squid, 0.85, squidRoute],
    // Mahi-mahi: quick, uneven pace on the outermost middle loop; dips under the sunfish when they meet.
    ['allstar', mahi, 1.35, cruise(mahiLoop,[{path:sunfishRoute.path,need:3.2,dir:-1},{path:tunaRoute.path,need:2.5,dir:1},{path:turtleLoop.path,need:2.4,dir:1}])],
    // Octopus: hovers over open sand beside the coral, at its own depth.
    ['letterboxd', dumbo, 0.48, wander({x:-30.5,y:4.8,z:27.5,ax:3,az:2.4,ay:1.1,speed:.24,seed:1.25,dart:.7,maxPitch:.45})],
    // Lionfish: mostly hovering beside the coral heads, with slow, occasional repositioning.
    ['skillissue', lionfish, 0.38, wander({x:24.5,y:5,z:30.5,ax:2.4,az:2.2,ay:.5,speed:.18,seed:.86,dart:.85,maxPitch:.3})],
    ['moneyball', butterflyfish, .63, wander({x:32.5,y:8.6,z:13.5,ax:3.2,az:2.6,ay:.8,speed:.21,seed:.8,dart:.75,rMin:31})],
    ['archetypes', cowfish, 0.43, wander({x:-18.5,y:6.5,z:34,ax:4,az:2.6,ay:.8,speed:.22,seed:2.75,dart:.75,maxPitch:.35})],
    // Napoleon wrasse: unhurried meander along the reef slope.
    ['singapore', napoleonWrasse, 2.05, cruise(wrasseLoop)],
    // Triggerfish: territorial loops with darts on the reef flank opposite the wreck.
    ['nbawins', triggerfish, 0.56, wander({x:25.6,y:9,z:-17.5,ax:4,az:4,ay:1.3,speed:.26,seed:3.45,dart:.8,rMin:29.5})],
    // Clownfish: never strays far from its anemone; quick darts and hovers.
    ['macropad', clownfish, 0.15, wander({x:4,y:3.5,z:41,ax:1.25,az:1.1,ay:.3,speed:.5,seed:.55,dart:.85,maxPitch:.4})],
    // Pufferfish: hovers off the reef's sunny flank, slow and fin-driven, with short darts.
    ['aisafety', pufferfish, 0.4, wander({x:34,y:6.5,z:-2,ax:2.6,az:2.4,ay:.6,speed:.2,seed:1.9,dart:.75,rMin:31,maxPitch:.35})],
  ];
  for (const [id,make,size,move] of wanted) add(id,creature(id,make),size,label(id),move);

  // The submarine cruises slowly and level around its own patch of water.
  const bio=creature('submarine',submarine);
  const subWander:Wander={x:-32,y:9,z:-25,ax:5,az:5.5,ay:.6,speed:.18,seed:.8,dart:.08,rMin:33,maxPitch:.08,maxBank:.06};
  add('submarine',bio,1.42,'About me',wander(subWander));
  if(P2)addPropWash(bio.root);
  // Where the submarine is at time t: the school rises over it rather than through it.
  const subPath=wanderParts(subWander).path;

  // Sardines follow a shared leader route; each fish trails it by its own lag and holds a loose,
  // breathing slot in the leader's frame. Every fish banks with the leader's turn, so the school
  // rolls together smoothly instead of each fish snapping to its own slot's curvature.
  const leaderSpec:Cruise={r:39,y:12,speed:4.0,seed:2.12,dir:-1,rA:3,yA:1.3,surge:.35,beat:1.4,stretch:.12,lobes:3,lobeA:2,cx:-1,cz:2,rMin:37};
  const leaderGait=surgeOf(leaderSpec),leader=giveWay(cruiseRoute(leaderSpec,leaderGait.warp),[{path:subPath,need:3.6,dir:1},{path:turtleLoop.path,need:4,dir:1}]);
  for (let i = 0; i < 8; i++) {
    const offset = new THREE.Vector3((i % 3 - 1) * 1.89, (i % 2 - .5) * .672, (Math.floor(i / 3) - 1) * 1.19);
    // Default motion: lag grows from the front rank to the back, so each turn ripples back through the school.
    const lag=ANIM?.05+.15*(1-(i%3-1))+.035*((i*5)%3):.05+.06*((i*3)%8),forward=new THREE.Vector3();
    const fish=creature('engineering',sardine);
    const animateTail=fish.anim;
    fish.anim=t=>animateTail(t+i*.089);
    const gait=newGait(t=>leaderGait.clock(t-lag),t=>leaderGait.effort(t-lag),.25);
    add('engineering-' + i, fish, .24, names.engineering, steer((t,p)=>{
      const tl=t-lag;
      leader(tl,p);leader(tl+.25,forward);
      let hx=forward.x-p.x,hz=forward.z-p.z;const h=Math.max(1e-4,Math.hypot(hx,hz));hx/=h;hz/=h;
      const breathe=1+.22*Math.sin(t*.31+i*1.7)+.12*Math.sin(t*.53+i);
      const fx=offset.x*breathe+.45*Math.sin(t*.41+i*2.1);
      const fz=offset.z*breathe*1.15+.55*Math.sin(t*.37+i*1.3);
      const fy=offset.y*breathe+.3*Math.sin(t*.47+i*.9);
      p.x+=hx*fx-hz*fz;p.z+=hz*fx+hx*fz;p.y+=fy;
    },{maxPitch:.4,maxBank:.2,turnPath:(t,p)=>leader(t-lag,p),turnChange:ANIM},gait));
  }
  }

  // King crab: the reef's first seabed walker (same route in every motion mode).
  const crab=creature('kotc',kingCrab);
  add('kotc',crab,1.8,label('kotc'),crabWalker(crab)).holder.userData.walker=true;
  // Golden seahorse: hovers and perches on the reef's front shelf (same route in every motion mode).
  const seahorse=creature('goldgamer',goldenSeahorse);
  add('goldgamer',seahorse,.3,label('goldgamer'),seahorseHover(seahorse));

  // ---- hover handling and per-frame update
  /** Where the camera was at the last render: hovered animals turn a little toward it. */
  const viewer=new THREE.Vector3(63.84,52.8,41.16),toViewer=new THREE.Vector3(),inverse=new THREE.Quaternion();
  scene.onBeforeRender=(_renderer,_scene,camera)=>{viewer.copy(camera.position);};
  /** Default motion layer: secondary motion on the `visual` group; the route (holder) is untouched. */
  const live=(c:Creature,t:number,moving:boolean,turnResponse:number)=>{
    const L=c.life!,gait=c.gait,seed=c.key.length*1.7+(c.key.startsWith('engineering-')?+c.key.slice(12)*.9:0);
    const tau=c.key==='purchase'?t:(gait?gait.clock(t):t)+c.key.length*.37;
    const effort=gait?gait.effort(t):1,envelope=.72+.28*smooth(-.5,.8,Math.sin(tau*.63));
    let yaw=0,pitch=0,roll=0,heave=0;
    // Glide: the turtle folds its flippers back while its pace is low, and stops heaving.
    let stroking=1;
    if(L.hold&&c.holds!.length){
      let h=lifeSmoother(.71,.6,effort);
      if(P2&&gait){h=0;for(let k=0;k<9;k++)h+=HOLD_TAPS[k]*lifeSmoother(.71,.6,gait.effort(t+HOLD_WINDOW*((k+1)/10-.5)));h/=HOLD_SUM;}
      for(const u of c.holds!)u.value=h;stroking=1-h;}
    // Recoil: the whole body yaws a little with each tail beat (nose leads the wave).
    if(L.yaw&&c.stroke)yaw+=L.yaw*effort*envelope*Math.sin(tau*c.stroke-.5*(L.wave??3));
    // Power strokes: the body rises on the drive and nods slightly.
    if(c.stroke&&(L.heave||L.nod)){
      const ph=tau*c.stroke-(L.strokeLag??0),sp=L.skew?skew(ph,L.skew):ph;
      heave-=(L.heave??0)*c.radius*Math.sin(sp-.3)*stroking;pitch+=(L.nod??0)*Math.cos(sp)*stroking;
    }
    if(L.roll)roll+=L.roll*Math.sin(t*(L.rollRate??.3)+seed);
    // The sunfish rolls gently against its sculling dorsal and anal fins.
    if(L.scull&&c.stroke)roll-=L.scull*Math.sin(tau*c.stroke-.3);
    // Idle behaviours while a reef fish hangs in place: look around, now and then pick at the reef.
    const idle=gait?.idle?gait.idle(t):0;
    if(L.look)yaw+=L.look*idle*lifeWave(t*.5,seed);
    if(L.nibble)pitch-=L.nibble*idle*lifeEpisode(t,4.7,seed,6);
    if(L.sway){yaw+=L.sway*Math.sin(t*.37+seed)*(.4+.6*idle);roll+=L.sway*.35*Math.sin(t*.53+seed);}
    // Sardines roll their flanks to the light as the school turns (the turn ripples front to back).
    if(L.flash&&gait){
      // Flash when the school changes its turn, plus a rare glint that ripples from the front rank back.
      const i=+c.key.slice(12),rank=1-(i%3-1);
      const f=Math.max(smooth(.04,.16,Math.abs(gait.turnChange??0)),lifeEpisode(t-rank*.22-(i%2)*.08,8.3,0,14));
      c.flash=f;roll+=(gait.turn>=0?1:-1)*.38*f;
    }
    // Hover / selection: an eased turn toward the camera and a fin flare. Frozen with time.
    const turn=L.turn??.25;
    if(moving){
      toViewer.subVectors(viewer,c.holder.position).applyQuaternion(inverse.copy(c.holder.quaternion).invert());
      const goalYaw=THREE.MathUtils.clamp(Math.atan2(-toViewer.z,toViewer.x),-turn,turn)*c.hover;
      const goalLift=THREE.MathUtils.clamp(Math.atan2(toViewer.y,Math.hypot(toViewer.x,toViewer.z)),-turn*.4,turn*.4)*c.hover;
      c.look!+=(goalYaw-c.look!)*turnResponse;c.lift!+=(goalLift-c.lift!)*turnResponse;
    }
    for(const fin of c.fins!)fin.u.value=fin.base*(1+.9*c.hover);
    c.visual.rotation.set(roll,yaw+c.look!,pitch+c.lift!,'YXZ');
    c.visual.position.y=heave;
  };
  let hoverKey:string|null=null;
  /** The hovered animal is only held (selected, card open or opening), not under the pointer: no signature loop. */
  let hoverHeld=false;
  const keyOf=(hit:HitTarget|null)=>hit?((hit.object.userData as {key?:string}).key??null):null;
  const setHovered=(hit:HitTarget|null,held=false)=>{hoverKey=keyOf(hit);hoverHeld=held&&!!hit;};
  const isKey=(c:Creature,key:string|null)=>key!==null&&(c.key===key||c.key.startsWith('engineering-')&&key.startsWith('engineering'));

  // ---- round 4 behaviour layer (default motion): signature hover moves, selection reaction, shy drift
  const pose=sigPose(),reactPose=sigPose(),local=new THREE.Vector3(),centroid=new THREE.Vector3(),turnBack=new THREE.Quaternion();
  let propeller:THREE.Object3D|null|undefined,glowMaterial:THREE.MeshBasicMaterial|null|undefined,glowBase:THREE.Color|null=null,beamBlink:THREE.UniformNode<number>|null|undefined;
  /** Adds the signature move (eased by `c.sig`) and the selection reaction to the visual group and motion uniforms.
   * Runs after the routes, separation and shy drift, so the school centroid and the viewer side are this frame's. */
  const behave=(c:Creature)=>{
    const sig=SIGNATURES[c.key.startsWith('engineering-')?'engineering':c.key];
    const level=smooth(0,1,c.sig!),reacting=c.react!>=0;
    const v=c.visual;
    if(!c.life){v.rotation.set(0,0,0,'YXZ');v.position.set(0,0,0);}
    v.position.x=0;v.position.z=0;v.scale.setScalar(1);
    if(!sig)return;
    const o=pose;Object.assign(o,BLANK);
    if(level||reacting){
      // Viewer side (+1: on the body's +Z side) and the yaw that would face the viewer, eased so a flip is gentle.
      local.subVectors(viewer,c.holder.position).applyQuaternion(turnBack.copy(c.holder.quaternion).invert());
      c.side!+=((local.z>=0?1:-1)-c.side!)*.08;c.viewYaw=Math.atan2(-local.z,local.x);
      const toward=Math.atan2(Math.sin(c.viewYaw-v.rotation.y),Math.cos(c.viewYaw-v.rotation.y));
      if(level){sig.move(c.sigClock!,o,c.side!,toward);for(const k in o)(o as Record<string,number>)[k]*=level;}
      if(reacting){
        // Selection: one short beat of the signature move (its characteristic peak), plus a quick fin flare.
        const bump=Math.sin(Math.PI*c.react!/REACT_TIME)**2;
        Object.assign(reactPose,BLANK);sig.move(sig.peak,reactPose,c.side!,toward);
        for(const k in reactPose)(o as Record<string,number>)[k]+=(reactPose as Record<string,number>)[k]*bump;
        o.fin+=.8*bump;
      }
    }
    // At rest every field is zero, so this also returns the uniforms to their rest values.
    const r=c.radius,u=c.u!;
    v.rotation.x+=o.roll;v.rotation.y+=o.yaw;v.rotation.z+=o.pitch;
    v.position.x+=o.x*r;v.position.y+=o.y*r;v.position.z+=o.z*r;
    if(o.sx||o.sy)v.scale.set(1+o.sx,1+o.sy,1+o.sx);
    if(o.fin&&c.fins)for(const f of c.fins)f.u.value*=1+o.fin;
    if(o.amp&&c.gait)for(const a of c.gait.amps)a.u.value*=1+o.amp;
    if(o.turn&&c.gait)for(const t of c.gait.turns)t.value+=o.turn;
    if(o.hold&&c.holds)for(const h of c.holds)h.value=Math.max(h.value,o.hold);
    if(u.reefCurl)u.reefCurl.value=o.curl;
    if(u.reefRaise)u.reefRaise.value=o.raise;
    if(u.reefFinGain)u.reefFinGain.value=1+o.finGain;
    if(u.reefHeadLift){u.reefHeadLift.value=o.headLift;u.reefHeadYaw.value=o.headYaw;}
    if(u.reefNod){u.reefNod.value=o.nod;u.reefNodGain.value=1-level;}
    if(u.reefGrip&&o.grip)u.reefGrip.value=Math.max(u.reefGrip.value,o.grip);
    if(o.flash){
      // A shared silver flash: the flank rolls to the light (with the school's turn) and brightens.
      v.rotation.x+=(c.gait&&c.gait.turn<0?-1:1)*.3*o.flash;
      for(const m of c.materials){m.emissive.r+=.15*o.flash;m.emissive.g+=.17*o.flash;m.emissive.b+=.19*o.flash;}
    }
    if(o.tighten&&c.key.startsWith('engineering-')){
      // The school tightens: each fish slides a share of the way toward the school's centre (in its own frame).
      centroid.set(0,0,0);let n=0;
      for(const other of creatures)if(other.key.startsWith('engineering-')){centroid.add(other.holder.position);n++;}
      local.copy(centroid.divideScalar(n)).sub(c.holder.position).multiplyScalar(o.tighten).applyQuaternion(turnBack);
      v.position.add(local);
    }
    if(c.key==='submarine'){
      propeller??=c.visual.getObjectByName('submarine-propeller')??null;if(propeller)propeller.rotation.x+=c.spin!;
      blink(o.blink,c);
    }
  };
  const BLANK=sigPose();
  /** Submarine lamps: the porthole glow (and the night headlight, when it exists) brighten in a short blink. */
  const blink=(k:number,c:Creature)=>{
    if(glowMaterial===undefined){
      glowMaterial=(c.visual.getObjectByName('submarine-porthole-glow') as THREE.Mesh|undefined)?.material as THREE.MeshBasicMaterial??null;
      glowBase=glowMaterial?.color.clone()??null;
    }
    if(beamBlink===undefined||beamBlink===null)beamBlink=(scene.getObjectByName('submarine-headlight')?.userData.blink as THREE.UniformNode<number>|undefined)??null;
    if(glowMaterial&&glowBase)glowMaterial.color.copy(glowBase).multiplyScalar(1+1.4*k);
    if(beamBlink)beamBlink.value=1+1.6*k;
  };
  /** Advances the signature level / clock and the reaction clock. Frozen when time is still. */
  const behaveClock=(c:Creature,moving:boolean,delta:number)=>{
    const goal=isKey(c,hoverKey)&&!hoverHeld?1:0;
    if(!moving){if(c.react!>=0)c.react=-1;return;}
    c.sig=c.sig!+THREE.MathUtils.clamp(goal-c.sig!,-delta/SIG_TIME,delta/SIG_TIME);
    c.sigClock=c.sig>0?c.sigClock!+delta:0;
    if(c.react!>=0){c.react!+=delta;if(c.react!>=REACT_TIME)c.react=-1;}
    if(c.key==='submarine'){
      const rate=14*smooth(0,1,c.sig)+(c.react!>=0?10*Math.sin(Math.PI*c.react!/REACT_TIME)**2:0);
      // An accumulated phase offset on top of the steady spin: it only ever runs forward, and simply holds at rest.
      c.spin=(c.spin!+rate*delta)%TAU;
    }
  };
  /** Selection reaction: the chosen animal (or the whole school) plays one short beat at the start of the glide. */
  let pendingReact:string|null=null;
  const react=(key:string|null)=>{pendingReact=key;};

  /* Shy drift: when the free camera comes within a few units, an animal eases away from it (a spring-damped offset
   * on top of its route, never downward, at most ~2.5 units) and eases back once the camera leaves. Off during glides
   * and card views (`setShy(false)` freezes it), frozen when time is still. Far from the camera the offset is exactly
   * zero, so the deterministic routes are untouched. */
  let shyEnabled=true;
  const SHY_OMEGA=2.4,shyGoal=new THREE.Vector3(),shyDir=new THREE.Vector3(),shyProbe=new THREE.Group(),shyRay=new THREE.Raycaster();
  (shyRay as THREE.Raycaster&{firstHitOnly:boolean}).firstHitOnly=true;
  const liftAt=(p:THREE.Vector3,radius:number)=>{shyProbe.position.copy(p);routeClearance!(shyProbe,radius);return shyProbe.position.y-p.y;};
  const shyStep=(c:Creature,moving:boolean,delta:number)=>{
    const st=c.shy??=(()=>{
      const walker=!!c.holder.userData.walker,perch=c.key==='goldgamer';
      return {o:new THREE.Vector3(),v:new THREE.Vector3(),max:walker?.45:perch?.6:THREE.MathUtils.clamp(1+c.radius*.5,1.5,2.5),up:walker?0:perch?.25:.45,active:false};
    })();
    const p=c.holder.position;
    if(moving&&shyEnabled){
      const reach=6+c.radius*.6,d=viewer.distanceTo(p);
      shyGoal.set(0,0,0);
      if(d<reach){
        shyDir.subVectors(p,viewer);const flat=Math.hypot(shyDir.x,shyDir.z);
        // Away from the camera across the water and a little upward; never down toward the sand and coral.
        shyDir.set(flat>1e-3?shyDir.x/flat:1,0,flat>1e-3?shyDir.z/flat:0);shyDir.y=st.up;shyDir.normalize();
        let k=st.max*smooth(reach,reach*.35,d);
        if(c.key==='goldgamer')k*=1-(c.u?.reefGrip?.value??0);
        shyGoal.copy(shyDir).multiplyScalar(k);
      }
      const home=shyGoal.lengthSq()===0;
      if(!st.active&&home)return;
      st.active=true;
      // Critically damped spring toward the goal (smooth start and stop), bounded to the maximum offset.
      const dt=Math.min(delta,.05);
      st.v.addScaledVector(shyGoal.sub(st.o),SHY_OMEGA*SHY_OMEGA*dt).multiplyScalar(Math.max(0,1-2*SHY_OMEGA*dt));
      st.o.addScaledVector(st.v,dt);
      if(st.o.length()>st.max)st.o.setLength(st.max);
      if(home&&st.o.lengthSq()<1e-6&&st.v.lengthSq()<1e-6){st.o.set(0,0,0);st.v.set(0,0,0);st.active=false;return;}
    }
    if(!st.active)return;
    shyApply(c,st);
  };
  const shyOffset=new THREE.Vector3(),shyTarget=new THREE.Vector3();
  /** Applies the drift without entering rock, coral, dressing or the hull: the clearance fields may only lift a swimmer
   * by as much more as the drift asks for (walkers and the perched seahorse shrink the drift instead), and a ray along
   * the drift (plus part of the body radius) must not meet any occluder. */
  const shyApply=(c:Creature,st:NonNullable<Creature['shy']>)=>{
    const p=c.holder.position,grounded=!!c.holder.userData.walker||!!c.holder.userData.selfClear;
    shyOffset.copy(st.o);
    for(let tries=0;tries<3&&shyOffset.lengthSq()>1e-8;tries++){
      let extra=0;
      if(routeClearance){
        extra=liftAt(shyTarget.addVectors(p,shyOffset),c.radius)-liftAt(p,c.radius);
        if(grounded&&extra>.005){shyOffset.multiplyScalar(.5);continue;}
      }
      const length=shyOffset.length();
      shyRay.set(p,shyDir.copy(shyOffset).divideScalar(length));shyRay.near=0;shyRay.far=length+c.radius*.5;
      const hit=shyRay.intersectObjects(occluders,false)[0];
      if(hit){shyOffset.multiplyScalar(Math.max(0,hit.distance-c.radius*.5)/length*.9);continue;}
      p.add(shyOffset);if(extra>0)p.y+=extra;
      return;
    }
  };
  /** Optional per-frame lift that keeps bodies above the swapped-in reef rock. */
  let routeClearance:((holder:THREE.Group,radius:number,settled?:boolean)=>void)|null=null;
  let previousElapsed=0;
  const separation=new THREE.Vector3();
  /** Test-only trace (off by default): route position, after rock clearance, and after separation. */
  let motionTrace:Map<string,{raw:number[];cleared:number[];final:number[]}>|null=null;
  const animate=(elapsed:number,frameDelta?:number)=>{
    // The application owns pause/reduced-motion time. This layer remains deterministic.
    // `moving`: time advanced this frame (false when paused, in calm water or under reduced motion).
    const moving=elapsed!==previousElapsed;
    const t=elapsed,delta=Math.max(0,Math.min(.1,frameDelta??elapsed-previousElapsed));previousElapsed=elapsed;
    environment.update(t,quality);
    const response=1-Math.exp(-delta*11),turnResponse=1-Math.exp(-delta*3.2);
    for(const c of creatures){
      c.move(t);
      if(motionTrace)motionTrace.set(c.key,{raw:c.holder.position.toArray(),cleared:[0,0,0],final:[0,0,0]});
      // Walkers keep to the sand themselves; the swimmers' clearance fields only ever lift.
      if(routeClearance&&!c.holder.userData.walker&&!c.holder.userData.selfClear)routeClearance(c.holder,c.radius);
      if(motionTrace)motionTrace.get(c.key)!.cleared=c.holder.position.toArray();
      const gait=c.gait;
      c.anim(c.key==='purchase'?t:(gait?gait.clock(t):t)+c.key.length*.37);
      if(gait){
        // Stroke amplitude follows pace; the body bends with path curvature (turn rate / speed).
        const effort=gait.effort(t);
        for(const a of gait.amps)a.u.value=a.base*effort;
        // A soft dead band keeps long gentle curves straight-bodied; only real turns bend the body.
        const cap=gait.bendCap??.04,dead=gait.bendDead??0;
        let bendTarget=gait.bendGain*gait.turn/Math.max(gait.speed,.6)*gait.length;
        if(dead>0)bendTarget-=dead*Math.tanh(bendTarget/dead);
        const curve=cap*Math.tanh(bendTarget/cap);
        for(const u of gait.turns)u.value=curve;
      }
      c.hover+=((c.key===hoverKey||c.key.startsWith('engineering-')&&hoverKey?.startsWith('engineering')?1:0)-c.hover)*response;
      if(BEHAVE){if(pendingReact!==null&&moving&&isKey(c,pendingReact))c.react=0;behaveClock(c,moving,delta);}
      if(c.life)live(c,t,moving,turnResponse);
      // Pufferfish inflate over ~0.4 s while hovered or selected and deflate after; when time is still (pause,
      // calm water, reduced motion) the change is instant instead of animated.
      if(c.puffs){
        const goal=c.key===hoverKey?1:0,level=c.puffLevel??0;
        c.puffLevel=moving?level+THREE.MathUtils.clamp(goal-level,-delta/PUFF_TIME,delta/PUFF_TIME):goal;
        const eased=smooth(0,1,c.puffLevel);for(const u of c.puffs)u.value=eased;
      }
      // Selection preserves anatomical scale and the broad, soft skin response; sardines also flash
      // silver as they roll through a turn.
      const f=c.flash??0;
      // Round 3b: the hover response is a faint, near-neutral lift rather than a cyan cast.
      if(P2)for(const material of c.materials){material.emissive.setRGB(.03*c.hover+.15*f,.042*c.hover+.17*f,.05*c.hover+.19*f);}
      else for(const material of c.materials){material.emissive.setRGB(.025*c.hover+.15*f,.085*c.hover+.17*f,.095*c.hover+.19*f);}
    }
    // Bodies never pass through each other: when two get too close, the smaller one eases aside.
    // Positions are a pure function of t, so this stays deterministic.
    for(let i=0;i<creatures.length;i++)for(let j=i+1;j<creatures.length;j++){
      const a=creatures[i],b=creatures[j];
      if(a.key.startsWith('engineering-')&&b.key.startsWith('engineering-'))continue;
      const need=(a.radius+b.radius)*.42;
      separation.subVectors(b.holder.position,a.holder.position);
      const d=separation.length();
      if(d>=need||d<1e-4)continue;
      // A walker on the sand is never pushed; anything that comes close gives way to it.
      const small=a.holder.userData.walker?b:b.holder.userData.walker?a:a.radius<b.radius?a:b;
      separation.multiplyScalar((small===b?1:-1)*(need-d)/d);
      small.holder.position.add(separation);
      // `settled`: the body already had its soft lift this frame; only a push below the floor is corrected.
      if(routeClearance)routeClearance(small.holder,small.radius,true);
    }
    if(BEHAVE){
      pendingReact=null;
      for(const c of creatures)shyStep(c,moving,delta);
      for(const c of creatures)behave(c);
    }
    if(motionTrace)for(const c of creatures)motionTrace.get(c.key)!.final=c.holder.position.toArray();
    for(const s of swayers){s.g.rotation.z=s.amp*Math.sin(t*.9+s.ph);s.g.rotation.x=s.amp*.7*Math.cos(t*.7+s.ph*1.3);}
    shafts.rotation.y=Math.sin(t*.04)*.15;
    motes.rotation.y=t*.006;motes.position.y=Math.sin(t*.3)*.6;
    return false;
  };
  animate(0);
  const findCreature=(key:string)=>creatures.find(c=>c.key===(key==='engineering'?'engineering-0':key));
  const getCreaturePosition=(key:string,target=new THREE.Vector3())=>{
    const creature=findCreature(key);return creature?creature.holder.getWorldPosition(target):null;
  };
  const getCreatureBounds=(key:string,target=new THREE.Box3())=>{
    const creature=findCreature(key);if(!creature)return null;
    creature.holder.updateWorldMatrix(true,false);
    return target.copy(creature.restBounds).applyMatrix4(creature.holder.matrixWorld);
  };
  const getCreatureDiagnostics=()=>creatures.map(c=>{
    const motions:{name:string;kind:string;time:number}[]=[];
    c.visual.traverse(node=>{if(node.userData.motion)motions.push({name:node.name,
      kind:node.userData.motion.kind,time:node.userData.motion.uniforms.reefTime.value});});
    return {key:c.key,species:c.species,position:c.holder.position.toArray(),radius:c.radius,
      bounds:getCreatureBounds(c.key)!.getSize(new THREE.Vector3()).toArray(),shaderMotionNodes:motions,
      materialCount:c.materials.length};
  });
  let disposed=false;
  const dispose=()=>{
    if(disposed)return;disposed=true;
    const geometries=new Set<THREE.BufferGeometry>(),materials=new Set<THREE.Material>(),textures=new Set<THREE.Texture>();
    const keepMaterial=(material:THREE.Material)=>{
      materials.add(material);
      for(const value of Object.values(material))if(value instanceof THREE.Texture)textures.add(value);
    };
    scene.traverse(object=>{
      if(object instanceof THREE.Mesh||object instanceof THREE.Points||object instanceof THREE.Line){
        geometries.add(object.geometry);
        for(const material of Array.isArray(object.material)?object.material:[object.material])keepMaterial(material);
      }
      if(object instanceof THREE.Sprite)keepMaterial(object.material);
      if(object instanceof THREE.Mesh){
        if(object.customDepthMaterial)keepMaterial(object.customDepthMaterial);
        if(object.customDistanceMaterial)keepMaterial(object.customDistanceMaterial);
      }
    });
    if(scene.background instanceof THREE.Texture)textures.add(scene.background);
    if(scene.environment)textures.add(scene.environment);
    geometries.forEach(geometry=>geometry.dispose());
    materials.forEach(material=>material.dispose());textures.forEach(texture=>texture.dispose());
    scene.clear();
    return {geometries:geometries.size,materials:materials.size,textures:textures.size};
  };
  return {scene,hits,occluders,setHovered,animate,getCreaturePosition,getCreatureBounds,getCreatureDiagnostics,
    /** Selection reaction for a project key (or 'submarine'); a no-op in classic motion. */
    react,
    /** Shy drift on (free camera) or frozen (glides, card views). */
    setShy:(on:boolean)=>{shyEnabled=on;},
    setQuality:(value:'low'|'medium'|'high')=>{quality=value;},
    traceMotion:(on:boolean)=>{motionTrace=on?(motionTrace??new Map()):null;return motionTrace;},
    setRouteClearance:(fn:((holder:THREE.Group,radius:number,settled?:boolean)=>void)|null)=>{routeClearance=fn;},
    dispose};
}



