import * as THREE from 'three/webgpu';
import { abs, attribute, clamp, cos, diffuseColor, float, instancedBufferAttribute, materialEmissive, max, mix, modelWorldMatrix, normalWorld, positionGeometry, positionLocal, positionWorld, pow, sin, smoothstep, uniform, vec3, vec4, vertexColor } from 'three/tsl';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { mergeVertices, toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';
import type { MeshBVH } from 'three-mesh-bvh';
import { accelerateTerrain } from './reef-raycast';
import { clusterCoralColour, clusterIslandCoral, detailSand, dressSurroundings, recolourIslandRock, recolourSeabed, pass2Requested, sceneDressingRequested, varyIslandGreens, weatherWreck } from './reef-dressing';
import { atmoClassic, atmosphereDisabled } from './reef-atmosphere';
import { nightCaustic, nightSelfGlow, nightTipGlow, vegetationBend } from './reef-night';

/**
 * Swaps only the central rock island (and the sand under it) for the Blender-made reef
 * in models/reef_scene_no_sub.glb. Water colour, fog, lights, background reefs, the original
 * wreck and every creature stay exactly as they are. `?rock=classic` keeps the old island;
 * a missing file also falls back to it.
 */
export const reefRockRequested = () => new URLSearchParams(location.search).get('rock') !== 'classic';

/**
 * Reef polish (sway in the current, caustics, coral gradients, anemones and scallops).
 * `?reefv=classic` turns all of it off for A/B comparison.
 */
export const reefPolishRequested = () => new URLSearchParams(location.search).get('reefv') !== 'classic';
const POLISH = reefPolishRequested();
/** Round-3 scene dressing (reef-dressing.ts); `?scene=classic` keeps the previous dressing. */
const SCENE = sceneDressingRequested();
/** Round 3b second pass (`?p2=classic` keeps round 3a). */
const SCENE_P2 = SCENE && pass2Requested();
/** The app's swim time (stops while paused, in calm mode and with reduced motion), mirrored from world.animate. */
const reefTime = uniform(0);
/** Same caustic strength per quality level as the old reef surfaces in reef-environment.ts. */
const causticStrength = uniform(1.35);
const CAUSTIC_BY_QUALITY = { low: 0, medium: 1.2, high: 1.35 } as const;
type TslNode = ReturnType<typeof float>;

/** The old reef's caustic pattern (reef-environment.ts), on the same clock, so old and new surfaces match. */
function causticLayer(scale: number, speed: number, offset: number, sharp: number) {
  const p = positionWorld.xz.mul(scale).add(offset);
  const t = reefTime.mul(speed);
  const wave = sin(p.x.add(sin(p.y.mul(1.37).add(t)).mul(1.1)).sub(t))
    .add(sin(p.y.mul(1.23).add(sin(p.x.mul(.81).sub(t)).mul(1.05)).add(t.mul(.74))));
  return pow(max(0, float(1).sub(abs(wave).mul(sharp))), 4);
}
/**
 * Round 3b: the island, its sand pad and the dressing use the floor's two-layer caustic network (same
 * scales, speeds and clock as reef-environment.ts), so the reef is lit as strongly as the sand around it.
 */
const CAUSTIC_MATCH = SCENE_P2 && !atmoClassic && !atmosphereDisabled;
function causticGlow(amount: number) {
  const light = CAUSTIC_MATCH
    ? (() => { const broad = causticLayer(.43, .19, 0, 1.6), fine = causticLayer(.64, .26, 17.3, 2); return broad.mul(.72).add(fine.mul(.26)).add(broad.mul(fine).mul(1.1)); })()
    : causticLayer(.43, .19, 0, 1.8);
  const upward = max(0, normalWorld.y);
  // The island's tops stand 20-35 units up: under the round-3b match they keep most of their caustics.
  const depth = CAUSTIC_MATCH ? float(1).sub(smoothstep(0, 70, positionWorld.y).mul(.55)) : float(1).sub(smoothstep(0, 42, positionWorld.y));
  return diffuseColor.rgb.mul(light).mul(upward).mul(depth).mul(amount).mul(causticStrength).mul(nightCaustic);
}

/**
 * Unit sway of the current in world X/Z at a piece rooted at (bx, bz): a slow travelling swell plus a
 * small second harmonic. Callers scale it by height above the piece's base, so bases never move.
 */
function currentSway(bx: TslNode, bz: TslNode) {
  const phase = reefTime.mul(.62).sub(bx.mul(.11)).sub(bz.mul(.07));
  return vec3(
    sin(phase).add(sin(phase.mul(2.13).add(bz.mul(.35))).mul(.28)),
    0,
    cos(phase.mul(.77).add(bx.mul(.23))).mul(.55));
}

/** Caustic amount per reef piece, as in reef-environment.ts (stone .048, sand .065, coral .035, leaf .024). */
const causticFor = (name: string) => CAUSTIC_MATCH
  ? (/^seabed/.test(name) ? .085 : SOLID_NAME.test(name) ? .2 : /^pebbles/.test(name) ? .1 : /^moss/.test(name) ? .13 : /^coral/.test(name) ? .04 : /^seagrass/.test(name) ? .03 : 0)
  : /^seabed/.test(name) ? .065 : SOLID_NAME.test(name) ? .048
  : /^pebbles/.test(name) ? .045 : /^moss/.test(name) ? .04 : /^coral/.test(name) ? .035 : /^seagrass/.test(name) ? .024 : 0;
const SOLID_NAME = /^(peak|ledge|plinth|stone|outcrop)/;

const REEF_URL = `${import.meta.env.BASE_URL}models/reef_scene_no_sub.glb`;
/** Blender metres → site units (the Blender reef is ~22 m across; the old island spans ~75 units). */
const REEF_SCALE = 3.4;
/** Pieces of the Blender scene that are not part of the rock and sand. */
const SKIP = /^(wreck_|beam_|motes|Haze|PreviewCam|StyleCam|Key|Fill|Rim|Sun|TopSpot|sub_)/;
/** Old procedural pieces the new reef and wreck replace (hidden, never deleted). */
const REPLACED = ['island', 'rear-sea-fan-gardens'];
/** Solid shapes that block pointer picks and that creatures are kept above. */
const SOLID = /^(peak|ledge|plinth|stone|outcrop)/;
/** Gentle self-glow per Blender material, multiplied by the vertex colour. */
const GLOW: Record<string, number> = { ReefCoral: .3, ReefGrass: .12, ReefMoss: .04 };

function vertexColourMaterial(source: THREE.Material, glow: number, caustic = 0) {
  const material = new THREE.MeshStandardNodeMaterial({
    vertexColors: true, roughness: .8, metalness: 0, side: source.side ?? THREE.FrontSide,
    name: `reef-rock-${source.name || 'surface'}`,
  });
  // Gentle self-glow: emissive += vertex colour × strength (was an onBeforeCompile hook).
  let emissive: TslNode = materialEmissive;
  if (glow > 0) emissive = emissive.add(vertexColor().rgb.mul(uniform(glow)).mul(nightSelfGlow));
  if (POLISH && caustic > 0) emissive = emissive.add(causticGlow(caustic));
  if (emissive !== materialEmissive) material.emissiveNode = emissive;
  return material;
}

export type ReefRockHooks = {
  setRouteClearance?: (fn: ((holder: THREE.Group, radius: number, settled?: boolean) => void) | null) => void;
  /** Wrapped (not replaced) so the reef's sway and caustics follow the app's own paused/calm-aware time. */
  animate?: (elapsed: number, frameDelta?: number) => void;
  setQuality?: (value: 'low' | 'medium' | 'high') => void;
};

// ---- perf (round 5 #41): the reef GLB and the coral kit start downloading as soon as the creature models
// finish (main.ts calls prefetchReefRock before building the aquarium), so the network stays busy while the
// aquarium is built on the CPU. Both files are fetched once; if a fetch fails the loader retries on its own.
const prefetched = new Map<string, Promise<ArrayBuffer | null>>();
function prefetchModel(url: string) {
  let request = prefetched.get(url);
  if (!request) prefetched.set(url, request = fetch(url).then(r => r.ok ? r.arrayBuffer() : null).catch(() => null));
  return request;
}
export function prefetchReefRock() { if (reefRockRequested()) { void prefetchModel(REEF_URL); void prefetchModel(CORAL_KIT_URL); } }
async function loadModel(loader: GLTFLoader, url: string) {
  const bytes = await prefetchModel(url);
  return bytes ? loader.parseAsync(bytes, url.slice(0, url.lastIndexOf('/') + 1)) : loader.loadAsync(url);
}

export async function applyReefRock(scene: THREE.Scene, occluders: THREE.Object3D[], hooks?: ReefRockHooks) {
  const kitLoading = loadCoralKit();
  let gltf;
  try { gltf = await loadModel(new GLTFLoader().setMeshoptDecoder(MeshoptDecoder), REEF_URL); }
  catch (error) { console.warn(`New reef rock unavailable (${REEF_URL}); keeping the original island.`, error); return null; }

  const root = gltf.scene; root.name = 'reef-rock';
  root.scale.setScalar(REEF_SCALE);
  const solids: THREE.Mesh[] = [];
  const skipped: THREE.Object3D[] = [];
  const corals: THREE.Mesh[] = [];
  let blenderGround: THREE.Mesh | null = null;
  root.traverse(object => {
    if (SKIP.test(object.name)) { skipped.push(object); return; }
    const mesh = object as THREE.Mesh;
    if (!mesh.isMesh) return;
    // Some Blender meshes export a blank COLOR_0 and their real colours as COLOR_1.
    const realColour = mesh.geometry.getAttribute('color_1');
    if (realColour) { mesh.geometry.setAttribute('color', realColour); mesh.geometry.deleteAttribute('color_1'); }
    if (mesh.geometry.getAttribute('color')) {
      const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      const next = materials.map(m => vertexColourMaterial(m, GLOW[m.name.replace(/\.\d+$/, '')] ?? 0, causticFor(mesh.name)));
      materials.forEach(m => m.dispose());
      mesh.material = Array.isArray(mesh.material) ? next : next[0];
    }
    if (SOLID.test(mesh.name)) solids.push(mesh);
    if (/^coral/.test(mesh.name)) corals.push(mesh);
    if (/^seabed/.test(mesh.name)) blenderGround = mesh;
  });
  corals.forEach(rebuildFlatCoral);
  skipped.forEach(object => object.removeFromParent());

  for (const name of REPLACED) {
    const old = scene.getObjectByName(name);
    if (!old) continue;
    old.visible = false;
    old.traverse(child => { const i = occluders.indexOf(child); if (i >= 0) occluders.splice(i, 1); });
  }
  scene.add(root); root.updateMatrixWorld(true);
  // The Blender sand is only a height reference: the site's own sand is shaped to it, then it is dropped.
  // The Blender sand becomes a fine sand pad under the reef, in the site's own sand colours.
  const groundRef = blenderGround as THREE.Mesh | null;
  // Every surface used for placement checks gets a fresh spatial index (BVH), rebuilt when it changes.
  const seabedMesh = () => scene.getObjectByName('seabed') as THREE.Mesh | undefined;
  solids.forEach(accelerateTerrain);
  [seabedMesh(), groundRef].forEach(freshBVH);
  settleOnSeabed(scene, root, groundRef, solids);
  restyleSurroundings(scene);
  if (SCENE) recolourSeabed(scene);
  freshBVH(seabedMesh());
  if (groundRef) { blendSandPad(scene, groundRef); freshBVH(groundRef); }
  const softParts = () => { const list: THREE.Mesh[] = []; root.traverse(o => { const m = o as THREE.Mesh; if (m.isMesh && /^(coral|seagrass|moss|pebbles)/.test(m.name)) list.push(m); }); return list; };
  softParts().forEach(freshBVH);
  groundCoralFans(root, [...solids, ...(groundRef ? [groundRef] : [])], scene);
  for (const name of ['shipwreck', 'treasure-chest', 'wreck-anchor', 'wreck-anchor-chain', 'fallen-wreck-timbers']) {
    const prop = scene.getObjectByName(name); if (prop) styleLikeRock(prop);
  }
  if (SCENE) weatherWreck(scene);
  freshBVH(scene.getObjectByName('wreck-hull') as THREE.Mesh | undefined);
  cleanUpOverlaps(scene, root, solids);
  if (SCENE) {
    const dressStart = performance.now();
    recolourIslandRock(solids, [groundRef, seabedMesh()].filter((m): m is THREE.Mesh => !!m), freshBVH);
    varyIslandGreens(root); clusterIslandCoral(root);
    root.userData.sceneDressMs = { island: Math.round(performance.now() - dressStart) };
  }
  softParts().forEach(freshBVH);
  occluders.push(...solids);
  // Creature routes were tuned for the old mountain; lift any body that would clip the rocks, coral or seagrass.
  // The flattened coral pieces become proper 3D corals from the Forma-built kit (spikes stay as a fallback).
  const kit = await kitLoading;
  if (kit) placeKitCoral(root, kit, scene);
  if (POLISH) {
    // Seagrass bends most, the reef's own soft coral a little; moss, rock and sand stay still.
    const swayStart = performance.now();
    root.traverse(o => {
      const m = o as THREE.Mesh;
      if (!m.isMesh || !m.visible) return;
      if (/^seagrass/.test(m.name)) addMeshSway(m, .16, .45, solids);
      else if (/^coral/.test(m.name) && !/branches/.test(m.name)) addMeshSway(m, .05, .12);
    });
    root.userData.reefPolishMs = { ...(root.userData.reefPolishMs ?? {}), sway: Math.round(performance.now() - swayStart) };
    const animate = hooks?.animate, setQuality = hooks?.setQuality;
    if (hooks && animate) hooks.animate = (elapsed, frameDelta) => { reefTime.value = elapsed; animate(elapsed, frameDelta); };
    if (hooks && setQuality) hooks.setQuality = value => { causticStrength.value = CAUSTIC_BY_QUALITY[value] ?? 1.35; setQuality(value); };
  }
  const tall: THREE.Mesh[] = [];
  root.traverse(o => { const m = o as THREE.Mesh; if (m.isMesh && m.visible && /^(coral|seagrass|kitcoral)/.test(m.name)) tall.push(m); });
  const reefClearance = routeClearance([...solids, ...tall, ...((root.userData.kitBuriedProxies as THREE.Mesh[] | undefined) ?? [])]);
  let clearance = reefClearance;
  if (SCENE) {
    const dressStart = performance.now();
    detailSand(scene);
    const dress = dressSurroundings(scene, { solids, reef: root, reefTime, sway: POLISH, causticGlow: POLISH ? causticGlow : undefined });
    const extra = dress.clearance;
    // Both fields only ever lift, so applying one after the other keeps each one's guarantee.
    if (extra) clearance = reefClearance ? (holder, radius, settled) => { reefClearance(holder, radius, settled); extra(holder, radius, settled); } : extra;
    const setQuality = hooks?.setQuality;
    if (hooks && setQuality) hooks.setQuality = value => { dress.setQuality(value); setQuality(value); };
    root.userData.sceneDress = { ...dress.stats, ms: Math.round(performance.now() - dressStart) };
  }
  hooks?.setRouteClearance?.(clearance);
  resettleBubbleSources(scene, root, solids);
  dropFloatingDiscoveries(scene, root, solids);
  return { root, solids: solids.length };
}

/**
 * Shells and starfish of the merged 'reef-discoveries' pockets were laid on the original island's sand.
 * Where that island is gone, a piece can be left hovering; each such piece is lowered onto what is now below.
 */
function dropFloatingDiscoveries(scene: THREE.Scene, reef: THREE.Object3D, solids: THREE.Mesh[]) {
  const discoveries = scene.getObjectByName('reef-discoveries');
  if (!discoveries) return;
  scene.updateMatrixWorld(true);
  const ground: THREE.Object3D[] = [...solids];
  for (const name of ['seabed', 'reef-sand-pad']) { const o = scene.getObjectByName(name); if (o?.visible) ground.push(o); }
  reef.traverse(o => { const m = o as THREE.Mesh; if (m.isMesh && m.visible && /^moss/.test(m.name)) ground.push(m); });
  const ray = new THREE.Raycaster() as THREE.Raycaster & { firstHitOnly?: boolean };
  ray.firstHitOnly = true;
  const down = new THREE.Vector3(0, -1, 0), v = new THREE.Vector3(), low = new THREE.Vector3();
  discoveries.children.forEach(object => {
    const mesh = object as THREE.Mesh;
    if (!mesh.isMesh || !mesh.visible || !/shell|starfish/.test(mesh.name)) return;
    const pos = mesh.geometry.getAttribute('position') as THREE.BufferAttribute;
    const toLocal = mesh.matrixWorld.clone().invert();
    let moved = false;
    for (const piece of meshPieces(mesh.geometry).pieces) {
      low.set(0, Infinity, 0);
      for (const i of piece.verts) { v.fromBufferAttribute(pos, i).applyMatrix4(mesh.matrixWorld); if (v.y < low.y) low.copy(v); }
      ray.set(v.copy(low).add(new THREE.Vector3(0, .02, 0)), down);
      const hit = ray.intersectObjects(ground, false)[0];
      const gap = hit ? hit.distance - .02 : 0;
      if (gap < .08 || gap > 2.5) continue;
      for (const i of new Set(piece.verts)) {
        v.fromBufferAttribute(pos, i).applyMatrix4(mesh.matrixWorld); v.y -= gap; v.applyMatrix4(toLocal);
        pos.setXYZ(i, v.x, v.y, v.z);
      }
      moved = true;
    }
    if (moved) { pos.needsUpdate = true; mesh.geometry.computeBoundingSphere(); mesh.geometry.computeBoundingBox(); }
  });
}

/**
 * The atmosphere's bubble streams were placed on the original island, wreck and chest. The new rock
 * replaces the island and the sand under the wreck and chest is reshaped, so each stream is re-seated:
 * vents drop onto the new rock (or its moss) straight below, the chest and wreck streams follow their props.
 */
function resettleBubbleSources(scene: THREE.Scene, reef: THREE.Object3D, solids: THREE.Mesh[]) {
  const atmosphere = scene.getObjectByName('reef-atmosphere');
  const set = atmosphere?.userData.setBubbleSources as ((next: THREE.Vector3[]) => void) | undefined;
  const current = atmosphere?.userData.bubbleSources as number[][] | undefined;
  const kinds = atmosphere?.userData.bubbleKinds as string[] | undefined;
  if (!set || !current || !kinds || kinds.length !== current.length) return;
  scene.updateMatrixWorld(true);
  const surfaces: THREE.Object3D[] = [...solids];
  reef.traverse(o => { const m = o as THREE.Mesh; if (m.isMesh && m.visible && /^moss/.test(m.name)) surfaces.push(m); });
  const ray = new THREE.Raycaster() as THREE.Raycaster & { firstHitOnly?: boolean };
  ray.firstHitOnly = true;
  const down = new THREE.Vector3(0, -1, 0);
  const next = current.map((value, i) => {
    const point = new THREE.Vector3().fromArray(value);
    if (kinds[i] === 'vent') {
      ray.set(new THREE.Vector3(point.x, 80, point.z), down);
      const hit = ray.intersectObjects(surfaces, false)[0];
      if (hit) point.copy(hit.point).y += .1;
    } else {
      const prop = scene.getObjectByName(kinds[i] === 'wreck' ? 'wreck-hull' : 'treasure-chest');
      const box = prop?.visible ? new THREE.Box3().setFromObject(prop) : null;
      if (box && !box.isEmpty()) {
        const centre = box.getCenter(new THREE.Vector3());
        point.set(centre.x, kinds[i] === 'wreck' ? box.min.y + (box.max.y - box.min.y) * .62 : box.max.y - .05, centre.z);
      }
    }
    return point;
  });
  set(next);
}

/** Coarse height field over the new rocks. Creatures are only ever lifted, never pushed down. */
function routeClearance(solids: THREE.Mesh[]) {
  const box = new THREE.Box3();
  solids.forEach(mesh => box.expandByObject(mesh));
  if (box.isEmpty()) return null;
  const cell = 1, margin = 1.2;
  const nx = Math.ceil((box.max.x - box.min.x) / cell) + 1, nz = Math.ceil((box.max.z - box.min.z) / cell) + 1;
  const heights = new Float32Array(nx * nz).fill(box.min.y - 50);
  const ray = new THREE.Raycaster() as THREE.Raycaster & { firstHitOnly?: boolean };
  ray.firstHitOnly = true;
  const origin = new THREE.Vector3(), down = new THREE.Vector3(0, -1, 0);
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
    origin.set(box.min.x + i * cell, box.max.y + 5, box.min.z + j * cell); ray.set(origin, down);
    const hit = ray.intersectObjects(solids, false)[0];
    if (hit) heights[i * nz + j] = hit.point.y;
  }
  const at = (x: number, z: number) => {
    const fx = THREE.MathUtils.clamp((x - box.min.x) / cell, 0, nx - 1), fz = THREE.MathUtils.clamp((z - box.min.z) / cell, 0, nz - 1);
    const i = Math.min(nx - 2, Math.floor(fx)), j = Math.min(nz - 2, Math.floor(fz)), u = fx - i, v = fz - j;
    const h = (a: number, b: number) => heights[a * nz + b];
    // Conservative: the tallest of the surrounding samples, so thin coral branches are never missed.
    void u; void v;
    return Math.max(h(i, j), h(i + 1, j), h(i, j + 1), h(i + 1, j + 1));
  };
  // Default swim motion: a continuous field, so a lift never snaps a body up between frames.
  // Dilating by three cells, then averaging 5x5, keeps every cell at or above the tallest raw
  // sample of its four neighbours, so bilinear reads stay at least as conservative as `at`,
  // while slopes stay gentle. Empty cells and a border pad sit at the lowest surface found,
  // so the field falls away smoothly instead of ending in a cliff at the box edge.
  const classic = new URLSearchParams(location.search).get('swim') === 'classic';
  let LOW = Infinity;
  for (let n = 0; n < heights.length; n++) if (heights[n] > box.min.y - 49) LOW = Math.min(LOW, heights[n]);
  if (!Number.isFinite(LOW)) LOW = box.min.y;
  const PAD = 7, NX = nx + 2 * PAD, NZ = nz + 2 * PAD;
  const grown = new Float32Array(NX * NZ), smoothH = new Float32Array(NX * NZ);
  const raw = (a: number, b: number) => {
    const i = a - PAD, j = b - PAD;
    return i < 0 || j < 0 || i >= nx || j >= nz ? LOW : Math.max(LOW, heights[i * nz + j]);
  };
  const read2 = (field: Float32Array, a: number, b: number) => a < 0 || b < 0 || a >= NX || b >= NZ ? LOW : field[a * NZ + b];
  if (!classic) {
    for (let i = 0; i < NX; i++) for (let j = 0; j < NZ; j++) {
      let m = LOW;
      for (let a = -3; a <= 3; a++) for (let b = -3; b <= 3; b++) m = Math.max(m, raw(i + a, j + b));
      grown[i * NZ + j] = m;
    }
    for (let i = 0; i < NX; i++) for (let j = 0; j < NZ; j++) {
      let sum = 0;
      for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) sum += read2(grown, i + a, j + b);
      smoothH[i * NZ + j] = sum / 25;
    }
  }
  const smoothAt = (x: number, z: number) => {
    const fx = (x - box.min.x) / cell + PAD, fz = (z - box.min.z) / cell + PAD;
    if (fx < 0 || fz < 0 || fx > NX - 1 || fz > NZ - 1) return LOW;
    const i = Math.min(NX - 2, Math.floor(fx)), j = Math.min(NZ - 2, Math.floor(fz)), u = fx - i, v = fz - j;
    const h = (a: number, b: number) => smoothH[a * NZ + b];
    return (h(i, j) * (1 - u) + h(i + 1, j) * u) * (1 - v) + (h(i, j + 1) * (1 - u) + h(i + 1, j + 1) * u) * v;
  };
  return (holder: THREE.Group, radius: number, settled = false) => {
    const p = holder.position;
    if (classic && (p.x < box.min.x - radius || p.x > box.max.x + radius || p.z < box.min.z - radius || p.z > box.max.z + radius)) return;
    const read = classic ? at : smoothAt;
    const top = Math.max(read(p.x, p.z), read(p.x + radius, p.z), read(p.x - radius, p.z), read(p.x, p.z + radius), read(p.x, p.z - radius));
    const minY = top + radius * .85 + margin;
    if (classic || settled) { if (p.y < minY) p.y = minY; return; }
    // Soft floor (C1): eases onto the clearance instead of meeting it with a kink; only ever lifts.
    const k = 1.5, d = p.y - minY;
    if (d < k) p.y = minY + (d > -k ? (d + k) * (d + k) / (4 * k) : 0);
  };
}

