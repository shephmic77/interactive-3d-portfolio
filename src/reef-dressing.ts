import * as THREE from 'three/webgpu';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { abs, attribute, clamp, cos, diffuseColor, float, fwidth, materialEmissive, max, positionLocal, positionWorld, pow, sin, smoothstep, uniform, vec3 } from 'three/tsl';
import { vegetationBend } from './reef-night';

/**
 * Scene dressing (round 3): a grounded, dense diorama around the reef.
 * - Seabed: sand grading into sage silt instead of water-coloured ground, with soft ripples and patches.
 * - Background: clustered, faceted boulders that sit embedded in the sand (contact shadows, algae caps),
 *   kelp stands at the edges, and a mid-ground of low rocks, seagrass meadows, shells, starfish and urchins.
 * - Island: a richer stone palette per facet (strata, algae on upward faces, darker crevices and feet).
 * - Coral: colours grouped into clusters with a warm focal area instead of an even confetti spread.
 * - Wreck: a sand berm along the hull, algae on its upward faces and a little debris and growth.
 * `?scene=classic` keeps the previous dressing exactly.
 */
/** Round 3b second-pass polish (broad kelp leaves, calmer moss, richer wreck); `?p2=classic` keeps round 3a. */
export const pass2Requested = () => typeof location === 'undefined' || new URLSearchParams(location.search).get('p2') !== 'classic';
const P2 = pass2Requested();
const KELP_CLASSIC = !P2;
const KELP_RIM = new THREE.Color('#c2ae5c');
export const sceneDressingRequested = () => new URLSearchParams(location.search).get('scene') !== 'classic';

type Quality = 'low' | 'medium' | 'high';
type TslNode = ReturnType<typeof float>;

// ---------------------------------------------------------------- helpers
function rng(seed: number) {
  let s = seed >>> 0 || 1;
  return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const hash2 = (x: number, z: number) => { const h = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return h - Math.floor(h); };
/** Smooth 2D value noise in [0, 1]. */
function vnoise(x: number, z: number) {
  const ix = Math.floor(x), iz = Math.floor(z), fx = x - ix, fz = z - iz;
  const u = fx * fx * (3 - 2 * fx), v = fz * fz * (3 - 2 * fz);
  const a = hash2(ix, iz), b = hash2(ix + 1, iz), c = hash2(ix, iz + 1), d = hash2(ix + 1, iz + 1);
  return (a * (1 - u) + b * u) * (1 - v) + (c * (1 - u) + d * u) * v;
}
const fbm = (x: number, z: number) => vnoise(x, z) * .6 + vnoise(x * 2.03 + 17, z * 2.03 - 9) * .3 + vnoise(x * 4.1 - 3, z * 4.1 + 5) * .1;
const C = (hex: string) => new THREE.Color(hex);
const smooth = THREE.MathUtils.smoothstep;

/** Downward ray against the given meshes: the highest hit. */
function makeGround(meshes: THREE.Object3D[]) {
  const ray = new THREE.Raycaster() as THREE.Raycaster & { firstHitOnly?: boolean };
  ray.firstHitOnly = true;
  const from = new THREE.Vector3(), down = new THREE.Vector3(0, -1, 0);
  return (x: number, z: number) => {
    ray.set(from.set(x, 300, z), down);
    let top = -Infinity;
    for (const m of meshes) { const hit = ray.intersectObject(m, false)[0]; if (hit && hit.point.y > top) top = hit.point.y; }
    return Number.isFinite(top) ? top : 0;
  };
}

/** Collects triangles (world space) with per-vertex colour and optional extra float attributes. */
class Builder {
  pos: number[] = []; col: number[] = []; extra: number[] = []; extraSize: number;
  constructor(extraSize = 0) { this.extraSize = extraSize; }
  tri(a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3, ca: THREE.Color, cb = ca, cc = ca, ea?: number[], eb?: number[], ec?: number[]) {
    this.pos.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z);
    this.col.push(ca.r, ca.g, ca.b, cb.r, cb.g, cb.b, cc.r, cc.g, cc.b);
    if (this.extraSize) this.extra.push(...(ea ?? []), ...(eb ?? ea ?? []), ...(ec ?? ea ?? []));
  }
  get vertexCount() { return this.pos.length / 3; }
  geometry(extraName?: string) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    if (extraName && this.extraSize) g.setAttribute(extraName, new THREE.Float32BufferAttribute(this.extra, this.extraSize));
    g.computeVertexNormals(); g.computeBoundingBox(); g.computeBoundingSphere();
    return g;
  }
}

/** A faceted rock: displaced icosahedron, flattened underside. Unit-ish size, base around y = -0.35. */
function rockShape(seed: number, detail: number) {
  const g = new THREE.IcosahedronGeometry(1, detail);
  const r = rng(seed * 7919 + 13);
  const waves = Array.from({ length: 5 }, () => ({ d: new THREE.Vector3(r() - .5, r() - .5, r() - .5).normalize(), f: 1.3 + r() * 2.2, p: r() * 6.28, a: .05 + r() * .07 }));
  const pos = g.getAttribute('position') as THREE.BufferAttribute, v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    let k = 1; for (const w of waves) k += Math.sin(v.dot(w.d) * w.f * 2 + w.p) * w.a;
    v.multiplyScalar(k);
    if (v.y < -.3) v.y = -.3 + (v.y + .3) * .25;
    pos.setXYZ(i, v.x, v.y, v.z);
  }
  return g;
}

// ---------------------------------------------------------------- colour design
/** Curated coral families: each flank of the reef takes one, so neighbours read as a colony. */
const CORAL_FAMILIES = [
  [C('#f2688a'), C('#f77c74')],  // front (focal, toward the home camera): coral pink → salmon
  [C('#9b7ae2'), C('#6f8ae8')],  // left flank (wreck side): violet → periwinkle
  [C('#4cc4bc'), C('#7fd6a6')],  // back: teal → mint
  [C('#f2bb4c'), C('#f2904c')],  // right flank: gold → orange
];
/** Direction of the home camera seen from the reef (radians, atan2(z, x)). */
const CAMERA_AZIMUTH = Math.atan2(41.16, 63.84);
/** Focal point of the composition (front of the island, toward the home camera). */
const FOCUS = new THREE.Vector2(9, 11);

/**
 * Re-hues a coral colour by where it grows: one colour family per flank of the reef (with a noisy,
 * soft border), a few accents from the neighbouring family, vivid toward the focal area and calmer away.
 * `accents` is off for merged meshes so one piece never splits into two colours.
 */
export function clusterCoralColour(base: THREE.Color, x: number, z: number, y = 0, out = new THREE.Color(), accents = true) {
  let rel = Math.atan2(z, x) - CAMERA_AZIMUTH + (fbm(x * .06 + 3, z * .06 - 2) - .5) * 1.1;
  rel = ((rel % (Math.PI * 2)) + Math.PI * 3) % (Math.PI * 2) - Math.PI; // -π..π, 0 = front
  // Sector position 0..4 around the reef: 0 front, 1 left, 2 back, 3 right.
  const sector = ((rel / (Math.PI / 2)) + 4) % 4;
  let i = Math.round(sector) % 4;
  if (accents && hash2(Math.round(x * 4), Math.round(z * 4) + Math.round(y * 4)) < .16) i = (i + (hash2(z, x) < .5 ? 1 : 3)) % 4;
  const fam = CORAL_FAMILIES[i];
  const target = fam[0].clone().lerp(fam[1], smooth(vnoise(x * .14 + 11, z * .14 + 4), .3, .7));
  const hslB = { h: 0, s: 0, l: 0 }, hslT = { h: 0, s: 0, l: 0 };
  base.getHSL(hslB); target.getHSL(hslT);
  const focus = 1 - smooth(Math.hypot(x - FOCUS.x, z - FOCUS.y), 6, 30);
  const height = smooth(y, 4, 26);
  // Keep the model's own light/dark gradient, take the family's hue; vivid in the focus, softer away from it.
  const s = THREE.MathUtils.lerp(hslT.s, hslB.s, .2) * (.84 + .16 * focus);
  const l = THREE.MathUtils.clamp(THREE.MathUtils.lerp(hslB.l, hslT.l, .55) * (.94 + .08 * focus + .05 * height), .2, .82);
  return out.setHSL(hslT.h, Math.min(1, s), l);
}

