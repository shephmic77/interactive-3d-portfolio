import * as THREE from 'three/webgpu';
import { Fn, If, abs, int, attribute, clamp, dot, float, length, mix, normalView, positionViewDirection, pow, sin, smoothstep, uniform, uniformArray, vec3 } from 'three/tsl';

/**
 * Night dive (bioluminescent reef) and animal-aware vegetation, shared by the scene modules.
 *
 * Night: one eased 0..1 uniform (`night`) blends every night-aware shader at once (water column and fog,
 * light shafts, marine snow → plankton, coral and anemone tips, caustics) while the controller below
 * lerps the scene lights, the jellyfish glow, the submarine's headlight and the bloom. No extra passes,
 * no new lights; one extra draw call (the headlight cone), only while the night is on.
 *
 * Vegetation bend: up to 8 nearby animals (lagged position + radius of influence) in one uniform array.
 * Kelp, seagrass meadows and the island seagrass push their upper vertices away from them in the vertex
 * shader. The CPU side visits each creature once per frame (a small grid lookup); nothing else.
 */

type TslNode = ReturnType<typeof float>;
const query = () => (typeof location === 'undefined' ? new URLSearchParams() : new URLSearchParams(location.search));

/** 0 = day, 1 = night (eased). */
export const night = uniform(0);
/** Swim clock (stops with pause / calm water / reduced motion) for the gentle twinkles. */
export const nightClock = uniform(0);
/** Caustics fade to a faint moonlit shimmer at night (multiplies the existing caustic strengths). */
export const nightCaustic = uniform(1);
/** The reef's gentle day-time self-glow dims at night, so the fluorescent tips carry the light. */
export const nightSelfGlow = uniform(1);

/** `?night=1` starts in night mode, `?night=0` in day; otherwise the saved setting. */
export function nightFromUrl(): boolean | null {
  const value = query().get('night');
  return value === null ? null : value === '1' || value === 'true' || value === 'on';
}

const hash = (n: TslNode) => sin(n.mul(127.1).add(311.7)).mul(43758.5453).fract();

/**
 * Fluorescent tips for coral and anemones at night: a fraction of the pieces (by `seed`) light up toward
 * their tips (`w` = 0 at the base, 1 at the tip) in a softened fluorescent version of their own colour,
 * breathing slowly. Returns an emissive term (zero by day).
 */
export function nightTipGlow(base: TslNode, w: TslNode, seed: TslNode, share = .55, strength = 1.15): TslNode {
  const h = hash(seed);
  const pick = float(1).sub(smoothstep(share - .04, share + .04, h));
  const tip = smoothstep(.35, 1, w);
  // Lean every colour toward cyan / sea green / soft violet, so the reef glows as one family.
  const palette = mix(mix(vec3(.05, .75, 1.0), vec3(.2, 1.0, .5), smoothstep(.2, .45, h)), vec3(.62, .3, 1.0), smoothstep(.45, .6, h));
  const glow = mix(palette, base, .2);
  const breathe = float(.72).add(sin(nightClock.mul(.55).add(h.mul(40))).mul(.28));
  return glow.mul(pow(tip, 1.5)).mul(pick).mul(breathe).mul(night).mul(strength) as unknown as TslNode;
}

// ---- Vegetation bend -------------------------------------------------------------------------------
export const BEND_SLOTS = 8;
const slotValues = Array.from({ length: BEND_SLOTS }, () => new THREE.Vector4(0, -1e4, 0, 0));
/** xyz = lagged animal centre (world), w = radius of influence (0 = empty slot). */
export const bendSlots = uniformArray(slotValues, 'vec4');
/** 0 turns the whole bend off (low quality, `?bend=classic`); the shader branch then skips the loop. */
export const bendOn = uniform(0);
export const bendRequested = () => query().get('bend') !== 'classic';

/**
 * World-space push for a vegetation vertex at world position `p`; `reach` is how far (world units) that
 * vertex may move at full influence: the blade's own sway weight, so bases stay put and tips part most.
 */