/** Lavender of the new rock, mixed faintly into the tops of the background reefs. */
const ROCK_TINT = new THREE.Color('#b9b4e0');

/**
 * Same colours as before, new style: the faceted sea floor and background reefs become smooth
 * surfaces with soft gradients built from their own average colours, matching the new rock.
 */
function restyleSurroundings(scene: THREE.Scene) {
  const seabed = scene.getObjectByName('seabed') as THREE.Mesh | undefined;
  if (seabed?.isMesh) smoothWithProfile(seabed, (p) => Math.hypot(p.x, p.z), 6, 0);
  const reefs = scene.getObjectByName('distant-reefs') as THREE.Mesh | undefined;
  if (reefs?.isMesh) smoothWithProfile(reefs, (p) => p.y, 1.5, .22);
}

/**
 * Rebuilds `mesh` with shared, smoothed normals and per-vertex colour taken from a smoothed
 * profile of its existing colours along `key` (radius for the floor, height for the reefs).
 */
function smoothWithProfile(mesh: THREE.Mesh, key: (p: THREE.Vector3) => number, bucket: number, tintTop: number) {
  const source = mesh.geometry;
  const pos = source.getAttribute('position'), col = source.getAttribute('color');
  if (!pos || !col) return;
  const p = new THREE.Vector3();
  let lo = Infinity, hi = -Infinity;
  for (let i = 0; i < pos.count; i++) { const k = key(p.fromBufferAttribute(pos, i)); lo = Math.min(lo, k); hi = Math.max(hi, k); }
  const n = Math.max(2, Math.ceil((hi - lo) / bucket) + 1);
  const sum = new Float32Array(n * 3), count = new Float32Array(n);
  for (let i = 0; i < pos.count; i++) {
    const b = Math.round((key(p.fromBufferAttribute(pos, i)) - lo) / bucket);
    sum[b * 3] += col.getX(i); sum[b * 3 + 1] += col.getY(i); sum[b * 3 + 2] += col.getZ(i); count[b]++;
  }
  // Fill empty buckets from neighbours, then blur so the gradient has no bands.
  const prof = new Float32Array(n * 3);
  for (let b = 0; b < n; b++) if (count[b]) for (let c = 0; c < 3; c++) prof[b * 3 + c] = sum[b * 3 + c] / count[b];
  for (let b = 0; b < n; b++) if (!count[b]) {
    let a = b, z = b; while (a > 0 && !count[a]) a--; while (z < n - 1 && !count[z]) z++;
    const from = count[a] ? a : z, to = count[z] ? z : a;
    for (let c = 0; c < 3; c++) prof[b * 3 + c] = (prof[from * 3 + c] + prof[to * 3 + c]) / 2;
  }
  for (let pass = 0; pass < 3; pass++) {
    const next = prof.slice();
    for (let b = 1; b < n - 1; b++) for (let c = 0; c < 3; c++) next[b * 3 + c] = (prof[(b - 1) * 3 + c] + 2 * prof[b * 3 + c] + prof[(b + 1) * 3 + c]) / 4;
    prof.set(next);
  }
  const sample = (k: number, out: THREE.Color) => {
    const f = THREE.MathUtils.clamp((k - lo) / bucket, 0, n - 1), b = Math.min(n - 2, Math.floor(f)), u = f - b;
    out.setRGB(prof[b * 3] * (1 - u) + prof[(b + 1) * 3] * u, prof[b * 3 + 1] * (1 - u) + prof[(b + 1) * 3 + 1] * u, prof[b * 3 + 2] * (1 - u) + prof[(b + 1) * 3 + 2] * u);
    if (tintTop > 0) out.lerp(ROCK_TINT, tintTop * THREE.MathUtils.smoothstep(k, lo + (hi - lo) * .35, hi));
    return out;
  };
  // Weld identical positions so normals are shared and shading is smooth.
  const bare = new THREE.BufferGeometry(); bare.setAttribute('position', pos.clone());
  if (source.index) bare.setIndex(source.index.clone());
  const welded = mergeVertices(bare, 1e-3); bare.dispose();
  welded.computeVertexNormals();
  const wp = welded.getAttribute('position');
  const colours = new Float32Array(wp.count * 3), c = new THREE.Color();
  for (let i = 0; i < wp.count; i++) { sample(key(p.fromBufferAttribute(wp, i)), c); colours[i * 3] = c.r; colours[i * 3 + 1] = c.g; colours[i * 3 + 2] = c.b; }
  welded.setAttribute('color', new THREE.BufferAttribute(colours, 3));
  welded.computeBoundingBox(); welded.computeBoundingSphere();
  mesh.geometry = welded; source.dispose();
  const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
  materials.forEach(m => { const sm = m as THREE.MeshStandardMaterial; sm.flatShading = false; sm.roughness = Math.max(sm.roughness ?? .9, .85); sm.needsUpdate = true; });
}