// ---------------------------------------------------------------- seabed
/** Re-grades the site's sea floor beyond the reef from water-blue to sand → sage silt, with soft patches. */
export function recolourSeabed(scene: THREE.Scene) {
  const seabed = scene.getObjectByName('seabed') as THREE.Mesh | undefined;
  if (!seabed?.isMesh) return;
  seabed.updateMatrixWorld(true);
  const pos = seabed.geometry.getAttribute('position'), col = seabed.geometry.getAttribute('color') as THREE.BufferAttribute;
  if (!pos || !col) return;
  const v = new THREE.Vector3(), c = new THREE.Color(), t = new THREE.Color();
  const stops: [number, THREE.Color][] = [[27, C('#e6dcae')], [34, C('#d3caa3')], [45, C('#a3b094')], [60, C('#6f9189')], [92, C('#487a81')], [130, C('#356f7c')], [190, C('#2a6577')], [400, C('#225c71')]];
  const algae = C('#7f9a6c'), silt = C('#8a8f7c');
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i).applyMatrix4(seabed.matrixWorld);
    const r = Math.hypot(v.x, v.z);
    if (r < 22) continue;
    let k = 0; while (k < stops.length - 2 && r > stops[k + 1][0]) k++;
    const [r0, c0] = stops[k], [r1, c1] = stops[k + 1];
    t.copy(c0).lerp(c1, smooth(r, r0, r1));
    // Patches: algae-tinted and darker silt areas, stronger in the mid-ground.
    const mid = smooth(r, 36, 60) * (1 - smooth(r, 140, 220));
    const p = fbm(v.x * .045, v.z * .045), q = fbm(v.x * .11 + 40, v.z * .11 - 7);
    t.lerp(algae, mid * smooth(p, .52, .75) * .45).lerp(silt, mid * smooth(q, .55, .8) * .3);
    t.multiplyScalar(.94 + (q - .5) * .16);
    // Blend in from the old colours inside 22-30 so the sand pad seam stays where it was.
    c.setRGB(col.getX(i), col.getY(i), col.getZ(i)).lerp(t, smooth(r, 22, 30));
    col.setXYZ(i, c.r, c.g, c.b);
  }
  col.needsUpdate = true;
}

/** Soft sand ripples and low-frequency patches in the fragment shader (seabed and sand pad share it). */
function sandDetail(): TslNode {
  const p = positionWorld.xz;
  const warp = sin(p.y.mul(.13).add(p.x.mul(.05))).mul(2.4).add(sin(p.x.mul(.21).sub(p.y.mul(.07))).mul(1.1));
  const phase = p.x.mul(.62).add(p.y.mul(.42)).mul(2.1).add(warp);
  const crest = pow(sin(phase).mul(.5).add(.5), 3);
  // Fade the ripples where they would alias (far away / grazing angles).
  const fade = float(1).sub(smoothstep(.5, 1.6, fwidth(phase)));
  const r = p.length();
  const ripple = crest.sub(.25).mul(.085).mul(fade).mul(smoothstep(14, 26, r));
  const patch = sin(p.x.mul(.047).add(sin(p.y.mul(.031)).mul(1.7))).mul(sin(p.y.mul(.053).sub(p.x.mul(.019)))).mul(.045);
  const k = float(1).add(ripple).add(patch);
  return vec3(k, k, k.mul(.995));
}

/** Gives the seabed and the reef's sand pad ripples and patches; materials are cloned so nothing else changes. */
export function detailSand(scene: THREE.Scene) {
  for (const name of ['seabed', 'reef-sand-pad']) {
    const mesh = scene.getObjectByName(name) as THREE.Mesh | undefined;
    if (!mesh?.isMesh) continue;
    const source = (Array.isArray(mesh.material) ? mesh.material[0] : mesh.material) as THREE.MeshStandardNodeMaterial;
    const material = source.clone() as THREE.MeshStandardNodeMaterial;
    material.colorNode = sandDetail();
    material.needsUpdate = true;
    mesh.material = material;
  }
}

// ---------------------------------------------------------------- island stone
/**
 * Per-facet stone colour for the island rocks: lilac-grey and warm sandstone regions, faint strata,
 * algae on upward faces, ambient occlusion in crevices and toward the sand. Geometry becomes flat-faceted.
 */
export function recolourIslandRock(solids: THREE.Mesh[], ground: THREE.Object3D[], rebuild: (m: THREE.Mesh) => void) {
  for (const mesh of solids) {
    let g = mesh.geometry;
    if (g.index) { const n = g.toNonIndexed(); g.dispose(); g = n; }
    g.deleteAttribute('normal'); g.computeVertexNormals();
    if (!g.getAttribute('color')) g.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(g.getAttribute('position').count * 3), 3));
    mesh.geometry = g;
    rebuild(mesh);
  }
  const occluders: THREE.Object3D[] = [...solids, ...ground];
  const ray = new THREE.Raycaster() as THREE.Raycaster & { firstHitOnly?: boolean };
  ray.firstHitOnly = true; ray.far = 7;
  const groundAt = makeGround(ground);
  const lilac = C('#d8bdf0'), sandstone = C('#f4cbb0'), dark = C('#8a78ab'), algae = C('#a9cc8c'), pale = C('#f1e9f6'), ochre = C('#e8b994');
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), n = new THREE.Vector3(), centre = new THREE.Vector3();
  const tangent = new THREE.Vector3(), bit = new THREE.Vector3(), dir = new THREE.Vector3(), o = new THREE.Vector3();
  const col = new THREE.Color();
  // Fixed hemisphere sample set (cosine-ish), rotated into each face frame.
  const samples = [[0, 1, 0], [.6, .75, 0], [-.6, .75, 0], [0, .75, .6], [0, .75, -.6], [.5, .45, .5], [-.5, .45, -.5]].map(s => new THREE.Vector3(...s).normalize());
  for (const mesh of solids) {
    mesh.updateMatrixWorld(true);
    const pos = mesh.geometry.getAttribute('position'), colour = mesh.geometry.getAttribute('color') as THREE.BufferAttribute;
    const normalMatrix = new THREE.Matrix3().getNormalMatrix(mesh.matrixWorld);
    for (let f = 0; f < pos.count; f += 3) {
      a.fromBufferAttribute(pos, f).applyMatrix4(mesh.matrixWorld); b.fromBufferAttribute(pos, f + 1).applyMatrix4(mesh.matrixWorld); c.fromBufferAttribute(pos, f + 2).applyMatrix4(mesh.matrixWorld);
      n.subVectors(b, a).cross(o.subVectors(c, a)); if (n.lengthSq() < 1e-12) continue; n.normalize();
      void normalMatrix;
      centre.copy(a).add(b).add(c).divideScalar(3);
      // Region colour, strata and per-face jitter.
      const region = smooth(fbm(centre.x * .06 + 5, centre.z * .06 - 3), .35, .7);
      col.copy(lilac).lerp(sandstone, region * .6);
      const band = Math.sin(centre.y * .85 + fbm(centre.x * .1, centre.z * .1) * 4);
      col.lerp(ochre, smooth(band, .55, 1) * .3).lerp(pale, smooth(-band, .6, 1) * .35);
      const up = n.y;
      const moss = smooth(up, .55, .9) * (.45 + .55 * smooth(fbm(centre.x * .18 + 9, centre.z * .18 + 2), .3, .65));
      col.lerp(algae, moss * .38);
      // Ambient occlusion from nearby rock and sand.
      tangent.set(1, 0, 0); if (Math.abs(n.x) > .9) tangent.set(0, 0, 1);
      bit.crossVectors(n, tangent).normalize(); tangent.crossVectors(bit, n);
      let open = 0;
      for (const s of samples) {
        dir.copy(tangent).multiplyScalar(s.x).addScaledVector(n, s.y).addScaledVector(bit, s.z).normalize();
        ray.set(o.copy(centre).addScaledVector(n, .06), dir);
        if (!ray.intersectObjects(occluders, false).length) open++;
      }
      const ao = open / samples.length;
      const lift = centre.y - groundAt(centre.x, centre.z);
      const foot = smooth(lift, 0, 3.5);
      col.lerp(dark, Math.min(.6, (1 - ao) * .45 + (1 - foot) * .22 + smooth(-up, .3, .9) * .12));
      col.multiplyScalar(.95 + hash2(centre.x * 3.1, centre.z * 2.7 + centre.y) * .1);
      for (let k = 0; k < 3; k++) colour.setXYZ(f + k, col.r, col.g, col.b);
    }
    colour.needsUpdate = true;
  }
}

/** Calmer, more varied moss and seagrass greens on the island (keeps their gradients). */
export function varyIslandGreens(root: THREE.Object3D) {
  const v = new THREE.Vector3(), c = new THREE.Color(), hsl = { h: 0, s: 0, l: 0 };
  root.traverse(o => {
    const m = o as THREE.Mesh;
    if (!m.isMesh || !/^(moss|seagrass)/.test(m.name)) return;
    const col = m.geometry.getAttribute('color') as THREE.BufferAttribute | undefined, pos = m.geometry.getAttribute('position');
    if (!col || !pos) return;
    m.updateMatrixWorld(true);
    const moss = /^moss/.test(m.name);
    for (let i = 0; i < col.count; i++) {
      v.fromBufferAttribute(pos, i).applyMatrix4(m.matrixWorld);
      c.setRGB(col.getX(i), col.getY(i), col.getZ(i)).getHSL(hsl);
      const n = fbm(v.x * .09 + 21, v.z * .09 - 4);
      // Olive ↔ sea-green families; moss slightly less saturated so the coral leads.
      hsl.h += (n - .5) * .09 - (moss ? .015 : 0);
      hsl.s *= moss ? .78 : .86;
      hsl.l *= moss ? .92 : .97;
      if (!moss && P2) {
        // Round 3b: island seagrass a touch calmer and cooler, so the coral leads and greens sit with the water.
        hsl.h += .018; hsl.s *= .86;
      }
      if (moss && P2) {
        // Round 3b: moss pads calmed from lime toward the island's sage / sea-green palette.
        hsl.h = THREE.MathUtils.lerp(hsl.h, .4 + (n - .5) * .06, .55);
        hsl.s *= .62;
        hsl.l *= .97;
      }
      c.setHSL(hsl.h, hsl.s, hsl.l);
      col.setXYZ(i, c.r, c.g, c.b);
    }
    col.needsUpdate = true;
  });
}