export const vegetationBend = Fn(([p, reach]: [TslNode, TslNode]) => {
  const push = vec3(0, 0, 0).toVar();
  If(bendOn.greaterThan(.001), () => {
    for (let i = 0; i < BEND_SLOTS; i++) {
      const slot = bendSlots.element(int(i));
      const d = p.sub(slot.xyz);
      const r = slot.w.max(1e-3);
      const f = clamp(float(1).sub(dot(d, d).div(r.mul(r))), 0, 1);
      const flat = vec3(d.x, 0, d.z);
      const away = flat.div(length(flat).max(.05));
      // Empty slots have w = 0 and sit far below the floor, so they add nothing.
      push.addAssign(away.mul(f.mul(f)).mul(slot.w.min(1)));
    }
    // Strength 0..1.2 (several animals add up, softly capped), scaled by how far this vertex may move;
    // bent blades also dip a little, so they read as bowing away rather than sliding sideways.
    const amount = length(push);
    const strength = amount.min(1.2).mul(reach.min(1.5)).mul(bendOn);
    const dir = push.div(amount.max(1e-4));
    push.assign(vec3(dir.x.mul(strength), strength.mul(-.3), dir.z.mul(strength)));
  });
  return push;
});

/**
 * CPU side: pick up to 8 animals near vegetation each frame and ease their slots (wake-like lag).
 * `cells` is a coarse 2D grid of vegetation tops; an animal is a candidate when it is within its radius
 * of influence above a cell that holds vegetation.
 */
export function createBendDriver(holders: { object: THREE.Object3D; radius: number }[], vegetation: THREE.Mesh[]) {
  const CELL = 4, HALF = 96, N = Math.ceil(HALF * 2 / CELL);
  const top = new Float32Array(N * N).fill(-1e4);
  const v = new THREE.Vector3();
  for (const mesh of vegetation) {
    mesh.updateWorldMatrix(true, false);
    const pos = mesh.geometry.getAttribute('position');
    const step = Math.max(1, Math.floor(pos.count / 60000));
    for (let i = 0; i < pos.count; i += step) {
      v.fromBufferAttribute(pos, i).applyMatrix4(mesh.matrixWorld);
      const cx = Math.floor((v.x + HALF) / CELL), cz = Math.floor((v.z + HALF) / CELL);
      if (cx < 0 || cz < 0 || cx >= N || cz >= N) continue;
      const k = cz * N + cx; if (v.y > top[k]) top[k] = v.y;
    }
  }
  const topNear = (x: number, z: number) => {
    const cx = Math.floor((x + HALF) / CELL), cz = Math.floor((z + HALF) / CELL);
    let best = -1e4;
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) {
      const i = cx + a, j = cz + b;
      if (i < 0 || j < 0 || i >= N || j >= N) continue;
      const h = top[j * N + i]; if (h > best) best = h;
    }
    return best;
  };
  const state = holders.map(h => ({ ...h, lag: new THREE.Vector3(), weight: 0, seeded: false, reach: THREE.MathUtils.clamp(3 + h.radius * 1.6, 3.5, 7) }));
  const world = new THREE.Vector3();
  const order: typeof state = [];
  let active = 0;
  return {
    /** dt: swim-time step (0 while paused); a big jump (test hook) snaps the lag. */
    update(dt: number) {
      const follow = dt > 1 ? 1 : 1 - Math.exp(-dt / .45);
      const fadeIn = dt > 1 ? 1 : 1 - Math.exp(-dt / .35), fadeOut = dt > 1 ? 1 : 1 - Math.exp(-dt / 1.1);
      order.length = 0;
      for (const s of state) {
        s.object.getWorldPosition(world);
        if (!s.seeded) { s.lag.copy(world); s.seeded = true; } else s.lag.lerp(world, follow);
        const gap = world.y - topNear(world.x, world.z);
        const near = gap < s.reach && gap > -40 ? 1 - THREE.MathUtils.smoothstep(gap, s.reach * .4, s.reach) : 0;
        s.weight += (near - s.weight) * (near > s.weight ? fadeIn : fadeOut);
        if (s.weight > .002) order.push(s);
      }
      order.sort((a, b) => b.weight - a.weight);
      active = Math.min(BEND_SLOTS, order.length);
      for (let i = 0; i < BEND_SLOTS; i++) {
        const s = order[i];
        if (s && i < active) slotValues[i].set(s.lag.x, s.lag.y, s.lag.z, s.reach * Math.min(1, s.weight));
        else slotValues[i].set(0, -1e4, 0, 0);
      }
    },
    clear() { for (const slot of slotValues) slot.set(0, -1e4, 0, 0); for (const s of state) s.weight = 0; active = 0; },
    get active() { return active; },
    /** Test hook: the current slots (lagged centre and radius). */
    slots: () => slotValues.map(s => s.toArray().map(n => +n.toFixed(2))),
  };
}