/**
 * The exported coral lost thickness on many thin branches, leaving flat sheets. Each flat piece is
 * replaced with a small faceted 3D coral (tapered branches fanning upward) in the same place and colour.
 */
function rebuildFlatCoral(mesh: THREE.Mesh) {
  const g = mesh.geometry, pos = g.getAttribute('position'), col = g.getAttribute('color');
  if (!pos || !col) return;
  const index = g.index;
  const vi = index ? (k: number) => index.getX(k) : (k: number) => k;
  const triCount = (index ? index.count : pos.count) / 3;
  // Weld by position, then group triangles into connected pieces.
  const weld = new Map<string, number>(), rep = new Int32Array(pos.count);
  for (let i = 0; i < pos.count; i++) {
    const k = `${pos.getX(i).toFixed(4)},${pos.getY(i).toFixed(4)},${pos.getZ(i).toFixed(4)}`;
    let r = weld.get(k); if (r === undefined) { r = i; weld.set(k, i); } rep[i] = r;
  }
  const parent = Int32Array.from({ length: pos.count }, (_, i) => i);
  const find = (a: number) => { while (parent[a] !== a) a = parent[a] = parent[parent[a]]; return a; };
  for (let t = 0; t < triCount; t++) {
    const a = find(rep[vi(3 * t)]); parent[find(rep[vi(3 * t + 1)])] = a; parent[find(rep[vi(3 * t + 2)])] = a;
  }
  const pieces = new Map<number, number[]>();
  for (let t = 0; t < triCount; t++) { const r = find(rep[vi(3 * t)]); let list = pieces.get(r); if (!list) pieces.set(r, list = []); list.push(t); }

  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), n = new THREE.Vector3(), n0 = new THREE.Vector3();
  const keep: number[] = [];
  const flat: number[][] = [];
  for (const tris of pieces.values()) {
    let planar = true, first = true;
    for (const t of tris) {
      a.fromBufferAttribute(pos, vi(3 * t)); b.fromBufferAttribute(pos, vi(3 * t + 1)); c.fromBufferAttribute(pos, vi(3 * t + 2));
      n.subVectors(b, a).cross(c.sub(a));
      if (n.lengthSq() < 1e-14) continue;
      n.normalize();
      if (first) { n0.copy(n); first = false; } else if (Math.abs(n.dot(n0)) < .97) { planar = false; break; }
    }
    if (planar) flat.push(tris); else keep.push(...tris);
  }
  if (!flat.length) return;

  // Keep the real 3D coral as it was.
  const kept = new Uint32Array(keep.length * 3);
  keep.forEach((t, i) => { kept[i * 3] = vi(3 * t); kept[i * 3 + 1] = vi(3 * t + 1); kept[i * 3 + 2] = vi(3 * t + 2); });
  g.setIndex(new THREE.BufferAttribute(kept, 1));
  g.computeBoundingSphere();

  // Build faceted replacements: one tapered branch fan per flat piece.
  const up = new THREE.Vector3(0, 1, 0).applyQuaternion(mesh.quaternion.clone().invert()).normalize();
  const out: number[] = [], outCol: number[] = [];
  const colour = new THREE.Color(), tip = new THREE.Color(), white = new THREE.Color(1, 1, 1);
  const min = new THREE.Vector3(), max = new THREE.Vector3(), centre = new THREE.Vector3(), base = new THREE.Vector3();
  const side = new THREE.Vector3(), other = new THREE.Vector3(), dir = new THREE.Vector3(), p = new THREE.Vector3();
  let seed = 1;
  const rand = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const ring = (centreAt: THREE.Vector3, axis: THREE.Vector3, radius: number, sides: number, twist: number) => {
    const u = new THREE.Vector3().crossVectors(axis, Math.abs(axis.y) < .9 ? up : new THREE.Vector3(1, 0, 0)).normalize();
    const v = new THREE.Vector3().crossVectors(axis, u);
    return Array.from({ length: sides }, (_, k) => {
      const ang = twist + k / sides * Math.PI * 2;
      return centreAt.clone().addScaledVector(u, Math.cos(ang) * radius).addScaledVector(v, Math.sin(ang) * radius);
    });
  };
  const tri = (x: THREE.Vector3, y: THREE.Vector3, z: THREE.Vector3, cx: THREE.Color, cy: THREE.Color, cz: THREE.Color) => {
    out.push(x.x, x.y, x.z, y.x, y.y, y.z, z.x, z.y, z.z);
    outCol.push(cx.r, cx.g, cx.b, cy.r, cy.g, cy.b, cz.r, cz.g, cz.b);
  };
  const fans: CoralFan[] = [];
  for (const tris of flat) {
    const fanStart = out.length / 3;
    min.set(Infinity, Infinity, Infinity); max.set(-Infinity, -Infinity, -Infinity); centre.set(0, 0, 0); colour.setRGB(0, 0, 0);
    let count = 0, lowest = Infinity;
    for (const t of tris) for (let k = 0; k < 3; k++) {
      const i = vi(3 * t + k); p.fromBufferAttribute(pos, i);
      min.min(p); max.max(p); centre.add(p); count++;
      colour.r += col.getX(i); colour.g += col.getY(i); colour.b += col.getZ(i);
      const h = p.dot(up); if (h < lowest) { lowest = h; base.copy(p); }
    }
    centre.divideScalar(count); colour.multiplyScalar(1 / count);
    const size = max.distanceTo(min);
    if (size < 1e-4) continue;
    seed = 1 + Math.floor(Math.abs(centre.x * 9301 + centre.z * 49297 + centre.y * 233)) % 2147483646;
    // Grow from the lowest point of the old sheet, a little toward its centre so it stays rooted.
    base.lerp(centre, .25).addScaledVector(up, -size * .04);
    side.subVectors(centre, base); side.addScaledVector(up, -side.dot(up));
    if (side.lengthSq() < 1e-8) side.set(1, 0, 0).addScaledVector(up, -up.x);
    side.normalize(); other.crossVectors(up, side).normalize();
    tip.copy(colour).lerp(white, .28);
    const branches = Math.min(6, 3 + Math.floor(size / .35));
    const height = THREE.MathUtils.clamp(size * .8, .12, 1.4);
    const radius = THREE.MathUtils.clamp(size * .07, .02, .11);
    for (let j = 0; j < branches; j++) {
      const spread = branches === 1 ? 0 : (j / (branches - 1)) * 2 - 1;
      dir.copy(up).addScaledVector(side, spread * .55).addScaledVector(other, (rand() - .5) * .5).normalize();
      const len = height * (.65 + rand() * .35) * (1 - Math.abs(spread) * .2);
      const r0 = radius * (.8 + rand() * .4), sides = 5, twist = rand() * Math.PI;
      const mid = base.clone().addScaledVector(dir, len * .55);
      const dir2 = dir.clone().addScaledVector(side, spread * .25).addScaledVector(up, .15).normalize();
      const top = mid.clone().addScaledVector(dir2, len * .45);
      const r0s = ring(base, dir, r0, sides, twist), r1s = ring(mid, dir, r0 * .7, sides, twist + .3), r2s = ring(top, dir2, r0 * .38, sides, twist + .6);
      const midCol = colour.clone().lerp(tip, .5);
      for (let k = 0; k < sides; k++) {
        const k2 = (k + 1) % sides;
        tri(r0s[k], r0s[k2], r1s[k2], colour, colour, midCol); tri(r0s[k], r1s[k2], r1s[k], colour, midCol, midCol);
        tri(r1s[k], r1s[k2], r2s[k2], midCol, midCol, tip); tri(r1s[k], r2s[k2], r2s[k], midCol, tip, tip);
        tri(r2s[k], r2s[k2], top.clone().addScaledVector(dir2, r0 * .5), tip, tip, tip);
      }
    }
    if (out.length / 3 > fanStart) fans.push({ start: fanStart, end: out.length / 3, base: base.clone(), colour: colour.clone(), size });
  }
  if (!out.length) return;
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(out, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(outCol, 3));
  geometry.computeVertexNormals();
  const source = (Array.isArray(mesh.material) ? mesh.material[0] : mesh.material) as THREE.MeshStandardMaterial;
  const material = source.clone(); material.flatShading = true; material.side = THREE.FrontSide;
  // clone() keeps the glow emissiveNode of the source material.
  const branches = new THREE.Mesh(geometry, material);
  branches.name = `${mesh.name}-branches`;
  branches.userData.fans = fans;
  mesh.add(branches);
}