/** Coral of the Blender reef (vertex colours) re-hued into the same clusters as the kit coral. */
export function clusterIslandCoral(root: THREE.Object3D) {
  const v = new THREE.Vector3(), c = new THREE.Color();
  root.traverse(o => {
    const m = o as THREE.Mesh;
    if (!m.isMesh || !/^coral/.test(m.name) || /branches/.test(m.name)) return;
    const col = m.geometry.getAttribute('color') as THREE.BufferAttribute | undefined, pos = m.geometry.getAttribute('position');
    if (!col || !pos) return;
    m.updateMatrixWorld(true);
    for (let i = 0; i < col.count; i++) {
      v.fromBufferAttribute(pos, i).applyMatrix4(m.matrixWorld);
      clusterCoralColour(c.setRGB(col.getX(i), col.getY(i), col.getZ(i)), v.x, v.z, v.y, c, false);
      col.setXYZ(i, c.r, c.g, c.b);
    }
    col.needsUpdate = true;
  });
}

// ---------------------------------------------------------------- wreck
/** Algae on the hull's upward faces and a darker, silted lower hull. */
export function weatherWreck(scene: THREE.Scene) {
  const groundAt = makeGround(['seabed', 'reef-sand-pad'].map(n => scene.getObjectByName(n)).filter((o): o is THREE.Object3D => !!o?.visible));
  const algae = C('#6f8a5a'), silt = C('#5b5a4a');
  const v = new THREE.Vector3(), n = new THREE.Vector3(), c = new THREE.Color(), fv = new THREE.Vector3(), tw = new THREE.Color();
  const WOOD_DARK = C('#54463a'), WOOD_LIGHT = C('#a88f6e'), WOOD_BLEACH = C('#b8ad92'), CANVAS = C('#a59e80'), MOSSY = C('#76794c');
  for (const name of ['wreck-hull', 'fallen-wreck-timbers', 'treasure-chest']) {
    scene.getObjectByName(name)?.traverse(o => {
      const m = o as THREE.Mesh;
      if (!m.isMesh) return;
      const col = m.geometry.getAttribute('color') as THREE.BufferAttribute | undefined, pos = m.geometry.getAttribute('position'), nor = m.geometry.getAttribute('normal');
      if (!col || !pos || !nor) return;
      m.updateMatrixWorld(true);
      const nm = new THREE.Matrix3().getNormalMatrix(m.matrixWorld);
      // Material slot per vertex (hull: 0 timber, 1 sail cloth, 2 growth; timbers: all wood).
      const slotOf = new Uint8Array(col.count);
      for (const g of m.geometry.groups) slotOf.fill(g.materialIndex ?? 0, g.start, Math.min(col.count, g.start + g.count));
      const woodPass = P2 && name !== 'treasure-chest';
      for (let i = 0; i < col.count; i++) {
        v.fromBufferAttribute(pos, i).applyMatrix4(m.matrixWorld);
        n.fromBufferAttribute(nor, i).applyMatrix3(nm).normalize();
        c.setRGB(col.getX(i), col.getY(i), col.getZ(i));
        if (woodPass) {
          // Round 3b: weathered timber instead of blue-grey: warm grey-brown planks, each face its own
          // board tone, keeping the model's own light/dark painting; the sails become faded canvas.
          const f0 = i - (i % 3);
          fv.fromBufferAttribute(pos, f0).applyMatrix4(m.matrixWorld);
          const lum = c.r * .3 + c.g * .55 + c.b * .15;
          if (slotOf[i] === 0) {
            const board = hash2(Math.round(fv.x * 2.1), Math.round(fv.y * 3.3) + Math.round(fv.z * 2.1));
            tw.copy(WOOD_DARK).lerp(WOOD_LIGHT, smooth(lum, .02, .3)).multiplyScalar(.84 + board * .3);
            tw.lerp(WOOD_BLEACH, smooth(n.y, .5, .95) * .25);
            c.lerp(tw, .8);
          } else if (slotOf[i] === 1) c.lerp(tw.copy(CANVAS).multiplyScalar(.72 + lum * .8), .6);
          else c.lerp(MOSSY, .45);
        }
        const growth = smooth(n.y, .35, .85) * (.35 + .65 * smooth(fbm(v.x * .3, v.z * .3), .35, .7));
        c.lerp(algae, growth * (name === 'treasure-chest' ? .2 : .5));
        const low = 1 - smooth(v.y - groundAt(v.x, v.z), 0, 2.2);
        c.lerp(silt, low * .45);
        col.setXYZ(i, c.r, c.g, c.b);
      }
      col.needsUpdate = true;
      if (woodPass) {
        // A soft self-lift (like the coral glow) so the timber's colour still reads on the shaded side.
        const lift = (mat: THREE.Material) => {
          const src = mat as THREE.MeshStandardNodeMaterial & { absorptionNode?: unknown };
          const copy = src.clone() as typeof src;
          copy.absorptionNode = src.absorptionNode;
          copy.emissiveNode = ((src.emissiveNode ?? materialEmissive) as TslNode).add(diffuseColor.rgb.mul(name === 'wreck-hull' ? .16 : .12));
          copy.name = src.name + '-weathered';
          return copy;
        };
        m.material = Array.isArray(m.material) ? m.material.map(lift) : lift(m.material);
      }
    });
  }
}

// ---------------------------------------------------------------- dressing
export type DressingResult = {
  clearance: ((holder: THREE.Group, radius: number, settled?: boolean) => void) | null;
  setQuality: (q: Quality) => void;
  stats: Record<string, number>;
};

type Blocker = { x: number; z: number; r: number };
type ClearItem = { x: number; z: number; r: number; top: number };

/**
 * Builds the surroundings as a handful of merged meshes: boulders + rocks (one mesh, the site's stone
 * material), contact shadows, small props (shells, starfish, urchins), vegetation (seagrass meadows and
 * kelp, swaying) and the wreck's sand berm. Each merged mesh is ordered by importance so lower quality
 * levels simply draw fewer of its triangles.
 */
