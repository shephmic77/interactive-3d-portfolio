import * as THREE from 'three/webgpu';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';

/** Hand-made creature models (flat-shaded, vertex colours, nose +X, Y up, centred, length 1).
 * One entry per project key swaps a procedural animal for its GLB; `rig` picks the GPU motion
 * set up in aquarium.ts (`fish` is a generic body wave, so most new fish need only this entry).
 * `scale` multiplies the procedural display size (small animals are drawn a little larger).
 * `?models=classic` keeps every procedural animal. A model that fails to load falls back to its
 * procedural animal. Compressed copies live in public/models/creatures (meshopt + quantized,
 * normals dropped: flat shading derives them on the GPU). */
export type CreatureRig = 'fish' | 'finfish' | 'turtle' | 'manta' | 'manatee' | 'squid' | 'jelly' | 'octopus' | 'submarine' | 'crab' | 'seahorse';
export type CreatureModelSpec = {
  file: string; rig: CreatureRig; scale?: number;
  /** Body wave for `fish`: [beat frequency, tail amplitude as a fraction of length, rigid head fraction]. */
  swim?: [number, number, number];
  /** `finfish` fin motion driven by the baked `_fin` weight; amplitude is tip travel in model units. */
  fins?: { kind: 'pectoral' | 'fan' | 'tall'; frequency: number; amplitude: number };
  /** Set while a replacement model is being made: the entry stays wired up but the procedural animal is used.
   * To go live, point `file` at the new GLB (compressed into public/models/creatures) and delete `pending`. */
  pending?: string;
  /** Matte skin (default). Sardines keep the site's silver. */
  skin?: 'matte' | 'silver';
};
export const CREATURE_MODELS: Record<string, CreatureModelSpec> = {
  futwar: { file: 'whaleshark_v1', rig: 'fish', swim: [1.85, .074, .35] },
  spotify: { file: 'turtle_v1', rig: 'turtle' },
  rag: { file: 'manatee_v1', rig: 'manatee' },
  gas: { file: 'manta_v3', rig: 'manta' },
  // The bill is part of the unit length, so the body is drawn a little larger.
  // sailfish_v3 fixes v2's back-fin defect.
  ds310project2: { file: 'sailfish_v3', rig: 'fish', swim: [3.4, .078, .35], scale: 1.1 },
  engineering: { file: 'sardine_v1', rig: 'fish', swim: [8.5, .094, .40], scale: 1.1, skin: 'silver' },
  purchase: { file: 'squid_v1', rig: 'squid', scale: 1.12 },
  kaggle: { file: 'jellyfish_v2', rig: 'jelly', scale: 1.12 },
  // Sprawled arms set the width, so the octopus is scaled up to keep its mantle readable.
  letterboxd: { file: 'octopus_v2', rig: 'octopus', scale: 1.6 },
  submarine: { file: 'submarine_v2', rig: 'submarine' },
  // Fish with baked `_tail` (body-wave weight) and `_fin` (fin weight) attributes. Beat frequency and
  // tail amplitude follow the procedural fish they replace; the third swim value is unused here.
  game: { file: 'hammerhead_v2', rig: 'finfish', swim: [2.5, .076, 0], fins: { kind: 'pectoral', frequency: 1.6, amplitude: .02 } },
  shotmake: { file: 'tuna_v1', rig: 'finfish', swim: [5.4, .087, 0], fins: { kind: 'pectoral', frequency: 3, amplitude: .025 } },
  allstar: { file: 'mahi_v1', rig: 'finfish', swim: [3.2, .087, 0], fins: { kind: 'pectoral', frequency: 4, amplitude: .03 } },
  lineup: { file: 'sunfish_v1', rig: 'finfish', swim: [2.25, .03, 0], fins: { kind: 'tall', frequency: 2.25, amplitude: .12 } },
  singapore: { file: 'wrasse_v1', rig: 'finfish', swim: [2.3, .074, 0], fins: { kind: 'pectoral', frequency: 2.65, amplitude: .035 } },
  moneyball: { file: 'butterflyfish_v2', rig: 'finfish', swim: [4.1, .065, 0], fins: { kind: 'pectoral', frequency: 6.5, amplitude: .035 } },
  skillissue: { file: 'lionfish_v2', rig: 'finfish', swim: [2.3, .035, 0], fins: { kind: 'fan', frequency: 1.8, amplitude: .045 } },
  archetypes: { file: 'cowfish_v1', rig: 'finfish', swim: [4.3, .061, 0], fins: { kind: 'pectoral', frequency: 6.2, amplitude: .04 } },
  nbawins: { file: 'triggerfish_v1', rig: 'finfish', swim: [3.6, .067, 0], fins: { kind: 'pectoral', frequency: 5.1, amplitude: .035 } },
  macropad: { file: 'clownfish_v1', rig: 'finfish', swim: [5.1, .078, 0], fins: { kind: 'pectoral', frequency: 7.4, amplitude: .04 } },
  // Pufferfish: a `finfish` with a baked inflation offset (`_puffoff`); it puffs up while hovered (aquarium.ts).
  aisafety: { file: 'pufferfish_v1', rig: 'finfish', swim: [2.6, .045, 0], fins: { kind: 'pectoral', frequency: 5.6, amplitude: .035 } },
  // King crab: the reef's seabed walker. `_leg` / `_legw` plus the rig pivots in the root extras drive the legs.
  kotc: { file: 'king_crab_v1', rig: 'crab' },
  // Golden seahorse: upright hoverer (snout +X, Y up, height 1). `_curlin` / `_curlout` tail curl offsets, `_fin` /
  // `_finu` dorsal ripple, `_pec` pectorals and `_head` nod (pivot in the root extras) drive the `seahorse` rig.
  // Not `finfish`: its fin modes take the side from sign(z) / sign(y), and the dorsal fin straddles both planes.
  goldgamer: { file: 'seahorse_v1', rig: 'seahorse', scale: .46 },
  // Swap a model by editing its entry (e.g. the newer tuna_v2 / mahi_v2 / sunfish_v2 / wrasse_v2 / cowfish_v2
  // files once approved: compress them into public/models/creatures first).
};