/**
 * Makes the new reef sit on the site's sand with no gaps: where reef pieces touch the ground, the sand
 * takes the height of the Blender sand they were built on, blending back to the original terrain around
 * them. Props resting on the sand (wreck, chest, seagrass, shells) move with the ground under them, and
 * old island decorations that would now sit inside or above the new rock are hidden.
 */
function settleOnSeabed(scene: THREE.Scene, reef: THREE.Object3D, groundRef: THREE.Mesh | null, solids: THREE.Mesh[]) {
  const seabed = scene.getObjectByName('seabed') as THREE.Mesh | undefined;
  if (!seabed?.isMesh || !groundRef) return;
  scene.updateMatrixWorld(true);
  const ray = new THREE.Raycaster(), down = new THREE.Vector3(0, -1, 0), from = new THREE.Vector3();
  const heightOn = (target: THREE.Object3D | THREE.Object3D[], x: number, z: number) => {
    ray.set(from.set(x, 200, z), down);
    const hit = (Array.isArray(target) ? ray.intersectObjects(target, false) : ray.intersectObject(target, false))[0];
    return hit ? hit.point.y : null;
  };
  // Where the reef touches the ground: low vertices of every reef piece except the sand itself.
  const cell = 3, marks = new Set<string>(), v = new THREE.Vector3(), centres: [number, number][] = [];
  reef.traverse(object => {
    const mesh = object as THREE.Mesh;
    if (!mesh.isMesh || mesh === groundRef) return;
    const p = mesh.geometry.getAttribute('position'), step = Math.max(1, Math.floor(p.count / 4000));
    for (let i = 0; i < p.count; i += step) {
      v.fromBufferAttribute(p, i).applyMatrix4(mesh.matrixWorld);
      if (v.y > 3) continue;
      const k = `${Math.round(v.x / cell)},${Math.round(v.z / cell)}`;
      if (!marks.has(k)) { marks.add(k); centres.push([Math.round(v.x / cell) * cell, Math.round(v.z / cell) * cell]); }
    }
  });
  // The site's sand is kept just under the pad so the pad always shows on top.
  const below = .35;
  const reach = (x: number, z: number) => {
    let best = Infinity;
    for (const [cx, cz] of centres) { const d = (cx - x) ** 2 + (cz - z) ** 2; if (d < best) best = d; }
    return 1 - THREE.MathUtils.smoothstep(Math.sqrt(best), 4, 16);
  };

  // Props on the sand: remember the ground under them before it changes.
  const discoveries = scene.getObjectByName('reef-discoveries');
  const props: { object: THREE.Object3D; x: number; z: number; before: number }[] = [];
  const merged: THREE.Mesh[] = [];
  const consider = (object: THREE.Object3D) => {
    if (!object.visible) return;
    const mesh = object as THREE.Mesh;
    if (mesh.isMesh && mesh.position.lengthSq() < 1e-6 && object.parent === discoveries) { merged.push(mesh); return; }
    const box = new THREE.Box3().setFromObject(object), c = box.getCenter(new THREE.Vector3());
    const before = heightOn(seabed, c.x, c.z);
    if (before === null) return;
    // Anything the new rock now covers is hidden rather than left inside or above it.
    if (heightOn(solids, c.x, c.z) !== null && object.name !== 'shipwreck') { object.visible = false; return; }
    props.push({ object, x: c.x, z: c.z, before });
  };
  discoveries?.children.forEach(consider);
  ['shipwreck', 'treasure-chest'].forEach(name => { const o = scene.getObjectByName(name); if (o) consider(o); });
  const mergedBefore = merged.map(mesh => {
    const p = mesh.geometry.getAttribute('position'), heights = new Float32Array(p.count);
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(mesh.matrixWorld); heights[i] = heightOn(seabed, v.x, v.z) ?? NaN; }
    return heights;
  });

  // Reshape the sand.
  const pos = seabed.geometry.getAttribute('position') as THREE.BufferAttribute;
  const toWorld = seabed.matrixWorld, toLocal = seabed.matrixWorld.clone().invert();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i).applyMatrix4(toWorld);
    const w = reach(v.x, v.z);
    if (w <= 0) continue;
    const target = heightOn(groundRef, v.x, v.z);
    if (target === null) continue;
    v.y += (target - below - v.y) * w;
    v.applyMatrix4(toLocal); pos.setXYZ(i, v.x, v.y, v.z);
  }
  pos.needsUpdate = true;
  seabed.geometry.computeBoundingBox(); seabed.geometry.computeBoundingSphere();
  freshBVH(seabed);
  scene.updateMatrixWorld(true);

  // Move props with the ground under them.
  const groundNow = (x: number, z: number) => {
    const a = heightOn(seabed, x, z), b = heightOn(groundRef, x, z);
    return a === null ? b : b === null ? a : Math.max(a, b);
  };
  for (const prop of props) {
    const after = groundNow(prop.x, prop.z);
    if (after === null) continue;
    prop.object.position.y += after - prop.before;
  }
  merged.forEach((mesh, m) => {
    const p = mesh.geometry.getAttribute('position') as THREE.BufferAttribute, inverse = mesh.matrixWorld.clone().invert();
    for (let i = 0; i < p.count; i++) {
      const before = mergedBefore[m][i]; if (Number.isNaN(before)) continue;
      v.fromBufferAttribute(p, i).applyMatrix4(mesh.matrixWorld);
      const after = groundNow(v.x, v.z); if (after === null) continue;
      v.y += after - before; v.applyMatrix4(inverse); p.setXYZ(i, v.x, v.y, v.z);
    }
    p.needsUpdate = true; mesh.geometry.computeBoundingSphere();
  });
}