// ---- Night controller ------------------------------------------------------------------------------
type Quality = 'low' | 'medium' | 'high';
type NightWorld = {
  scene: THREE.Scene;
  animate: (elapsed: number, frameDelta?: number) => unknown;
  setQuality: (value: Quality) => void;
  getCreatureDiagnostics?: () => { key: string; radius: number }[];
};

const DAY_TO_NIGHT = {
  hemi: { sky: new THREE.Color('#7398bc'), ground: new THREE.Color('#0c1a33'), intensity: .8 },
  /** The sun becomes moonlight from the surface: cooler, softer, same direction. */
  key: { color: new THREE.Color('#b8cdee'), scale: .34 },
  /** The cool fill keeps every animal readable. */
  fill: { color: new THREE.Color('#6ea4dc'), scale: 1.55 },
  fog: new THREE.Color('#07122c'),
  /** Jellyfish: a soft violet-cyan inner glow (emissive, on top of the hover response). */
  jelly: new THREE.Color(.22, .22, .46),
};

/** A soft, cheap headlight: one additive open cone in front of the submarine's nose (night only). */
function headlightCone() {
  const length = 1, radius = .36;
  const geometry = new THREE.CylinderGeometry(.05, radius, length, 20, 6, true);
  geometry.translate(0, -length / 2, 0).rotateZ(Math.PI / 2);
  const along = new Float32Array(geometry.getAttribute('position').count);
  const pos = geometry.getAttribute('position');
  for (let i = 0; i < pos.count; i++) along[i] = THREE.MathUtils.clamp(pos.getX(i) / length, 0, 1);
  geometry.setAttribute('beamAlong', new THREE.BufferAttribute(along, 1));
  return geometry;
}