export function dressSurroundings(scene: THREE.Scene, opts: { solids: THREE.Mesh[]; reef: THREE.Object3D; reefTime: { mul: (v: number) => TslNode }; sway: boolean; causticGlow?: (amount: number) => TslNode }): DressingResult {
  scene.updateMatrixWorld(true);
  const seabed = scene.getObjectByName('seabed') as THREE.Mesh | undefined;
  const pad = scene.getObjectByName('reef-sand-pad') as THREE.Mesh | undefined;
  const groundMeshes = [seabed, pad].filter((m): m is THREE.Mesh => !!m?.isMesh && m.visible);
  let groundFn = makeGround(groundMeshes);
  const groundAt = (x: number, z: number) => groundFn(x, z);
  const stats: Record<string, number> = {};
  const r = rng(424242);

  // Keep-out areas: the reef footprint, the wreck, the chest, existing kit coral.
  const hull = scene.getObjectByName('wreck-hull');
  const hullBox = hull?.visible ? new THREE.Box3().setFromObject(hull) : null;
  const blockers: Blocker[] = [];
  const free = (x: number, z: number, rad: number, pad2 = 0) => {
    for (const b of blockers) if ((b.x - x) ** 2 + (b.z - z) ** 2 < (b.r + rad + pad2) ** 2) return false;
    if (hullBox && x > hullBox.min.x - rad - 2.5 && x < hullBox.max.x + rad + 2.5 && z > hullBox.min.z - rad - 2.5 && z < hullBox.max.z + rad + 2.5) return false;
    return true;
  };
  const clear: ClearItem[] = [];

  // ---- stone: boulders, rocks, pebbles (one merged mesh)
  const stone = new Builder();
  const shadow = new Builder(1);
  const stoneTiers: number[] = []; // vertex counts at the end of each priority tier
  const shadowTiers: number[] = [];
  const shapes = [0, 1, 2, 3, 4, 5].map(i => rockShape(i + 1, i < 3 ? 2 : 1));
  const small = [6, 7, 8, 9].map(i => rockShape(i + 1, 1));
  const tiny = [10, 11, 12].map(i => rockShape(i + 1, 0));
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), sc = new THREE.Vector3(), p = new THREE.Vector3();
  const va = new THREE.Vector3(), vb = new THREE.Vector3(), vc = new THREE.Vector3(), nn = new THREE.Vector3(), cen = new THREE.Vector3();
  const PEBBLE = C('#a7ab95');
  const pal = { side: C('#5c7d86'), warm: C('#77777a'), top: C('#6f9273'), foot: C('#263f4b'), cap: C('#8aa57a') };
  const col = new THREE.Color(), tmp = new THREE.Color();

  /** Adds a rock with world matrix; colours per facet. `tone` 0 = cool background, 1 = warmer foreground. */
  const addRock = (geo: THREE.BufferGeometry, x: number, z: number, w: number, h: number, d: number, yaw: number, tone: number, sinkFrac = .2, withShadow = true) => {
    // Rest on the lowest ground under the footprint, sunk a little so no side lifts off on a slope.
    let low = Infinity;
    for (let k = 0; k < 8; k++) { const ang = k / 8 * Math.PI * 2; low = Math.min(low, groundAt(x + Math.cos(ang + yaw) * w * .85, z + Math.sin(ang + yaw) * d * .85)); }
    low = Math.min(low, groundAt(x, z));
    const baseY = low - h * sinkFrac;
    // Local base sits at y = -0.3 × scale.y.
    q.setFromEuler(e.set((r() - .5) * .16, yaw, (r() - .5) * .16));
    m4.compose(p.set(x, baseY + .3 * h, z), q, sc.set(w, h, d));
    const pos = geo.getAttribute('position');
    const hueShift = (vnoise(x * .05, z * .05) - .5);
    let topY = -Infinity;
    for (let f = 0; f < pos.count; f += 3) {
      va.fromBufferAttribute(pos, f).applyMatrix4(m4); vb.fromBufferAttribute(pos, f + 1).applyMatrix4(m4); vc.fromBufferAttribute(pos, f + 2).applyMatrix4(m4);
      cen.copy(va).add(vb).add(vc).divideScalar(3);
      if (Math.max(va.y, vb.y, vc.y) < groundAt(cen.x, cen.z) - .4) continue; // buried facets are never seen
      nn.subVectors(vb, va).cross(tmpV.subVectors(vc, va)).normalize();
      topY = Math.max(topY, va.y, vb.y, vc.y);
      const lift = cen.y - groundAt(cen.x, cen.z);
      col.copy(pal.side).lerp(pal.warm, .35 + hueShift * .6 + tone * .2);
      const algae = smooth(nn.y, .45, .85) * (.5 + .5 * vnoise(cen.x * .4, cen.z * .4));
      col.lerp(pal.top, algae * .75).lerp(pal.cap, algae * smooth(lift, h * .5, h) * .35);
      const pebble = P2 && !withShadow;
      // Round 3b: loose pebbles stay sand-toned instead of dark specks (they read as litter at home view).
      col.lerp(pal.foot, ((1 - smooth(lift, 0, Math.min(3.2, h * .6))) * .7 + smooth(-nn.y, .2, .8) * .25) * (pebble ? .3 : 1));
      if (pebble) col.lerp(PEBBLE, .35);
      col.multiplyScalar(.9 + hash2(cen.x * 5.3, cen.z * 4.1 + cen.y) * .16 + tone * .06);
      stone.tri(va, vb, vc, col);
    }
    // Contact shadow: a soft dark ellipse conforming to the sand around the base.
    if (withShadow) addShadow(x, z, w * 1.25 + .6, d * 1.25 + .6, yaw, Math.min(.62, .25 + h * .05), w > 4 ? 3 : 2, w > 4 ? 14 : 9);
    return topY;
  };
  const tmpV = new THREE.Vector3();
  const sA = new THREE.Vector3(), sB = new THREE.Vector3(), sC = new THREE.Vector3(), shadowCol = new THREE.Color(0, 0, 0);
  const addShadow = (x: number, z: number, rx: number, rz: number, yaw: number, strength: number, rings = 3, seg = 14) => {
    const cy = Math.cos(yaw), sy = Math.sin(yaw);
    const ptAt = (ring: number, s: number, out: THREE.Vector3) => {
      const f = ring / rings, ang = s / seg * Math.PI * 2;
      const lx = Math.cos(ang) * rx * f, lz = Math.sin(ang) * rz * f;
      const wx = x + lx * cy - lz * sy, wz = z + lx * sy + lz * cy;
      return out.set(wx, groundAt(wx, wz) + .06, wz);
    };
    const alpha = (ring: number) => strength * (1 - smooth(ring / rings, .35, 1));
    for (let ring = 0; ring < rings; ring++) for (let s = 0; s < seg; s++) {
      const s2 = (s + 1) % seg;
      if (ring === 0) { ptAt(0, 0, sA); ptAt(1, s2, sB); ptAt(1, s, sC); shadow.tri(sA, sB, sC, shadowCol, shadowCol, shadowCol, [alpha(0)], [alpha(1)], [alpha(1)]); continue; }
      const a0 = alpha(ring), a1 = alpha(ring + 1);
      ptAt(ring, s, sA); ptAt(ring, s2, sB); ptAt(ring + 1, s2, sC); shadow.tri(sA, sB, sC, shadowCol, shadowCol, shadowCol, [a0], [a0], [a1]);
      ptAt(ring, s, sA); ptAt(ring + 1, s2, sB); ptAt(ring + 1, s, sC); shadow.tri(sA, sB, sC, shadowCol, shadowCol, shadowCol, [a0], [a1], [a1]);
    }
  };

  // Outer ring: clusters around a hero boulder, with kelp stands in the back arcs.
  const kelpSpots: { x: number; z: number; s: number }[] = [];
  const CLUSTERS = 15;
  for (let i = 0; i < CLUSTERS; i++) {
    const ang = (i + r() * .55) / CLUSTERS * Math.PI * 2;
    const dist = 98 + r() * 20;
    const cx = Math.cos(ang) * dist, cz = Math.sin(ang) * dist;
    const heroH = 5 + r() * 5.5, heroW = Math.min(dist - 84, heroH * (1.1 + r() * .45));
    const top = addRock(shapes[i % 3], cx, cz, heroW, heroH, heroW * (.6 + r() * .25), -ang + Math.PI / 2 + (r() - .5) * .6, 0, .16);
    clear.push({ x: cx, z: cz, r: heroW * 1.1, top });
    blockers.push({ x: cx, z: cz, r: heroW * .9 });
    const n = 2 + Math.floor(r() * 3);
    for (let k = 0; k < n; k++) {
      const a2 = r() * Math.PI * 2, d2 = heroW * (.75 + r() * .6);
      const x = cx + Math.cos(a2) * d2, z = cz + Math.sin(a2) * d2;
      const hh = heroH * (.3 + r() * .35), ww = Math.min(Math.hypot(x, z) - 80, hh * (1.1 + r() * .6));
      if (ww < 1) continue;
      const t2 = addRock(shapes[3 + Math.floor(r() * 3)], x, z, ww, hh, ww * (.65 + r() * .3), r() * 6.28, 0);
      clear.push({ x, z, r: ww * 1.1, top: t2 });
    }
    // Kelp grows in the lee of the back clusters (away from the home camera, which looks from +x+z).
    const back = Math.cos(ang - (Math.PI + .57));
    if (back > -.25) kelpSpots.push({ x: cx * .93, z: cz * .93, s: .7 + .3 * Math.max(0, back) });
  }
  stoneTiers.push(stone.vertexCount); shadowTiers.push(shadow.vertexCount);
  // Inner ring (r 74-90): medium boulders between the clusters.
  for (let i = 0; i < 26; i++) {
    const ang = r() * Math.PI * 2, dist = 76 + r() * 14;
    const x = Math.cos(ang) * dist, z = Math.sin(ang) * dist;
    const hh = 1.6 + r() * 2.6, ww = hh * (1.2 + r() * .6);
    if (!free(x, z, ww * .8)) continue;
    const t = addRock(shapes[3 + (i % 3)], x, z, ww, hh, ww * (.6 + r() * .35), r() * 6.28, .3);
    clear.push({ x, z, r: ww * 1.05, top: t }); blockers.push({ x, z, r: ww * .8 });
  }
  stoneTiers.push(stone.vertexCount); shadowTiers.push(shadow.vertexCount);

  // Mid-ground: small rock groups (r 40-74), heights kept below the low swimmers' paths.
  const rockGroups: { x: number; z: number }[] = [];
  for (let g = 0, tries = 0; g < 22 && tries < 400; tries++) {
    const ang = r() * Math.PI * 2, dist = 40 + r() * 34;
    const x = Math.cos(ang) * dist, z = Math.sin(ang) * dist;
    if (!free(x, z, 3.5, 2)) continue;
    g++; rockGroups.push({ x, z });
    const maxH = dist < 58 ? .9 : 2.4;
    const n = 3 + Math.floor(r() * 4);
    for (let k = 0; k < n; k++) {
      const a2 = r() * Math.PI * 2, d2 = r() * 2.8;
      const px = x + Math.cos(a2) * d2, pz = z + Math.sin(a2) * d2;
      const hh = (k === 0 ? .65 : .3 + r() * .4) * maxH, ww = hh * (1.3 + r() * .8);
      const t = addRock(k === 0 ? small[g % 4] : tiny[k % 3], px, pz, ww, hh, ww * (.7 + r() * .3), r() * 6.28, .7, .22);
      clear.push({ x: px, z: pz, r: ww * 1.05, top: t });
    }
    blockers.push({ x, z, r: 3.4 });
  }
  stoneTiers.push(stone.vertexCount); shadowTiers.push(shadow.vertexCount);
  // Pebble scatter: loose stones on the sand between everything.
  let pebbles = 0;
  for (const g of rockGroups) {
    const n = 4 + Math.floor(r() * 5);
    for (let k = 0; k < n; k++) {
      const a2 = r() * Math.PI * 2, d2 = 3 + Math.pow(r(), 1.5) * 4.5, x = g.x + Math.cos(a2) * d2, z = g.z + Math.sin(a2) * d2;
      const ww = .22 + r() * .4;
      if (!free(x, z, ww)) continue;
      pebbles++;
      addRock(tiny[k % 3], x, z, ww, ww * (.45 + r() * .3), ww * (.7 + r() * .3), r() * 6.28, .8, .25, false);
      blockers.push({ x, z, r: ww });
    }
  }
  stats.pebbles = pebbles;
  stoneTiers.push(stone.vertexCount); shadowTiers.push(shadow.vertexCount);
  [...shapes, ...small, ...tiny].forEach(g => g.dispose());

  // ---- wreck berm: sand banked against the hull, sinking into it
  let berm: THREE.Mesh | null = null;
  if (hull && hullBox && seabed) {
    berm = buildBerm(hull as THREE.Mesh, hullBox, groundAt, seabed);
    if (berm) scene.add(berm);
  }
  // Props and plants placed from here on also rest on the berm.
  if (berm) groundFn = makeGround([...groundMeshes, berm]);

  // ---- small props: shells, starfish, urchins (around rock groups and the reef edge)
  const props = new Builder();
  const propTiers: number[] = [];
  const starCols = [C('#e8743f'), C('#d84d5a'), C('#9f6ad0'), C('#f0a548')];
  const urchinBody = C('#4a3462'), urchinTip = C('#a07cc4'), shellA = C('#f3e3c6'), shellB = C('#e3b9a0');
  const addStar = (x: number, z: number, s: number, yaw: number, c: THREE.Color) => {
    const y = groundAt(x, z) + .02, centre = new THREE.Vector3(x, y + .16 * s, z);
    const pts: THREE.Vector3[] = [];
    for (let k = 0; k < 10; k++) {
      const ang = yaw + k / 10 * Math.PI * 2, rr = (k % 2 ? .28 : 1) * s * (k % 2 ? 1 : .85 + hash2(x + k, z) * .3);
      const px = x + Math.cos(ang) * rr, pz = z + Math.sin(ang) * rr;
      pts.push(new THREE.Vector3(px, groundAt(px, pz) + (k % 2 ? .06 : .03) * s + .02, pz));
    }
    const tip = c.clone().lerp(C('#ffd9b0'), .25), mid = c.clone().multiplyScalar(.85);
    for (let k = 0; k < 10; k++) props.tri(centre, pts[(k + 1) % 10], pts[k], mid, k % 2 ? c : tip, k % 2 ? tip : c);
  };
  const addUrchin = (x: number, z: number, s: number) => {
    const body = rockShape(31 + Math.floor(hash2(x, z) * 5), 0);
    const y = groundAt(x, z), m = new THREE.Matrix4().compose(new THREE.Vector3(x, y + .12 * s, z), new THREE.Quaternion(), new THREE.Vector3(s * .5, s * .42, s * .5));
    const pos = body.getAttribute('position');
    for (let f = 0; f < pos.count; f += 3) {
      va.fromBufferAttribute(pos, f).applyMatrix4(m); vb.fromBufferAttribute(pos, f + 1).applyMatrix4(m); vc.fromBufferAttribute(pos, f + 2).applyMatrix4(m);
      props.tri(va, vb, vc, urchinBody);
      // A spine from every upper facet.
      cen.copy(va).add(vb).add(vc).divideScalar(3);
      nn.subVectors(vb, va).cross(tmpV.subVectors(vc, va)).normalize();
      if (nn.y < -.2) continue;
      const tipP = cen.clone().addScaledVector(nn, s * .75);
      const shrink = (v: THREE.Vector3) => v.clone().lerp(cen, .7);
      const a1 = shrink(va), b1 = shrink(vb), c1 = shrink(vc);
      props.tri(a1, b1, tipP, urchinBody, urchinBody, urchinTip); props.tri(b1, c1, tipP, urchinBody, urchinBody, urchinTip); props.tri(c1, a1, tipP, urchinBody, urchinBody, urchinTip);
    }
    body.dispose();
  };
  const addShell = (x: number, z: number, s: number, yaw: number, c: THREE.Color) => {
    const y = groundAt(x, z) + .03, hinge = new THREE.Vector3(x + Math.cos(yaw) * -.45 * s, y + .05, z + Math.sin(yaw) * -.45 * s);
    const ribs = 7, pts: THREE.Vector3[] = [];
    for (let k = 0; k <= ribs; k++) {
      const ang = yaw - 1.1 + k / ribs * 2.2, px = hinge.x + Math.cos(ang) * s, pz = hinge.z + Math.sin(ang) * s;
      pts.push(new THREE.Vector3(px, groundAt(px, pz) + .03 + (k % 2 ? .09 : .02) * s, pz));
    }
    const top = new THREE.Vector3(x, y + .22 * s, z), light = c.clone().lerp(C('#ffffff'), .2), dark = c.clone().multiplyScalar(.8);
    for (let k = 0; k < ribs; k++) { props.tri(hinge, pts[k + 1], top, dark, k % 2 ? light : c, light); props.tri(top, pts[k + 1], pts[k], light, k % 2 ? light : c, k % 2 ? c : light); }
  };
  // Near rock groups first (the most deliberate placements), then the reef's sandy rim.
  for (const g of rockGroups) {
    const n = 2 + Math.floor(r() * 3);
    for (let k = 0; k < n; k++) {
      const a2 = r() * Math.PI * 2, d2 = 2.6 + r() * 2.2, x = g.x + Math.cos(a2) * d2, z = g.z + Math.sin(a2) * d2;
      if (!free(x, z, .9)) continue;
      const roll = r();
      if (roll < .3) addUrchin(x, z, .7 + r() * .35);
      else if (roll < .75) addStar(x, z, .8 + r() * .35, r() * 6.28, starCols[Math.floor(r() * starCols.length)]);
      else addShell(x, z, .55 + r() * .3, r() * 6.28, shellA.clone().lerp(shellB, r()));
      blockers.push({ x, z, r: .9 });
      clear.push({ x, z, r: 1.4, top: groundAt(x, z) + .9 });
    }
  }
  propTiers.push(props.vertexCount);
  for (let i = 0, tries = 0; i < 46 && tries < 900; tries++) {
    const ang = r() * Math.PI * 2, dist = 33 + r() * 30, x = Math.cos(ang) * dist, z = Math.sin(ang) * dist;
    if (!free(x, z, .9, .4)) continue;
    i++;
    const roll = r();
    if (roll < .12) addUrchin(x, z, .6 + r() * .3);
    else if (roll < .55) addStar(x, z, .7 + r() * .35, r() * 6.28, starCols[Math.floor(r() * starCols.length)]);
    else addShell(x, z, .5 + r() * .3, r() * 6.28, shellA.clone().lerp(shellB, r()));
    blockers.push({ x, z, r: .9 });
    clear.push({ x, z, r: 1.4, top: groundAt(x, z) + .9 });
  }
  ((berm?.userData.crest as THREE.Vector3[] | undefined) ?? []).forEach((c, k) => {
    if (k % 5 !== 2) return;
    const out = new THREE.Vector2(c.x - (hullBox!.min.x + hullBox!.max.x) / 2, c.z - (hullBox!.min.z + hullBox!.max.z) / 2).normalize();
    const x = c.x + out.x * (2.4 + r() * 1.5), z = c.z + out.y * (2.4 + r() * 1.5);
    if (k % 2) addStar(x, z, .75 + r() * .25, r() * 6.28, starCols[k % starCols.length]);
    else addShell(x, z, .55 + r() * .2, r() * 6.28, shellA.clone().lerp(shellB, r()));
    clear.push({ x, z, r: 1.4, top: groundAt(x, z) + .9 });
  });
  propTiers.push(props.vertexCount);

  // ---- vegetation: seagrass meadows (mid-ground) and kelp stands (back edge), with sway data
  const veg = new Builder(3);
  const vegTiers: number[] = [];
  const grassCols = P2 ? [C('#4d9152'), C('#639a50'), C('#3f8a6c'), C('#76984c')] : [C('#4f9a4e'), C('#6aa64a'), C('#3f8f6c'), C('#82a345')];
  const addBlade = (bx: number, bz: number, by: number, h: number, w: number, lean: THREE.Vector3, c0: THREE.Color, c1: THREE.Color, sway: number, rootX: number, rootZ: number, segs = 3) => {
    // Tapered blade bending along `lean`; the facing turns with the lean direction.
    const side = new THREE.Vector3(-lean.z, 0, lean.x).normalize();
    const ring: THREE.Vector3[][] = [];
    for (let s = 0; s <= segs; s++) {
      const f = s / segs, bend = f * f, half = w * (1 - f * .85) * .5;
      const c = new THREE.Vector3(bx + lean.x * bend * h, by + f * h, bz + lean.z * bend * h);
      ring.push([c.clone().addScaledVector(side, -half), c.clone().addScaledVector(side, half)]);
    }
    const colAt = (f: number) => c0.clone().lerp(c1, f);
    const ex = (f: number) => [sway * f * f, rootX, rootZ];
    for (let s = 0; s < segs; s++) {
      const f0 = s / segs, f1 = (s + 1) / segs, ca = colAt(f0), cb = colAt(f1);
      if (s === segs - 1) {
        const tipP = ring[s + 1][0].clone().lerp(ring[s + 1][1], .5);
        veg.tri(ring[s][0], ring[s][1], tipP, ca, ca, cb, ex(f0), ex(f0), ex(f1));
      } else {
        veg.tri(ring[s][0], ring[s][1], ring[s + 1][1], ca, ca, cb, ex(f0), ex(f0), ex(f1));
        veg.tri(ring[s][0], ring[s + 1][1], ring[s + 1][0], ca, cb, cb, ex(f0), ex(f1), ex(f1));
      }
    }
  };
  /**
   * Round 3b kelp leaf: a broad, drooping blade (rises from the stipe, then hangs), folded along a darker
   * midrib with lighter rims, so a stand reads as leafy fronds instead of a spiky fishbone.
   */
  const lA = new THREE.Vector3(), lB = new THREE.Vector3(), lC = new THREE.Vector3(), lD = new THREE.Vector3();
  const addKelpLeaf = (ox: number, oz: number, oy: number, len: number, ang: number, c0: THREE.Color, c1: THREE.Color, lw: number, rootX: number, rootZ: number, h: number) => {
    const dx = Math.cos(ang), dz = Math.sin(ang), sx = -dz, sz = dx;
    const curl = (h - .5) * .35, width = len * (.24 + h * .08), SEG = 4;
    const rail: THREE.Vector3[][] = [];
    const cols: THREE.Color[][] = [];
    for (let k = 0; k <= SEG; k++) {
      const f = k / SEG;
      const along = len * .78 * f, rise = len * (.5 * f - .85 * f * f), side = len * curl * f * f;
      const cx = ox + dx * along + sx * side, cy = oy + rise, cz = oz + dz * along + sz * side;
      const half = width * .5 * Math.pow(Math.max(0, Math.sin(Math.PI * (.1 + .9 * f))), .7) + (k === 0 ? .06 : 0);
      const lift = half * .32;
      rail.push([new THREE.Vector3(cx - sx * half, cy + lift, cz - sz * half), new THREE.Vector3(cx, cy, cz), new THREE.Vector3(cx + sx * half, cy + lift, cz + sz * half)]);
      const body = c0.clone().lerp(c1, f * .7).multiplyScalar(.7), rim = body.clone().lerp(KELP_RIM, .28 + .14 * f), rib = body.clone().multiplyScalar(.72);
      cols.push([rim, rib, rim]);
    }
    const ex = (k: number) => [lw + Math.min(.6, len * .12) * (k / SEG) ** 2, rootX, rootZ];
    for (let k = 0; k < SEG; k++) {
      const a = rail[k], b2 = rail[k + 1], ca = cols[k], cb = cols[k + 1], e0 = ex(k), e1 = ex(k + 1);
      for (const [o, m] of [[0, 1], [1, 2]] as const) {
        lA.copy(a[o]); lB.copy(a[m]); lC.copy(b2[m]); lD.copy(b2[o]);
        if (k === SEG - 1) { veg.tri(lA, lB, lC, ca[o], ca[m], cb[m], e0, e0, e1); continue; }
        veg.tri(lA, lB, lC, ca[o], ca[m], cb[m], e0, e0, e1);
        veg.tri(lA, lC, lD, ca[o], cb[m], cb[o], e0, e1, e1);
      }
    }
  };
  const lean = new THREE.Vector3();
  const addClump = (x: number, z: number, scale: number, base: THREE.Color) => {
    const y = groundAt(x, z) - .08, n = 7 + Math.floor(r() * 5);
    const dark = base.clone().multiplyScalar(.72), light = base.clone().lerp(C('#e2f0a0'), .38);
    for (let k = 0; k < n; k++) {
      const a = r() * Math.PI * 2, d = r() * .45 * scale;
      lean.set(Math.cos(a), 0, Math.sin(a)).multiplyScalar(.15 + r() * .25);
      const h = (.7 + r() * .7) * scale;
      addBlade(x + Math.cos(a) * d, z + Math.sin(a) * d, y, h, .3 * scale, lean, dark, light, .22 * h, x, z);
    }
  };
  // Meadows: patches of clumps, denser in the middle; kept to the mid-ground sand.
  for (let m = 0, tries = 0; m < 12 && tries < 300; tries++) {
    const ang = r() * Math.PI * 2, dist = 38 + r() * 32, mx = Math.cos(ang) * dist, mz = Math.sin(ang) * dist;
    if (!free(mx, mz, 4, 1)) continue;
    m++;
    const base = grassCols[Math.floor(vnoise(mx * .05, mz * .05) * grassCols.length) % grassCols.length];
    const n = 46 + Math.floor(r() * 24), spread = 4.2 + r() * 3;
    for (let k = 0; k < n; k++) {
      const a = r() * Math.PI * 2, d = Math.sqrt(r()) * spread, x = mx + Math.cos(a) * d, z = mz + Math.sin(a) * d;
      if (!free(x, z, .5)) continue;
      const scale = (1.05 - d / spread * .5) * (dist < 56 ? 1.1 : 1.6);
      addClump(x, z, scale, base.clone().multiplyScalar(.9 + r() * .2));
      clear.push({ x, z, r: 1.2 * scale, top: groundAt(x, z) + 1.5 * scale });
    }
    blockers.push({ x: mx, z: mz, r: spread * .8 });
    if (m === 6) vegTiers.push(veg.vertexCount);
  }
  vegTiers.push(veg.vertexCount);
  // Kelp: tall golden-olive stipes with alternating blades.
  const kelpBase = C('#4c5a26'), kelpTip = C('#b3a34a');
  for (const spot of kelpSpots) {
    const n = Math.round(8 + spot.s * 8);
    for (let k = 0; k < n; k++) {
      const a = r() * Math.PI * 2, d = 3 + r() * 9, x = spot.x + Math.cos(a) * d, z = spot.z + Math.sin(a) * d;
      if (Math.hypot(x, z) < 87 || !free(x, z, .8)) continue;
      const y = groundAt(x, z) - .2, h = (13 + r() * 13) * spot.s, tipSway = Math.min(1.8, h * .08);
      lean.set(r() - .5, 0, r() - .5).multiplyScalar(.12);
      addBlade(x, z, y, h, .45, lean, kelpBase, kelpTip, tipSway, x, z, 8);
      const blades = Math.floor(h / .85);
      for (let b = 1; b < blades; b++) {
        const f = b / blades, side = b % 2 ? 1 : -1, ang2 = a + side * 1.4 + r() * .4;
        const by = y + f * h, ox = x + lean.x * f * f * h, oz = z + lean.z * f * f * h;
        const leafLean = new THREE.Vector3(Math.cos(ang2), 0, Math.sin(ang2)).multiplyScalar(.9);
        const c0 = kelpBase.clone().lerp(kelpTip, f), c1 = kelpTip.clone().lerp(C('#d6c36a'), .3 * f);
        // Leaf blades ride with the stipe: they share its sway weight at their attachment height.
        const lw = tipSway * f * f;
        const leafLen = (2.1 + r() * 1.2) * (1 - f * .35);
        if (KELP_CLASSIC) {
          const before = veg.extra.length;
          addBlade(ox, oz, by, leafLen, .75, leafLean, c0, c1, 0, x, z, 2);
          for (let i = before; i < veg.extra.length; i += 3) veg.extra[i] = lw + veg.extra[i];
        } else addKelpLeaf(ox, oz, by, leafLen * 1.35, ang2, c0, c1, lw, x, z, hash2(x * 3.1 + b, z * 2.3 - b));
      }
      clear.push({ x, z, r: 3.2 + tipSway * 1.4, top: y + h + .6 });
    }
  }
  // Wreck growth: seagrass tufts along the berm crest and a few shells and starfish settled on it.
  const crest = (berm?.userData.crest as THREE.Vector3[] | undefined) ?? [];
  let wreckBits = 0;
  crest.forEach((c, k) => {
    if (k % 3 || hash2(c.x, c.z) < .3) return;
    const out = new THREE.Vector2(c.x - (hullBox!.min.x + hullBox!.max.x) / 2, c.z - (hullBox!.min.z + hullBox!.max.z) / 2).normalize();
    const x = c.x + out.x * (.9 + r() * 1.2), z = c.z + out.y * (.9 + r() * 1.2);
    addClump(x, z, .8 + r() * .35, grassCols[k % grassCols.length].clone().multiplyScalar(.9));
    clear.push({ x, z, r: 1.1, top: groundAt(x, z) + 1.4 });
    wreckBits++;
  });
  // Round 3b wreck life: barnacle clusters on the lower hull sides, olive weed and a few small soft
  // corals on its upward timbers (merged into the existing props / vegetation meshes: no new draw calls).
  if (P2 && hull?.visible && (hull as THREE.Mesh).isMesh) {
    const hm = hull as THREE.Mesh, hp = hm.geometry.getAttribute('position');
    hm.updateMatrixWorld(true);
    const wood = hm.geometry.groups.find(g => (g.materialIndex ?? 0) === 0) ?? { start: 0, count: hp.count };
    const barnShell = C('#d8d0b8'), barnDark = C('#5d5548'), weedA = C('#56622c'), weedB = C('#a39a4e');
    const bA = new THREE.Vector3(), bB = new THREE.Vector3(), bC = new THREE.Vector3(), bN = new THREE.Vector3(), bP = new THREE.Vector3();
    const t1 = new THREE.Vector3(), t2 = new THREE.Vector3();
    const addBarnacle = (p0: THREE.Vector3, nrm: THREE.Vector3, rad: number) => {
      t1.set(0, 1, 0).cross(nrm); if (t1.lengthSq() < 1e-4) t1.set(1, 0, 0); t1.normalize(); t2.crossVectors(nrm, t1);
      const ring: THREE.Vector3[] = [], rim: THREE.Vector3[] = [];
      for (let k = 0; k < 5; k++) {
        const a = k / 5 * Math.PI * 2;
        ring.push(p0.clone().addScaledVector(t1, Math.cos(a) * rad).addScaledVector(t2, Math.sin(a) * rad).addScaledVector(nrm, -rad * .15));
        rim.push(p0.clone().addScaledVector(t1, Math.cos(a) * rad * .45).addScaledVector(t2, Math.sin(a) * rad * .45).addScaledVector(nrm, rad * .8));
      }
      const pit = p0.clone().addScaledVector(nrm, rad * .45);
      for (let k = 0; k < 5; k++) {
        const k2 = (k + 1) % 5;
        props.tri(ring[k], ring[k2], rim[k2], barnShell, barnShell, barnShell);
        props.tri(ring[k], rim[k2], rim[k], barnShell, barnShell, barnShell);
        props.tri(rim[k], rim[k2], pit, barnShell, barnShell, barnDark);
      }
    };
    let barnacles = 0, weeds = 0, corals = 0;
    const coralCols = [C('#9b7ae2'), C('#b78be8'), C('#f2904c')];
    for (let f = wood.start; f + 2 < wood.start + wood.count; f += 3) {
      bA.fromBufferAttribute(hp, f).applyMatrix4(hm.matrixWorld); bB.fromBufferAttribute(hp, f + 1).applyMatrix4(hm.matrixWorld); bC.fromBufferAttribute(hp, f + 2).applyMatrix4(hm.matrixWorld);
      bN.subVectors(bB, bA).cross(tmpV.subVectors(bC, bA));
      const area = bN.length() * .5; if (area < .02) continue;
      bN.normalize(); bP.copy(bA).add(bB).add(bC).divideScalar(3);
      const lift = bP.y - groundAt(bP.x, bP.z), h = hash2(bP.x * 1.7 + 3.1, bP.z * 1.3 + bP.y * 2.9);
      if (Math.abs(bN.y) < .55 && lift > -.1 && lift < 2.4 && h < .16 && barnacles < 70) {
        // A small cluster of three, biggest first, all on this face.
        for (let k = 0; k < 3; k++) {
          const u = hash2(h * 91 + k, bP.y + k * 7), w = hash2(bP.x + k * 3, h * 53 - k);
          const q2 = bA.clone().lerp(bB, u * .8).lerp(bC, w * .6);
          addBarnacle(q2.addScaledVector(bN, .02), bN, (.2 - k * .045) * (.8 + u * .4));
        }
        barnacles++;
      } else if (bN.y > .6 && lift > .4 && h > .9 && weeds < 18) {
        // Olive weed tufts on upward timbers, swaying with the current.
        const n2 = 4 + Math.floor(h * 30) % 3;
        for (let k = 0; k < n2; k++) {
          const a = hash2(bP.x + k * 1.3, bP.z - k) * Math.PI * 2;
          lean.set(Math.cos(a), 0, Math.sin(a)).multiplyScalar(.25 + hash2(k, h) * .3);
          const hh = .9 + hash2(bP.z + k, bP.x) * 1.1;
          addBlade(bP.x + Math.cos(a) * .12, bP.z + Math.sin(a) * .12, bP.y - .03, hh, .2, lean, weedA, weedB, .3 * hh, bP.x, bP.z, 3);
        }
        weeds++;
      } else if (bN.y > .6 && lift > .6 && h > .86 && h <= .9 && corals < 4) {
        // A few small soft corals in the wreck flank's violet family (one warm accent).
        const base = coralCols[corals % coralCols.length], light = base.clone().lerp(C('#ffe6f0'), .3), dark = base.clone().multiplyScalar(.7);
        for (let k = 0; k < 6; k++) {
          const a = k / 6 * Math.PI * 2 + h * 9;
          lean.set(Math.cos(a), 0, Math.sin(a)).multiplyScalar(.3);
          addBlade(bP.x, bP.z, bP.y - .03, .7 + hash2(k, bP.x) * .45, .26, lean, dark, light, .06, bP.x, bP.z, 2);
        }
        corals++;
      }
    }
    stats.wreckBarnacles = barnacles; stats.wreckWeed = weeds; stats.wreckCorals = corals;
  }
  stats.wreckGrass = wreckBits;
  vegTiers.push(veg.vertexCount);


  // ---- meshes
  const meshes: THREE.Mesh[] = [];
  const stoneSrc = (scene.getObjectByName('distant-reefs') as THREE.Mesh | undefined)?.material as THREE.Material | undefined;
  const stoneMat = stoneSrc ?? new THREE.MeshStandardNodeMaterial({ vertexColors: true, flatShading: true, roughness: .95 });
  const stoneMesh = new THREE.Mesh(stone.geometry(), stoneMat); stoneMesh.name = 'scene-stone';
  const shadowGeo = shadow.geometry('shadowAlpha');
  const shadowMat = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, color: '#0c2a36', side: THREE.DoubleSide });
  shadowMat.opacityNode = attribute('shadowAlpha', 'float');
  shadowMat.polygonOffset = true; shadowMat.polygonOffsetFactor = -2; shadowMat.polygonOffsetUnits = -2;
  const shadowMesh = new THREE.Mesh(shadowGeo, shadowMat); shadowMesh.name = 'scene-contact-shadows'; shadowMesh.renderOrder = 1;
  const propMat = new THREE.MeshStandardNodeMaterial({ vertexColors: true, flatShading: true, roughness: .7, metalness: 0, side: THREE.DoubleSide });
  if (opts.causticGlow) propMat.emissiveNode = opts.causticGlow(.04);
  const propMesh = new THREE.Mesh(props.geometry(), propMat); propMesh.name = 'scene-props';
  const vegGeo = veg.geometry('reefSway');
  const vegMat = new THREE.MeshStandardNodeMaterial({ vertexColors: true, flatShading: true, roughness: .72, metalness: 0, side: THREE.DoubleSide });
  if (opts.sway) {
    const s = attribute('reefSway', 'vec3');
    const phase = opts.reefTime.mul(.62).sub(s.y.mul(.11)).sub(s.z.mul(.07));
    const d = vec3(sin(phase).add(sin(phase.mul(2.13).add(s.z.mul(.35))).mul(.28)), 0, cos(phase.mul(.77).add(s.y.mul(.23))).mul(.55));
    // Animals passing near part the meadows and kelp a little (reef-night.ts). The mesh sits at the world
    // origin with an identity matrix, so its local positions are world positions.
    vegMat.positionNode = positionLocal.add(d.mul(s.x)).add(vegetationBend(positionLocal, s.x.mul(3)));
  }
  vegMat.emissiveNode = (opts.causticGlow ? opts.causticGlow(.024) : vec3(0)).add(vec3(.02, .035, .015).mul(clamp(positionWorld.y.sub(-1), 0, 20).mul(.05)));
  void abs; void max; void uniform;
  const vegMesh = new THREE.Mesh(vegGeo, vegMat); vegMesh.name = 'scene-vegetation';
  for (const m of [stoneMesh, shadowMesh, propMesh, vegMesh]) { m.matrixAutoUpdate = false; m.updateMatrix(); scene.add(m); meshes.push(m); }
  // The old distant reef slabs are replaced (hidden, never deleted).
  const old = scene.getObjectByName('distant-reefs'); if (old) old.visible = false;

  stats.stoneTris = stone.vertexCount / 3; stats.shadowTris = shadow.vertexCount / 3; stats.propTris = props.vertexCount / 3; stats.vegTris = veg.vertexCount / 3;
  stats.bermTris = berm ? ((berm.geometry.index?.count ?? berm.geometry.getAttribute('position').count) / 3) : 0;
  stats.kelpSpots = kelpSpots.length; stats.clearItems = clear.length;

  // Lower quality levels draw fewer triangles of each merged mesh (most important first).
  const ranges: [THREE.Mesh, number[]][] = [[stoneMesh, stoneTiers], [shadowMesh, shadowTiers], [propMesh, propTiers], [vegMesh, vegTiers]];
  const setQuality = (quality: Quality) => {
    for (const [mesh, tiers] of ranges) {
      const total = mesh.geometry.getAttribute('position').count;
      let count = total;
      if (quality === 'low') count = mesh === vegMesh || mesh === propMesh || mesh === shadowMesh ? tiers[0] : tiers[Math.min(1, tiers.length - 1)];
      // QA round 3c: medium (what "Automatic" picks on most screens) now keeps the kelp stands and wreck
      // growth (~19k triangles in the same draw call); `?p2=classic` keeps the old meadows-only medium.
      if (quality === 'medium' && mesh === vegMesh && !P2) count = tiers[Math.min(1, tiers.length - 1)];
      mesh.geometry.setDrawRange(0, count);
    }
  };
  return { clearance: clearanceField(clear), setQuality, stats };
}