/** The original wreck and its props, re-shaded to match the rock: soft creased normals, gentler colour. */
function styleLikeRock(root: THREE.Object3D) {
  root.traverse(object => {
    const mesh = object as THREE.Mesh;
    if (!mesh.isMesh) return;
    const geometry = toCreasedNormals(mesh.geometry, THREE.MathUtils.degToRad(40));
    const col = geometry.getAttribute('color');
    if (col) {
      const c = new THREE.Color();
      for (let i = 0; i < col.count; i++) {
        c.setRGB(col.getX(i), col.getY(i), col.getZ(i)).lerp(ROCK_TINT, .14).multiplyScalar(1.06);
        col.setXYZ(i, c.r, c.g, c.b);
      }
      col.needsUpdate = true;
    }
    if (geometry !== mesh.geometry) { mesh.geometry.dispose(); mesh.geometry = geometry; }
    (Array.isArray(mesh.material) ? mesh.material : [mesh.material]).forEach(m => {
      const sm = m as THREE.MeshStandardMaterial; sm.flatShading = false; sm.needsUpdate = true;
    });
  });
}

/**
 * Turns the Blender sand into a seamless pad: same colours as the site's sand at each radius, smooth
 * shading, and edges that sink just under the surrounding sea floor so no rim or seam shows.
 */
function blendSandPad(scene: THREE.Scene, pad: THREE.Mesh) {
  const seabed = scene.getObjectByName('seabed') as THREE.Mesh | undefined;
  if (!seabed?.isMesh) { pad.visible = false; return; }
  scene.updateMatrixWorld(true);
  // Radial colour profile of the (already restyled) site sand.
  const sp = seabed.geometry.getAttribute('position'), sc = seabed.geometry.getAttribute('color');
  const bucket = 3, n = 40, sum = new Float32Array(n * 3), count = new Float32Array(n), v = new THREE.Vector3();
  for (let i = 0; i < sp.count; i++) {
    v.fromBufferAttribute(sp, i).applyMatrix4(seabed.matrixWorld);
    const b = Math.round(Math.hypot(v.x, v.z) / bucket); if (b >= n) continue;
    sum[b * 3] += sc.getX(i); sum[b * 3 + 1] += sc.getY(i); sum[b * 3 + 2] += sc.getZ(i); count[b]++;
  }
  let last = [sc.getX(0), sc.getY(0), sc.getZ(0)];
  const prof: number[][] = [];
  for (let b = 0; b < n; b++) { if (count[b]) last = [sum[b * 3] / count[b], sum[b * 3 + 1] / count[b], sum[b * 3 + 2] / count[b]]; prof.push(last); }
  for (let b = n - 2; b >= 0; b--) if (!count[b] && count[b + 1]) prof[b] = prof[b + 1];
  const colourAt = (r: number, out: THREE.Color) => {
    const f = THREE.MathUtils.clamp(r / bucket, 0, n - 1), b = Math.min(n - 2, Math.floor(f)), u = f - b;
    return out.setRGB(prof[b][0] * (1 - u) + prof[b + 1][0] * u, prof[b][1] * (1 - u) + prof[b + 1][1] * u, prof[b][2] * (1 - u) + prof[b + 1][2] * u);
  };
  const ray = new THREE.Raycaster(), down = new THREE.Vector3(0, -1, 0), from = new THREE.Vector3();
  const bare = new THREE.BufferGeometry(); bare.setAttribute('position', pad.geometry.getAttribute('position').clone());
  if (pad.geometry.index) bare.setIndex(pad.geometry.index.clone());
  const geometry = mergeVertices(bare, 1e-4); bare.dispose();
  const pos = geometry.getAttribute('position') as THREE.BufferAttribute;
  const colours = new Float32Array(pos.count * 3), c = new THREE.Color();
  const toLocal = pad.matrixWorld.clone().invert();
  let half = 0;
  for (let i = 0; i < pos.count; i++) { v.fromBufferAttribute(pos, i).applyMatrix4(pad.matrixWorld); half = Math.max(half, Math.abs(v.x), Math.abs(v.z)); }
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i).applyMatrix4(pad.matrixWorld);
    const edge = half - Math.max(Math.abs(v.x), Math.abs(v.z));
    const t = 1 - THREE.MathUtils.smoothstep(edge, 2, 18);
    if (t > 0) {
      ray.set(from.set(v.x, 200, v.z), down);
      const hit = ray.intersectObject(seabed, false)[0];
      if (hit) v.y += (hit.point.y - .5 - v.y) * t;
    }
    colourAt(Math.hypot(v.x, v.z), c);
    colours[i * 3] = c.r; colours[i * 3 + 1] = c.g; colours[i * 3 + 2] = c.b;
    v.applyMatrix4(toLocal); pos.setXYZ(i, v.x, v.y, v.z);
  }
  geometry.setAttribute('color', new THREE.BufferAttribute(colours, 3));
  geometry.computeVertexNormals(); geometry.computeBoundingBox(); geometry.computeBoundingSphere();
  pad.geometry.dispose(); pad.geometry = geometry;
  const material = (Array.isArray(pad.material) ? pad.material[0] : pad.material) as THREE.MeshStandardMaterial;
  const seabedMaterial = (Array.isArray(seabed.material) ? seabed.material[0] : seabed.material) as THREE.MeshStandardMaterial;
  material.roughness = seabedMaterial.roughness ?? .9; material.metalness = 0; material.flatShading = false;
  material.polygonOffset = true; material.polygonOffsetFactor = -1; material.polygonOffsetUnits = -1;
  material.needsUpdate = true;
  pad.name = 'reef-sand-pad'; pad.visible = true;
}

/** Drops every rebuilt coral fan straight down until its base rests on rock, moss, sand or real coral. */
function groundCoralFans(reef: THREE.Object3D, ground: THREE.Object3D[], scene: THREE.Scene) {
  scene.updateMatrixWorld(true);
  const targets = [...ground];
  const seabed = scene.getObjectByName('seabed'); if (seabed) targets.push(seabed);
  reef.traverse(o => { const m = o as THREE.Mesh; if (m.isMesh && /^(moss|coral)/.test(m.name) && !/branches/.test(m.name)) targets.push(m); });
  const ray = new THREE.Raycaster(), down = new THREE.Vector3(0, -1, 0), world = new THREE.Vector3(), local = new THREE.Vector3();
  reef.traverse(object => {
    const mesh = object as THREE.Mesh;
    const fans = mesh.userData?.fans as CoralFan[] | undefined;
    if (!mesh.isMesh || !fans) return;
    const pos = mesh.geometry.getAttribute('position') as THREE.BufferAttribute;
    const inverse = mesh.matrixWorld.clone().invert();
    for (const fan of fans) {
      world.copy(fan.base).applyMatrix4(mesh.matrixWorld);
      ray.set(world.clone().add(new THREE.Vector3(0, 3, 0)), down);
      const hit = ray.intersectObjects(targets, false)[0];
      if (!hit) continue;
      const drop = world.y - hit.point.y;
      if (drop <= .05) continue;
      // Convert a world-space drop into this mesh's local space and move the whole fan.
      local.set(0, -drop, 0).add(world).applyMatrix4(inverse).sub(fan.base);
      for (let i = fan.start; i < fan.end; i++) pos.setXYZ(i, pos.getX(i) + local.x, pos.getY(i) + local.y, pos.getZ(i) + local.z);
      fan.base.add(local);
    }
    pos.needsUpdate = true;
    mesh.geometry.computeBoundingSphere(); mesh.geometry.computeBoundingBox();
  });
}

/** Connected pieces of a mesh (vertices welded by position): vertex lists and triangle lists. */
function meshPieces(geometry: THREE.BufferGeometry) {
  const pos = geometry.getAttribute('position'), index = geometry.index;
  const vi = index ? (k: number) => index.getX(k) : (k: number) => k;
  const triCount = (index ? index.count : pos.count) / 3;
  const weld = new Map<string, number>(), rep = new Int32Array(pos.count);
  for (let i = 0; i < pos.count; i++) {
    const k = `${pos.getX(i).toFixed(4)},${pos.getY(i).toFixed(4)},${pos.getZ(i).toFixed(4)}`;
    let r = weld.get(k); if (r === undefined) { r = i; weld.set(k, i); } rep[i] = r;
  }
  const parent = Int32Array.from({ length: pos.count }, (_, i) => i);
  const find = (a: number) => { while (parent[a] !== a) a = parent[a] = parent[parent[a]]; return a; };
  for (let t = 0; t < triCount; t++) { const a = find(rep[vi(3 * t)]); parent[find(rep[vi(3 * t + 1)])] = a; parent[find(rep[vi(3 * t + 2)])] = a; }
  const pieces = new Map<number, { verts: number[]; tris: number[] }>();
  for (let t = 0; t < triCount; t++) {
    const r = find(rep[vi(3 * t)]); let piece = pieces.get(r);
    if (!piece) pieces.set(r, piece = { verts: [], tris: [] });
    piece.tris.push(t); piece.verts.push(vi(3 * t), vi(3 * t + 1), vi(3 * t + 2));
  }
  return { pieces: [...pieces.values()], vi };
}