export function createNightDive(world: NightWorld, opts: { calm: () => boolean }) {
  const scene = world.scene;
  const lights: { light: THREE.Light; color: THREE.Color; ground?: THREE.Color; intensity: number; role: 'hemi' | 'key' | 'fill' }[] = [];
  scene.traverse(object => {
    const light = object as THREE.Light;
    if (!light.isLight) return;
    if (light instanceof THREE.HemisphereLight) lights.push({ light, color: light.color.clone(), ground: light.groundColor.clone(), intensity: light.intensity, role: 'hemi' });
    else if (light instanceof THREE.DirectionalLight) lights.push({ light, color: light.color.clone(), intensity: light.intensity, role: light.intensity > 1 ? 'key' : 'fill' });
  });
  const fogDay = scene.fog instanceof THREE.Fog ? scene.fog.color.clone() : null;
  const backgroundDay = scene.background instanceof THREE.Color ? scene.background.clone() : null;

  // Jellyfish skin (its emissive is reset by the aquarium every animate call, so adding after is idempotent).
  const jellyMaterials = new Set<THREE.MeshPhongMaterial>();
  scene.getObjectByName('creature:kaggle')?.traverse(node => {
    const mesh = node as THREE.Mesh;
    if (!mesh.isMesh) return;
    const material = mesh.material as THREE.MeshPhongMaterial;
    if (material?.userData?.creatureSkin && material.emissive) jellyMaterials.add(material);
  });

  // Submarine headlight: a cone parented to the hull's body, from the nose forward (+x in model space).
  const hull = scene.getObjectByName('submarine-hull') as THREE.Mesh | undefined;
  let beam: THREE.Mesh | null = null;
  const beamOpacity = uniform(0);
  if (hull?.parent) {
    hull.geometry.computeBoundingBox();
    const box = hull.geometry.boundingBox!;
    const scale = hull.getWorldScale(new THREE.Vector3()).x || 1;
    const beamLength = 7.5 / scale;
    const material = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false });
    material.colorNode = vec3(1, .9, .68);
    // `blink` (1 at rest) is the aquarium's hover / selection lamp blink.
    const blink = uniform(1);
    material.opacityNode = beamOpacityNode(beamOpacity).mul(blink);
    beam = new THREE.Mesh(headlightCone(), material);
    beam.name = 'submarine-headlight';
    beam.scale.set(beamLength, beamLength * .9, beamLength * .9);
    beam.position.set(box.max.x - (box.max.x - box.min.x) * .06, box.min.y + (box.max.y - box.min.y) * .42, 0);
    beam.rotation.z = -.12;
    beam.visible = false; beam.renderOrder = 4; beam.frustumCulled = false;
    beam.raycast = () => {};
    beam.userData.blink = blink;
    hull.parent.add(beam);
  }

  // Vegetation bend.
  const vegetation: THREE.Mesh[] = [];
  scene.traverse(o => { const m = o as THREE.Mesh; if (m.isMesh && m.visible && (m.name === 'scene-vegetation' || /^seagrass/.test(m.name)) && m.geometry.getAttribute('reefSway')) vegetation.push(m); });
  const radii = new Map((world.getCreatureDiagnostics?.() ?? []).map(d => [d.key, d.radius]));
  const holders: { object: THREE.Object3D; radius: number }[] = [];
  scene.children.forEach(child => { if (child.name.startsWith('creature:')) holders.push({ object: child, radius: radii.get(child.name.slice(9)) ?? 1.5 }); });
  const bendEnabled = bendRequested() && vegetation.length > 0;
  const bend = bendEnabled ? createBendDriver(holders, vegetation) : null;

  let quality: Quality = 'high';
  let target = 0, value = 0, from = 0, start = 0;
  const DURATION = 1500;
  let lastElapsed: number | null = null;

  const apply = (k: number) => {
    value = k;
    const e = k;
    night.value = e;
    nightCaustic.value = 1 - .85 * e;
    nightSelfGlow.value = 1 - .6 * e;
    for (const l of lights) {
      if (l.role === 'hemi') {
        const h = l.light as THREE.HemisphereLight;
        h.color.copy(l.color).lerp(DAY_TO_NIGHT.hemi.sky, e); h.groundColor.copy(l.ground!).lerp(DAY_TO_NIGHT.hemi.ground, e);
        h.intensity = THREE.MathUtils.lerp(l.intensity, DAY_TO_NIGHT.hemi.intensity, e);
      } else {
        const n = l.role === 'key' ? DAY_TO_NIGHT.key : DAY_TO_NIGHT.fill;
        l.light.color.copy(l.color).lerp(n.color, e); l.light.intensity = l.intensity * THREE.MathUtils.lerp(1, n.scale, e);
      }
    }
    if (fogDay && scene.fog instanceof THREE.Fog) scene.fog.color.copy(fogDay).lerp(DAY_TO_NIGHT.fog, e);
    if (backgroundDay && scene.background instanceof THREE.Color) scene.background.copy(backgroundDay).lerp(DAY_TO_NIGHT.fog, e);
    beamOpacity.value = e;
    if (beam) beam.visible = e > .01;
    document.documentElement.classList.toggle('reef-night', target > .5);
  };

  // Night tint after the aquarium's own per-frame material update; bend slots from the creature positions.
  const animate = world.animate.bind(world);
  world.animate = (elapsed: number, frameDelta?: number) => {
    const result = animate(elapsed, frameDelta);
    nightClock.value = elapsed;
    if (value > 0) for (const m of jellyMaterials) {
      m.emissive.r += DAY_TO_NIGHT.jelly.r * value; m.emissive.g += DAY_TO_NIGHT.jelly.g * value; m.emissive.b += DAY_TO_NIGHT.jelly.b * value;
    }
    if (bend && quality !== 'low') {
      const dt = lastElapsed === null ? 2 : Math.abs(elapsed - lastElapsed);
      bend.update(dt);
    }
    lastElapsed = elapsed;
    return result;
  };
  const setQuality = world.setQuality.bind(world);
  world.setQuality = (next: Quality) => {
    quality = next; setQuality(next);
    bendOn.value = bend ? (next === 'low' ? 0 : next === 'medium' ? .8 : 1) : 0;
    if (bend && next === 'low') bend.clear();
  };
  bendOn.value = bend ? 1 : 0;

  return {
    get on() { return target > .5; },
    get value() { return value; },
    /** Start (or finish instantly) the transition. */
    set(on: boolean, instant = false) {
      target = on ? 1 : 0;
      if (instant || opts.calm()) { apply(target); return; }
      from = value; start = performance.now();
    },
    /** Advance the transition (real time); returns true while it is still running. */
    tick(now: number) {
      if (value === target) return false;
      const t = Math.min(1, (now - start) / DURATION);
      const eased = t * t * (3 - 2 * t);
      apply(t >= 1 ? target : from + (target - from) * eased);
      return value !== target;
    },
    bend,
  };
}

/** Headlight opacity: bright at the lamp, fading along the beam, softest where the cone is seen edge-on. */
function beamOpacityNode(strength: ReturnType<typeof uniform<number>>) {
  const along = attribute('beamAlong', 'float');
  const edge = pow(abs(dot(normalView, positionViewDirection)), 1.6);
  const fade = pow(float(1).sub(along), 2.2).mul(smoothstep(0, .12, along));
  return fade.mul(edge).mul(.12).mul(strength);
}