/** A low sand bank along the hull's waterline footprint: highest against the hull, fading into the floor. */
function buildBerm(hull: THREE.Mesh, box: THREE.Box3, groundAt: (x: number, z: number) => number, seabed: THREE.Mesh) {
  hull.updateMatrixWorld(true);
  // Footprint: hull vertices close to the sand, as a 2D outline (angle-binned extremes around the centre).
  const pos = hull.geometry.getAttribute('position'), v = new THREE.Vector3();
  const cx = (box.min.x + box.max.x) / 2, cz = (box.min.z + box.max.z) / 2;
  const BINS = 48, reach = new Float32Array(BINS);
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i).applyMatrix4(hull.matrixWorld);
    if (v.y - groundAt(v.x, v.z) > 1.6) continue;
    const a = Math.atan2(v.z - cz, v.x - cx), b = Math.floor(((a + Math.PI) / (Math.PI * 2)) * BINS) % BINS;
    reach[b] = Math.max(reach[b], Math.hypot(v.x - cx, v.z - cz));
  }
  // Fill and smooth the outline.
  for (let b = 0; b < BINS; b++) if (!reach[b]) { let k = 1; while (k < BINS && !reach[(b + k) % BINS] && !reach[(b - k + BINS) % BINS]) k++; reach[b] = Math.max(reach[(b + k) % BINS], reach[(b - k + BINS) % BINS]); }
  for (let pass = 0; pass < 2; pass++) { const c = reach.slice(); for (let b = 0; b < BINS; b++) reach[b] = Math.max(c[b], (c[(b + 1) % BINS] + c[b] + c[(b - 1 + BINS) % BINS]) / 3); }
  const sandSrc = (Array.isArray(seabed.material) ? seabed.material[0] : seabed.material) as THREE.Material;
  // Rings: inside the hull (hidden), at the hull edge (crest), then out over 4.5 units into the floor.
  const ringsAt = [-1.6, 0, 1.2, 2.6, 4.1, 5.8];
  const heightAt = [1.55, 1.7, 1.3, .66, .22, -.14];
  const b = new Builder();
  const pts: THREE.Vector3[][] = ringsAt.map((off, ri) => Array.from({ length: BINS }, (_, k) => {
    const a = (k + .5) / BINS * Math.PI * 2 - Math.PI, rr = Math.max(.5, reach[k] + off);
    const x = cx + Math.cos(a) * rr, z = cz + Math.sin(a) * rr;
    const wobble = .75 + .5 * vnoise(x * .5, z * .5);
    return new THREE.Vector3(x, groundAt(x, z) + heightAt[ri] * (ri >= 4 ? 1 : wobble), z);
  }));
  const sandA = C('#ddd1a2'), sandB = C('#cbbf90');
  for (let ri = 0; ri < pts.length - 1; ri++) for (let k = 0; k < BINS; k++) {
    const k2 = (k + 1) % BINS, ca = sandA.clone().lerp(sandB, ri / pts.length), cb = sandA.clone().lerp(sandB, (ri + 1) / pts.length);
    b.tri(pts[ri][k], pts[ri + 1][k], pts[ri + 1][k2], ca, cb, cb);
    b.tri(pts[ri][k], pts[ri + 1][k2], pts[ri][k2], ca, cb, ca);
  }
  const geo = b.geometry();
  // Match the sand colour actually under the berm, so it reads as the same floor.
  const sc = seabed.geometry.getAttribute('color');
  if (sc) {
    const ray = new THREE.Raycaster(); const col = geo.getAttribute('color') as THREE.BufferAttribute, p = geo.getAttribute('position');
    const pad = seabed.parent?.getObjectByName('reef-sand-pad') as THREE.Mesh | undefined;
    const ground = [pad, seabed].filter(Boolean) as THREE.Mesh[];
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i);
      ray.set(new THREE.Vector3(v.x, 200, v.z), new THREE.Vector3(0, -1, 0));
      const hits = ground.flatMap(g => ray.intersectObject(g, false)).sort((x, y) => x.distance - y.distance);
      const hit = hits[0];
      if (!hit?.face) continue;
      const gc = (hit.object as THREE.Mesh).geometry.getAttribute('color');
      if (!gc) continue;
      const c = new THREE.Color(gc.getX(hit.face.a), gc.getY(hit.face.a), gc.getZ(hit.face.a)).multiplyScalar(1.03);
      col.setXYZ(i, c.r, c.g, c.b);
    }
  }
  // Welded, smooth-shaded like the floor around it.
  geo.deleteAttribute('normal');
  const welded = mergeVertices(geo, 1e-3); geo.dispose();
  welded.computeVertexNormals();
  const mesh = new THREE.Mesh(welded, sandSrc);
  mesh.name = 'wreck-sand-berm';
  mesh.userData.crest = pts[1].map(p => p.clone());
  return mesh;
}