/** Drops whole pieces (e.g. single grass blades) from a mesh by rebuilding its triangle list. */
function dropPieces(mesh: THREE.Mesh, drop: (verts: number[]) => boolean) {
  const { pieces, vi } = meshPieces(mesh.geometry);
  const keep: number[] = [];
  let dropped = 0;
  for (const piece of pieces) {
    if (drop(piece.verts)) { dropped++; continue; }
    for (const t of piece.tris) keep.push(vi(3 * t), vi(3 * t + 1), vi(3 * t + 2));
  }
  if (dropped) { mesh.geometry.setIndex(keep); mesh.geometry.computeBoundingSphere(); }
  return dropped;
}

/**
 * Final clean-up so nothing cuts through anything: reef pieces are kept out of the wreck hull,
 * grass blades that grow through rock walls are removed, and loose props float nowhere.
 */
function cleanUpOverlaps(scene: THREE.Scene, reef: THREE.Object3D, solids: THREE.Mesh[]) {
  scene.updateMatrixWorld(true);
  const ray = new THREE.Raycaster();
  const dirs = [new THREE.Vector3(0, 1, 0), new THREE.Vector3(1, .02, .01).normalize(), new THREE.Vector3(.01, .02, 1).normalize()];
  const boxes = new Map<THREE.Mesh, THREE.Box3>();
  const boxOf = (m: THREE.Mesh) => { let b = boxes.get(m); if (!b) boxes.set(m, b = new THREE.Box3().setFromObject(m).expandByScalar(.01)); return b; };
  /** Point-in-mesh by ray parity (two of three directions must agree). */
  const inside = (mesh: THREE.Mesh, p: THREE.Vector3) => boxOf(mesh).containsPoint(p)
    && dirs.filter(d => { ray.set(p, d); return ray.intersectObject(mesh, false).length % 2 === 1; }).length >= 2;
  const materialsOf = (m: THREE.Mesh) => Array.isArray(m.material) ? m.material : [m.material];
  const hull = scene.getObjectByName('wreck-hull') as THREE.Mesh | undefined;
  const closed = [...solids, ...(hull?.isMesh && hull.visible ? [hull] : [])];
  const saved = closed.flatMap(m => materialsOf(m).map(mat => [mat, mat.side] as const));
  closed.forEach(m => materialsOf(m).forEach(mat => { mat.side = THREE.DoubleSide; }));
  const v = new THREE.Vector3();
  try {
    if (hull?.isMesh && hull.visible) {
      const hullCentre = boxOf(hull).getCenter(new THREE.Vector3());
      // Rocks that poke into the hull are slid straight out, away from it.
      for (const rock of solids) {
        const pos = rock.geometry.getAttribute('position');
        const touching = () => { rock.updateMatrixWorld(true); for (let i = 0; i < pos.count; i += 2) if (inside(hull, v.fromBufferAttribute(pos, i).applyMatrix4(rock.matrixWorld))) return true; return false; };
        if (!boxOf(rock).intersectsBox(boxOf(hull)) || !touching()) continue;
        const away = boxOf(rock).getCenter(new THREE.Vector3()).sub(hullCentre).setY(0).normalize();
        const scale = rock.parent ? rock.parent.getWorldScale(new THREE.Vector3()).x : 1;
        for (let step = 0; step < 15 && touching(); step++) rock.position.addScaledVector(away, .4 / scale);
        boxes.delete(rock);
      }
      // Grass, coral, moss and pebbles inside the hull are removed piece by piece.
      reef.traverse(object => {
        const mesh = object as THREE.Mesh;
        if (!mesh.isMesh || !/^(seagrass|coral|moss|pebbles)/.test(mesh.name) || !boxOf(mesh).intersectsBox(boxOf(hull))) return;
        const pos = mesh.geometry.getAttribute('position');
        dropPieces(mesh, verts => verts.some((i, k) => k % 2 === 0 && inside(hull, v.fromBufferAttribute(pos, i).applyMatrix4(mesh.matrixWorld))));
      });
    }
    // Grass blades whose tip is inside a rock, or that grow out of a rock wall, are removed.
    const grass = reef.getObjectByName('seagrass001') ?? reef.children.find(c => /^seagrass/.test(c.name));
    if ((grass as THREE.Mesh)?.isMesh) {
      const mesh = grass as THREE.Mesh, pos = mesh.geometry.getAttribute('position');
      const low = new THREE.Vector3(), high = new THREE.Vector3();
      const inRock = (p: THREE.Vector3) => solids.some(rock => inside(rock, p));
      dropPieces(mesh, verts => {
        let lo = Infinity, hi = -Infinity;
        for (const i of verts) { v.fromBufferAttribute(pos, i).applyMatrix4(mesh.matrixWorld); if (v.y < lo) { lo = v.y; low.copy(v); } if (v.y > hi) { hi = v.y; high.copy(v); } }
        const top = inRock(high), base = inRock(low.setY(low.y + .15));
        return (top && !base) || (base && !top && hi - lo > .3);
      });
    }
  } finally {
    saved.forEach(([mat, side]) => { mat.side = side; });
  }
  // Loose props on the sand: anything left hovering is set down.
  const ground = [scene.getObjectByName('seabed'), scene.getObjectByName('reef-sand-pad'), ...solids].filter(Boolean) as THREE.Object3D[];
  const down = new THREE.Vector3(0, -1, 0);
  scene.getObjectByName('reef-discoveries')?.children.forEach(prop => {
    if (!prop.visible || ((prop as THREE.Mesh).isMesh && prop.position.lengthSq() < 1e-6)) return;
    const box = new THREE.Box3().setFromObject(prop), centre = box.getCenter(new THREE.Vector3());
    ray.set(new THREE.Vector3(centre.x, 200, centre.z), down);
    const hit = ray.intersectObjects(ground, false)[0];
    if (hit && box.min.y - hit.point.y > .3) prop.position.y -= box.min.y - hit.point.y - .03;
  });
}

/** (Re)builds a mesh's BVH so ray tests stay fast and match its current shape. */
function freshBVH(mesh?: THREE.Mesh | null) {
  if (!mesh?.isMesh) return;
  (mesh.geometry as THREE.BufferGeometry & { boundsTree?: unknown }).boundsTree = undefined;
  accelerateTerrain(mesh);
}

type CoralFan = { start: number; end: number; base: THREE.Vector3; colour: THREE.Color; size: number };

/**
 * Sways every connected piece of a merged mesh (grass blades, soft coral) in the current. Each vertex
 * stores how far it may move (zero at the piece's lowest point, growing with the square of its height
 * above it, capped at `maxTip` world units) and where its piece is rooted, for the travelling phase.
 */
function addMeshSway(mesh: THREE.Mesh, amplitude: number, maxTip: number, walls: THREE.Mesh[] = []) {
  const geometry = mesh.geometry, pos = geometry.getAttribute('position');
  if (!pos || geometry.getAttribute('reefSway')) return;
  mesh.updateMatrixWorld(true);
  const { pieces } = meshPieces(geometry);
  const data = new Float32Array(pos.count * 3), tipData = new Float32Array(pos.count), v = new THREE.Vector3();
  // Rock walls the sway must not push a blade into: the sway offset reaches 1.4 x tip x w² sideways,
  // so a blade beside a wall gets a smaller tip, never more than its upper half's clearance allows.
  const wallInfo = walls.filter(w => w.geometry.boundsTree).map(w => ({ w, box: new THREE.Box3().setFromObject(w), inverse: w.matrixWorld.clone().invert() }));
  const pieceBox = new THREE.Box3(), local = new THREE.Vector3(), hit = { point: new THREE.Vector3(), distance: 0, faceIndex: 0 };
  for (const piece of pieces) {
    let lo = Infinity, hi = -Infinity, bx = 0, bz = 0;
    pieceBox.makeEmpty();
    for (const i of piece.verts) {
      v.fromBufferAttribute(pos, i).applyMatrix4(mesh.matrixWorld);
      if (v.y < lo) { lo = v.y; bx = v.x; bz = v.z; }
      if (v.y > hi) hi = v.y;
      pieceBox.expandByPoint(v);
    }
    const h = hi - lo;
    if (h < 1e-3) continue;
    let tip = Math.min(maxTip, amplitude * h);
    pieceBox.expandByScalar(tip * 1.4);
    const near = wallInfo.filter(info => info.box.intersectsBox(pieceBox));
    if (near.length) {
      for (const i of piece.verts) {
        v.fromBufferAttribute(pos, i).applyMatrix4(mesh.matrixWorld);
        const w = (v.y - lo) / h;
        if (w < .5) continue;
        for (const { w: wall, inverse, box } of near) {
          if (box.distanceToPoint(v) > 1.4 * tip * w * w) continue;
          local.copy(v).applyMatrix4(inverse);
          const found = (wall.geometry.boundsTree as unknown as MeshBVH).closestPointToPoint(local, hit);
          if (!found) continue;
          const clearance = found.point.applyMatrix4(wall.matrixWorld).distanceTo(v);
          tip = Math.min(tip, Math.max(0, clearance - .03) / (1.4 * w * w));
        }
      }
    }
    for (const i of piece.verts) {
      const w = (v.fromBufferAttribute(pos, i).applyMatrix4(mesh.matrixWorld).y - lo) / h;
      data[i * 3] = tip * w * w; data[i * 3 + 1] = bx; data[i * 3 + 2] = bz; tipData[i] = w;
    }
  }
  geometry.setAttribute('reefSway', new THREE.BufferAttribute(data, 3));
  const isGrass = /^seagrass/.test(mesh.name), isCoral = /^coral/.test(mesh.name);
  // Height up the piece (0 base .. 1 tip): night-dive coral tips glow from it.
  if (isCoral) geometry.setAttribute('reefTip', new THREE.BufferAttribute(tipData, 1));
  // World X/Z expressed in the mesh's own space (the reef is scaled; some pieces are rotated).
  const toLocal = new THREE.Matrix3().setFromMatrix4(mesh.matrixWorld).invert();
  const ex = new THREE.Vector3(1, 0, 0).applyMatrix3(toLocal), ez = new THREE.Vector3(0, 0, 1).applyMatrix3(toLocal);
  const sway = attribute('reefSway', 'vec3');
  const d = currentSway(sway.y, sway.z).mul(sway.x);
  let offset = vec3(ex.x, ex.y, ex.z).mul(d.x).add(vec3(ez.x, ez.y, ez.z).mul(d.z));
  if (isGrass) {
    // Animals passing near part the island seagrass a little (reef-night.ts); bases stay put.
    const ey = new THREE.Vector3(0, 1, 0).applyMatrix3(toLocal);
    const push = vegetationBend(modelWorldMatrix.mul(vec4(positionLocal, 1)).xyz, sway.x.mul(3));
    offset = offset.add(vec3(ex.x, ex.y, ex.z).mul(push.x)).add(vec3(ey.x, ey.y, ey.z).mul(push.y)).add(vec3(ez.x, ez.y, ez.z).mul(push.z));
  }
  (Array.isArray(mesh.material) ? mesh.material : [mesh.material]).forEach(m => {
    const nm = m as THREE.MeshStandardNodeMaterial;
    nm.positionNode = positionLocal.add(offset);
    if (isCoral) nm.emissiveNode = ((nm.emissiveNode ?? materialEmissive) as TslNode)
      .add(nightTipGlow(vertexColor().rgb as unknown as TslNode, attribute('reefTip', 'float'), sway.y.mul(.37).add(sway.z.mul(1.31)), .6, .9));
    nm.needsUpdate = true;
  });
}