/** Baked parts of one model: float, non-quantized geometry in model units, keyed by node name. */
export type CreatureModel = { spec: CreatureModelSpec; parts: Map<string, THREE.BufferGeometry>;
  /** glTF extras of the model's root node (the crab's joint pivots `rig` and foot level `ground_y`). */
  extras?: Record<string, unknown> };
export type CreatureModels = Map<string, CreatureModel>;

export const creatureModelsRequested = () =>
  typeof location === 'undefined' || new URLSearchParams(location.search).get('models') !== 'classic';

/** Quantized attributes become plain floats and every node transform is baked in, so shaders and
 * picking work in the model's own units (length 1 along X). */
function bake(mesh: THREE.Mesh, root: THREE.Object3D) {
  const geometry = new THREE.BufferGeometry();
  for (const [name, source] of Object.entries(mesh.geometry.attributes)) {
    const attribute = source as THREE.BufferAttribute;
    const array = new Float32Array(attribute.count * attribute.itemSize);
    for (let i = 0; i < attribute.count; i++) for (let k = 0; k < attribute.itemSize; k++) array[i * attribute.itemSize + k] = attribute.getComponent(i, k);
    geometry.setAttribute(name, new THREE.BufferAttribute(array, attribute.itemSize));
  }
  root.updateMatrixWorld(true);
  const relative = new THREE.Matrix4().copy(root.matrixWorld).invert().multiply(mesh.matrixWorld);
  geometry.applyMatrix4(relative);
  // Faceted normals (the files drop them; flat shading recomputes them per pixel anyway).
  geometry.computeVertexNormals();
  geometry.computeBoundingBox(); geometry.computeBoundingSphere();
  return geometry;
}

export function loadCreatureModels(): Promise<CreatureModels> {
  const models: CreatureModels = new Map();
  if (!creatureModelsRequested()) return Promise.resolve(models);
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const base = `${import.meta.env.BASE_URL}models/creatures/`;
  return Promise.all(Object.entries(CREATURE_MODELS).map(async ([key, spec]) => {
    if (spec.pending) return;
    try {
      const gltf = await loader.loadAsync(`${base}${spec.file}.glb`);
      const parts = new Map<string, THREE.BufferGeometry>();
      gltf.scene.traverse(node => { if (node instanceof THREE.Mesh) parts.set(node.name, bake(node, gltf.scene)); });
      if (!parts.size) throw new Error('no meshes');
      let extras: Record<string, unknown> | undefined;
      gltf.scene.traverse(node => { if (!extras && node.userData && Object.keys(node.userData).length) extras = node.userData; });
      models.set(key, { spec, parts, extras });
    } catch (error) {
      console.warn(`Creature model ${spec.file} unavailable; using the procedural ${key}.`, error);
    }
  })).then(() => models);
}