/**
 * Route clearance over the new surroundings: a height field that falls away from every item at slope 1,
 * so a creature drifting toward a rock is eased up over it (never snapped) and never pushed down.
 */
function clearanceField(items: ClearItem[]) {
  if (!items.length) return null;
  // Exact cone field (no grid error): items are bucketed so each lookup only visits its neighbourhood.
  const SLOPE = 2.5, BUCKET = 8;
  const buckets = new Map<string, ClearItem[]>();
  const key = (i: number, j: number) => i + ',' + j;
  for (const it of items) {
    const reach = it.r + (it.top + 20) / SLOPE;
    for (let i = Math.floor((it.x - reach) / BUCKET); i <= Math.floor((it.x + reach) / BUCKET); i++)
      for (let j = Math.floor((it.z - reach) / BUCKET); j <= Math.floor((it.z + reach) / BUCKET); j++) {
        let list = buckets.get(key(i, j)); if (!list) buckets.set(key(i, j), list = []); list.push(it);
      }
  }
  const at = (x: number, z: number) => {
    const list = buckets.get(key(Math.floor(x / BUCKET), Math.floor(z / BUCKET)));
    let top = -1e4;
    if (list) for (const it of list) { const h = it.top - Math.max(0, Math.hypot(x - it.x, z - it.z) - it.r) * SLOPE; if (h > top) top = h; }
    return top;
  };
  const margin = 1.2;
  return (holder: THREE.Group, radius: number, settled = false) => {
    const p = holder.position;
    const top = Math.max(at(p.x, p.z), at(p.x + radius, p.z), at(p.x - radius, p.z), at(p.x, p.z + radius), at(p.x, p.z - radius));
    if (top < -1e3) return;
    const minY = top + radius * .85 + margin;
    if (settled) { if (p.y < minY) p.y = minY; return; }
    const k = 1.5, d = p.y - minY;
    if (d < k) p.y = minY + (d > -k ? (d + k) * (d + k) / (4 * k) : 0);
  };
}

export type { Quality as DressingQuality };