/** Coral kit modelled with Forma (assets-src/forma/kit.forma): staghorn, sea fan, tube sponge, brain coral, anemone, scallop. */
const CORAL_KIT_URL = `${import.meta.env.BASE_URL}models/coral_kit.glb`;
type CoralKit = Map<string, THREE.BufferGeometry>;

async function loadCoralKit(): Promise<CoralKit | null> {
  try {
    // The kit is meshopt-compressed since round 5 (#41); the decoder is a no-op for uncompressed files.
    const gltf = await loadModel(new GLTFLoader().setMeshoptDecoder(MeshoptDecoder), CORAL_KIT_URL);
    const kit: CoralKit = new Map();
    gltf.scene.traverse(o => {
      const m = o as THREE.Mesh;
      if (!m.isMesh) return;
      const g = m.geometry.clone(); g.applyMatrix4(m.matrixWorld);
      g.computeBoundingBox();
      // Base of every model sits at y = 0, centred on x/z.
      const b = g.boundingBox!; g.translate(-(b.min.x + b.max.x) / 2, -b.min.y, -(b.min.z + b.max.z) / 2);
      g.computeBoundingBox(); g.computeBoundingSphere();
      kit.set(m.name.replace(/\d+$/, ''), g);
    });
    return kit.size ? kit : null;
  } catch (error) {
    console.warn('Coral kit unavailable; keeping the simple coral branches.', error);
    return null;
  }
}

/**
 * Replaces each rebuilt coral fan with an instance of a kit coral of a fitting type, size and colour,
 * standing where the fan stood (already settled onto the surface below).
 */
function placeKitCoral(reef: THREE.Object3D, kit: CoralKit, scene: THREE.Scene) {
  scene.updateMatrixWorld(true);
  const hull = scene.getObjectByName('wreck-hull');
  const hullBox = hull?.visible ? new THREE.Box3().setFromObject(hull) : null;
  const toReef = reef.matrixWorld.clone().invert();
  const reefScale = reef.getWorldScale(new THREE.Vector3()).x;
  const placements = new Map<string, KitPlacement[]>();
  const spots: KitSpot[] = [];
  const palette: THREE.Color[] = [];
  const world = new THREE.Vector3(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), scale = new THREE.Vector3();
  const branchMeshes: THREE.Mesh[] = [];
  reef.traverse(o => { const m = o as THREE.Mesh; if (m.isMesh && m.userData?.fans) branchMeshes.push(m); });
  // A kit coral is taller and bushier than the flat fan it replaces: one that would grow up into an
  // overhang or through a rock wall is scaled down until its middle and tip are clear, or left out.
  const rocks: { mesh: THREE.Mesh; box: THREE.Box3 }[] = [];
  reef.traverse(o => { const m = o as THREE.Mesh; if (m.isMesh && SOLID.test(m.name)) rocks.push({ mesh: m, box: new THREE.Box3().setFromObject(m).expandByScalar(.01) }); });
  const parityRay = new THREE.Raycaster();
  const parityDirs = [new THREE.Vector3(.313, .887, .337).normalize(), new THREE.Vector3(-.7, .2, .68).normalize(), new THREE.Vector3(.1, -.3, -.95).normalize()];
  const rockSides = rocks.flatMap(r => (Array.isArray(r.mesh.material) ? r.mesh.material : [r.mesh.material]).map(m => [m, m.side] as const));
  const inRock = (p: THREE.Vector3) => rocks.some(({ mesh, box }) => box.containsPoint(p) && parityDirs.filter(d => {
    parityRay.set(p, d);
    let count = 0, last = -1;
    for (const hit of parityRay.intersectObject(mesh, false)) if (hit.distance - last > 1e-4) { count++; last = hit.distance; }
    return count % 2 === 1;
  }).length >= 2);
  rockSides.forEach(([m]) => { m.side = THREE.DoubleSide; });
  const probe = new THREE.Vector3();
  // Sand surface (site sand or reef sand pad, whichever is on top). A kit coral whose whole bounding box
  // stays under it is never seen, so it is not drawn; it still counts for spacing, colours and route
  // clearance below, so the visible layout and the creature routes stay exactly as they were.
  const sand = [scene.getObjectByName('seabed'), scene.getObjectByName('reef-sand-pad')]
    .filter((o): o is THREE.Mesh => !!(o as THREE.Mesh | undefined)?.isMesh && !!o?.visible);
  const sandRay = new THREE.Raycaster() as THREE.Raycaster & { firstHitOnly?: boolean };
  sandRay.firstHitOnly = true;
  const sandDown = new THREE.Vector3(0, -1, 0), sandFrom = new THREE.Vector3();
  const sandAt = (x: number, z: number) => {
    sandRay.set(sandFrom.set(x, 200, z), sandDown);
    let top = -Infinity;
    for (const m of sand) { const hit = sandRay.intersectObject(m, false)[0]; if (hit && hit.point.y > top) top = hit.point.y; }
    return top;
  };
  const buriedUnderSand = (base: THREE.Vector3, top: number, reach: number) => sand.length > 0
    && [[0, 0], [reach, 0], [-reach, 0], [0, reach], [0, -reach]].every(([dx, dz]) => top < sandAt(base.x + dx, base.z + dz));
  const buried = new Map<string, THREE.Matrix4[]>();
  for (const mesh of branchMeshes) {
    for (const fan of mesh.userData.fans as CoralFan[]) {
      world.copy(fan.base).applyMatrix4(mesh.matrixWorld);
      if (hullBox?.containsPoint(world)) continue;
      const seed = Math.abs(Math.sin(world.x * 12.9898 + world.z * 78.233) * 43758.5453) % 1;
      const size = fan.size;
      const type = size > .9 ? (seed < .55 ? 'staghorn' : 'seafan')
        : size > .45 ? (seed < .4 ? 'seafan' : seed < .75 ? 'staghorn' : 'tubesponge')
        : (seed < .5 ? 'brain' : 'tubesponge');
      const geometry = kit.get(type);
      if (!geometry) continue;
      // Same height the old fan reached, in world units.
      const height = THREE.MathUtils.clamp(size * .8, .12, 1.4) * mesh.getWorldScale(scale).x;
      const kitHeight = geometry.boundingBox!.max.y || 1;
      let k = height / kitHeight * (type === 'brain' ? 1.6 : 1);
      const clear = (scaleK: number) => [.5, .92].every(f => !inRock(probe.copy(world).addScaledVector(up, (f - .08) * scaleK * kitHeight)));
      if (!clear(k)) { k = [.75, .55].map(f => k * f).find(clear) ?? 0; if (!k) continue; }
      q.setFromAxisAngle(up, seed * Math.PI * 2);
      const position = world.clone().addScaledVector(up, -.08 * k * kitHeight).applyMatrix4(toReef);
      const matrix = new THREE.Matrix4().compose(position, q, scale.setScalar(k / reefScale));
      const box = geometry.boundingBox!;
      const top = world.y + (box.max.y - .08 * kitHeight) * k;
      const reach = Math.hypot(Math.max(-box.min.x, box.max.x), Math.max(-box.min.z, box.max.z)) * k;
      if (buriedUnderSand(world, top, reach)) {
        let hidden = buried.get(type); if (!hidden) buried.set(type, hidden = []);
        hidden.push(matrix);
      } else {
        let list = placements.get(type); if (!list) placements.set(type, list = []);
        list.push({ matrix, colour: SCENE ? clusterCoralColour(fan.colour, world.x, world.z, world.y) : fan.colour.clone(), x: world.x, z: world.z, k });
      }
      spots.push({ x: world.x, z: world.z, r: .5 * Math.max(box.max.x - box.min.x, box.max.z - box.min.z) * k });
      palette.push(fan.colour);
    }
    mesh.visible = false;
  }
  rockSides.forEach(([m, side]) => { m.side = side; });
  if (POLISH) {
    const scatterStart = performance.now();
    scatterKitExtras(reef, kit, scene, placements, spots, palette);
    reef.userData.reefPolishMs = { ...(reef.userData.reefPolishMs ?? {}), scatter: Math.round(performance.now() - scatterStart) };
  }
  for (const [type, list] of placements) {
    const geometry = kit.get(type)!;
    const material = new THREE.MeshStandardNodeMaterial({ color: 0xffffff, roughness: .75, metalness: 0 });
    const instanced = new THREE.InstancedMesh(geometry, material, list.length);
    list.forEach((p, i) => instanced.setMatrixAt(i, p.matrix));
    if (POLISH) {
      // Colour per instance with a height gradient (deeper base, paler tips, like the reef's own coral),
      // plus sway in the current for the flexible types. Bases stay put: weight grows with height².
      const H = geometry.boundingBox!.max.y || 1, amp = KIT_SWAY[type] ?? 0;
      const colours = new Float32Array(list.length * 3), sway = new Float32Array(list.length * 3);
      list.forEach((p, i) => {
        colours.set([p.colour.r, p.colour.g, p.colour.b], i * 3);
        sway.set([amp * H * p.k / reefScale, p.x, p.z], i * 3);
      });
      const c = instancedBufferAttribute(new THREE.InstancedBufferAttribute(colours, 3), 'vec3');
      const w = clamp(positionGeometry.y.div(H), 0, 1);
      material.colorNode = mix(c.mul(.72), mix(c, vec3(1, 1, 1), .22), smoothstep(0, 1, w));
      material.emissiveNode = materialEmissive.add(diffuseColor.rgb.mul(uniform(.3)).mul(nightSelfGlow)).add(causticGlow(.035));
      // Night dive: fluorescent tips on some of the soft corals and anemones (emissive only, no new meshes).
      const share = NIGHT_TIP_SHARE[type];
      if (share) material.emissiveNode = (material.emissiveNode as TslNode)
        .add(nightTipGlow(c as unknown as TslNode, w, c.x.mul(31.7).add(c.y.mul(17.3)).add(c.z.mul(7.1)), share, type === 'anemone' ? 3.2 : 2.4));
      if (amp > 0) {
        const s = instancedBufferAttribute(new THREE.InstancedBufferAttribute(sway, 3), 'vec3');
        material.positionNode = positionLocal.add(currentSway(s.y, s.z).mul(s.x).mul(w.mul(w)));
      }
    } else {
      // Same gentle self-glow as the reef's own coral.
      material.emissiveNode = materialEmissive.add(diffuseColor.rgb.mul(uniform(.3)));
      list.forEach((p, i) => instanced.setColorAt(i, p.colour));
    }
    instanced.instanceMatrix.needsUpdate = true;
    if (instanced.instanceColor) instanced.instanceColor.needsUpdate = true;
    instanced.computeBoundingSphere(); instanced.computeBoundingBox();
    instanced.name = `kitcoral-${type}`;
    reef.add(instanced);
  }
  // Buried corals: never rendered (not in the scene), kept only as a ray target for route clearance.
  const buriedProxies: THREE.InstancedMesh[] = [];
  let buriedCount = 0;
  for (const [type, list] of buried) {
    const proxy = new THREE.InstancedMesh(kit.get(type)!, new THREE.MeshBasicMaterial(), list.length);
    list.forEach((m, i) => proxy.setMatrixAt(i, m));
    // No parent: its world matrix is its own matrix, set to the reef's.
    proxy.matrixAutoUpdate = false; proxy.matrix.copy(reef.matrixWorld); proxy.matrixWorld.copy(reef.matrixWorld);
    proxy.computeBoundingSphere(); proxy.computeBoundingBox();
    proxy.name = `kitcoral-buried-${type}`;
    buriedProxies.push(proxy); buriedCount += list.length;
  }
  reef.userData.kitBuriedProxies = buriedProxies;
  reef.userData.kitBuried = buriedCount;
}

type KitPlacement = { matrix: THREE.Matrix4; colour: THREE.Color; x: number; z: number; k: number };
type KitSpot = { x: number; z: number; r: number };
/** Tip sway as a fraction of height: sea fans most, staghorn a little, solid sponges and shells not at all. */
const KIT_SWAY: Record<string, number> = { seafan: .07, staghorn: .022, anemone: .09 };
/** Share of each kit coral type whose tips glow on a night dive. */
const NIGHT_TIP_SHARE: Record<string, number> = { anemone: .7, staghorn: .45, seafan: .35, tubesponge: .5 };
const EXTRA_COUNT = { anemone: 16, scallop: 14 };

/**
 * Adds a few anemones (on moss-capped ledges and rock tops, some on the sand) and scallop shells (on the
 * sand pad) around the reef. Every spot is tested from above: the centre must land first on rock, moss
 * or sand (never grass, coral, pebbles, the wreck or a prop), the footprint must be flat enough that the
 * base sits on the surface, nothing may rise around it within the model's reach, and spots keep clear of
 * each other and of the kit corals. Deterministic (seeded), so the layout is identical on every load.
 */
function scatterKitExtras(reef: THREE.Object3D, kit: CoralKit, scene: THREE.Scene, placements: Map<string, KitPlacement[]>, spots: KitSpot[], palette: THREE.Color[]) {
  const anemone = kit.get('anemone'), scallop = kit.get('scallop');
  if (!anemone && !scallop) return;
  scene.updateMatrixWorld(true);
  const shown = (o: THREE.Object3D | null) => { for (; o; o = o.parent) if (!o.visible) return false; return true; };
  const targets: THREE.Mesh[] = [];
  const area = new THREE.Box3(), rockBoxes: THREE.Box3[] = [];
  reef.traverse(o => {
    const m = o as THREE.Mesh;
    if (!m.isMesh || (m as THREE.Mesh & { isInstancedMesh?: boolean }).isInstancedMesh || !shown(m)) return;
    targets.push(m);
    if (SOLID_NAME.test(m.name)) { area.expandByObject(m); rockBoxes.push(new THREE.Box3().setFromObject(m)); }
  });
  // Anemones on the sand only grow in the lee of a rock, so they read as part of the reef, not strays.
  const nearRock = (p: THREE.Vector3) => rockBoxes.some(b => b.distanceToPoint(p) < 2.5);
  if (area.isEmpty()) return;
  area.expandByVector(new THREE.Vector3(4, 0, 4));
  const seabed = scene.getObjectByName('seabed') as THREE.Mesh | undefined;
  if (seabed?.isMesh && shown(seabed)) targets.push(seabed);
  const blockers = new Set<THREE.Object3D>();
  for (const name of ['wreck-hull', 'shipwreck', 'treasure-chest', 'wreck-anchor', 'wreck-anchor-chain', 'fallen-wreck-timbers', 'reef-discoveries']) {
    scene.getObjectByName(name)?.traverse(o => { const m = o as THREE.Mesh; if (m.isMesh && shown(m)) { targets.push(m); blockers.add(m); } });
  }
  const hull = scene.getObjectByName('wreck-hull');
  const hullBox = hull && shown(hull) ? new THREE.Box3().setFromObject(hull).expandByScalar(1) : null;
  const ray = new THREE.Raycaster() as THREE.Raycaster & { firstHitOnly?: boolean };
  ray.firstHitOnly = true;
  const down = new THREE.Vector3(0, -1, 0), from = new THREE.Vector3();
  const top = (x: number, z: number) => { ray.set(from.set(x, area.max.y + 20, z), down); return ray.intersectObjects(targets, false)[0] ?? null; };
  const kind = (o: THREE.Object3D) => blockers.has(o) ? 'block' : o.name === 'reef-sand-pad' || o === seabed ? 'sand'
    : /^moss/.test(o.name) || SOLID_NAME.test(o.name) ? 'rock' : 'block';
  let seed = 9173;
  const rand = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const cream = new THREE.Color('#f6ead2'), white = new THREE.Color(1, 1, 1), up = new THREE.Vector3(0, 1, 0);
  const toReef = reef.matrixWorld.clone().invert();
  const count = { anemone: 0, scallop: 0 };
  const normal = new THREE.Vector3(), q = new THREE.Quaternion(), yaw = new THREE.Quaternion();
  for (let tries = 0; tries < 1400 && (count.anemone < EXTRA_COUNT.anemone || count.scallop < EXTRA_COUNT.scallop); tries++) {
    const x = THREE.MathUtils.lerp(area.min.x, area.max.x, rand()), z = THREE.MathUtils.lerp(area.min.z, area.max.z, rand());
    const roll = rand(), sizeRoll = rand(), spin = rand(), tint = rand();
    const hit = top(x, z);
    if (!hit?.face || (hullBox && hullBox.containsPoint(hit.point))) continue;
    const where = kind(hit.object);
    if (where === 'block') continue;
    normal.copy(hit.face.normal).transformDirection(hit.object.matrixWorld);
    if (normal.y < (where === 'sand' ? .85 : .8)) continue;
    const type = where === 'rock' || (roll < .35 && nearRock(hit.point)) ? 'anemone' : 'scallop';
    const geometry = type === 'anemone' ? anemone : scallop;
    if (!geometry || count[type] >= EXTRA_COUNT[type]) continue;
    const box = geometry.boundingBox!;
    const k = type === 'anemone' ? (1 + sizeRoll * .7) / box.max.y : (.75 + sizeRoll * .35) / Math.max(box.max.x - box.min.x, box.max.z - box.min.z);
    const reach = .5 * Math.max(box.max.x - box.min.x, box.max.z - box.min.z) * k;
    if (spots.some(s => Math.hypot(s.x - x, s.z - z) < reach + s.r * .8)) continue;
    // The base rests on the surface: footprint samples stay within a small height band.
    const baseR = (type === 'anemone' ? .3 : .38) * k, tol = .06 + .1 * k;
    let ok = true;
    for (let a = 0; a < 6 && ok; a++) {
      const ang = a / 6 * Math.PI * 2, foot = top(x + Math.cos(ang) * baseR, z + Math.sin(ang) * baseR);
      ok = !!foot && kind(foot.object) !== 'block' && Math.abs(foot.point.y - hit.point.y) < tol;
    }
    // Nothing rises around it within its reach (rock walls, grass, coral, the wreck).
    for (let a = 0; a < 8 && ok; a++) {
      const ang = a / 8 * Math.PI * 2 + .2, side = top(x + Math.cos(ang) * reach, z + Math.sin(ang) * reach);
      ok = !!side && side.point.y < hit.point.y + (type === 'anemone' ? .25 : .08) * k * box.max.y + .05;
    }
    if (!ok) continue;
    q.setFromUnitVectors(up, normal.clone().lerp(up, type === 'anemone' ? .6 : .3).normalize());
    q.multiply(yaw.setFromAxisAngle(up, spin * Math.PI * 2));
    const position = hit.point.clone().addScaledVector(up, -.03 * k);
    const matrix = toReef.clone().multiply(new THREE.Matrix4().compose(position, q, new THREE.Vector3(k, k, k)));
    const picked = palette.length ? palette[Math.floor(tint * palette.length) % palette.length] : new THREE.Color('#e58fb0');
    const source = SCENE ? clusterCoralColour(picked, x, z, hit.point.y) : picked;
    const colour = type === 'anemone' ? source.clone().lerp(white, .12) : source.clone().lerp(cream, .45);
    let list = placements.get(type); if (!list) placements.set(type, list = []);
    list.push({ matrix, colour, x, z, k });
    spots.push({ x, z, r: reach });
    count[type]++;
  }
  reef.userData.kitExtras = { ...count };
}
