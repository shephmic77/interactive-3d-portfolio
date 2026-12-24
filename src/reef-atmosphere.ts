import * as THREE from 'three/webgpu';
import { abs, atan, attribute, materialColor, vec4, cameraPosition, clamp, color, dot, exp, float, fog, instancedBufferAttribute, length, max, mix, mod,
  normalView, normalize, positionViewDirection, positionWorld, pow, sin, cos, smoothstep, uniform, uv, varying, vec2, vec3 } from 'three/tsl';
import type { ShaderNodeObject } from 'three/tsl';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { night, nightClock } from './reef-night';

/**
 * Underwater atmosphere: softer volumetric-looking light shafts, drifting marine snow and a few bubble streams.
 * Every motion is a closed-form function of the elapsed time handed to `update`, so the application's pause,
 * calm-water and reduced-motion handling (which freeze that clock) keep these effects still as well.
 * `?fxv=classic` skips this layer entirely so the previous look can be compared side by side.
 */
export const atmosphereDisabled = typeof location !== 'undefined'
  && new URLSearchParams(location.search).get('fxv') === 'classic';

/**
 * Round-3 water look (layered water column, depth haze, distant ridges, lit marine snow, softer god rays).
 * `?atmo=classic` keeps the round-2 atmosphere exactly, for A/B comparison.
 */
export const atmoClassic = typeof location !== 'undefined'
  && new URLSearchParams(location.search).get('atmo') === 'classic';

export type AtmosphereQuality = 'low' | 'medium' | 'high';

const hash = (n: number) => THREE.MathUtils.euclideanModulo(Math.sin(n * 127.1 + 311.7) * 43758.5453, 1);

/** A soft round flake; marine snow reads as out-of-focus specks rather than hard dots. */
function flakeTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const ctx = c.getContext('2d')!;
  const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.28, 'rgba(255,255,255,.75)');
  g.addColorStop(.62, 'rgba(255,255,255,.16)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

/** A stylised bubble: clear centre, bright rim and a small highlight, in the game-like reef style. */
function bubbleTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const ctx = c.getContext('2d')!;
  const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 30);
  g.addColorStop(0, 'rgba(255,255,255,.10)'); g.addColorStop(.66, 'rgba(255,255,255,.22)');
  g.addColorStop(.86, 'rgba(255,255,255,.95)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(32, 32, 30, 0, Math.PI * 2); ctx.fill();
  const h = ctx.createRadialGradient(23, 22, 0, 23, 22, 9);
  h.addColorStop(0, 'rgba(255,255,255,.95)'); h.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = h; ctx.beginPath(); ctx.arc(23, 22, 9, 0, Math.PI * 2); ctx.fill();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

export type AtmosphereOptions = {
  /** The scene's existing 'light-shafts' group; its beams are rebuilt as one softer, crossed-plane mesh. */
  shafts?: THREE.Group;
  /** The scene's existing 'motes' sprite cloud, replaced by the marine snow while this layer is on. */
  motes?: THREE.Object3D | null;
  /** World-space points bubbles rise from (wreck, chest, reef vents). */
  bubbleSources: THREE.Vector3[];
};

export function createReefAtmosphere(scene: THREE.Scene, options: AtmosphereOptions) {
  const time = uniform(0);
  const disposables: { dispose(): void }[] = [];
  const root = new THREE.Group(); root.name = 'reef-atmosphere'; scene.add(root);

  // ---- Light shafts: each existing beam becomes two crossed planes in one merged draw. The beams fade
  // when seen edge-on, near the camera and into the sand, and carry slow ripple streaks from the surface.
  let shaftMesh: THREE.Mesh | null = null;
  const hiddenBeams: THREE.Object3D[] = [];
  if (options.shafts && options.shafts.children.length) {
    const parts: THREE.BufferGeometry[] = [];
    options.shafts.children.forEach((child, index) => {
      const beam = child as THREE.Mesh;
      const source = beam.geometry as THREE.BufferGeometry;
      const baseOpacity = ((beam.material as THREE.MeshBasicMaterial).opacity ?? .04);
      beam.updateMatrix();
      for (let plane = 0; plane < 2; plane++) {
        const geometry = source.clone();
        if (plane === 1) geometry.scale(.62, 1, 1).rotateY(Math.PI / 2);
        geometry.applyMatrix4(beam.matrix);
        const info = new Float32Array(geometry.getAttribute('position').count * 2);
        for (let i = 0; i < info.length; i += 2) {
          info[i] = baseOpacity * (plane ? 1.4 : 2.1);
          info[i + 1] = hash(index * 3.1 + plane) * 6.28;
        }
        geometry.setAttribute('beamInfo', new THREE.BufferAttribute(info, 2));
        parts.push(geometry);
      }
      hiddenBeams.push(beam);
    });
    const merged = mergeGeometries(parts, false);
    parts.forEach(part => part.dispose());
    if (merged) {
      const material = new THREE.MeshBasicNodeMaterial({ color: '#b7e2d6', transparent: true, depthWrite: false,
        blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false });
      const info = attribute('beamInfo', 'vec2');
      const u = uv().x, v = uv().y;
      const intoSand = smoothstep(-1.5, 11, positionWorld.y);
      const facing = smoothstep(.06, .42, abs(dot(normalView, positionViewDirection)));
      const distance = length(positionWorld.sub(cameraPosition));
      const nearFade = smoothstep(5, 22, distance);
      const farFade = float(1).sub(smoothstep(120, 240, distance));
      if (atmoClassic) {
        const across = pow(sin(u.mul(Math.PI)), 2.4);
        const along = pow(smoothstep(-.05, .8, v), .7);
        const ripple = sin(u.mul(7.1).add(time.mul(.31)).add(info.y)).mul(.5).add(.5)
          .mul(sin(u.mul(12.7).sub(time.mul(.23)).add(info.y.mul(1.7)).add(v.mul(2.2))).mul(.5).add(.5));
        const streaks = float(.6).add(ripple.mul(.4));
        const pulse = float(.86).add(sin(time.mul(.27).add(info.y.mul(3))).mul(.14));
        material.opacityNode = info.x.mul(across).mul(along).mul(intoSand).mul(streaks).mul(pulse)
          .mul(facing).mul(nearFade).mul(farFade);
      } else {
        // A soft core with long feathered edges (no hard band), brightest near the surface and slowly
        // breathing; the faint ripple streaks drift sideways as if cast by moving surface waves.
        const centred = u.sub(.5).mul(2);
        const across = exp(centred.mul(centred).mul(-3.2)).sub(.04).max(0);
        const along = pow(smoothstep(-.08, .92, v), .85);
        const drift = u.mul(5.3).add(time.mul(.22)).add(info.y).add(sin(v.mul(3.1).add(time.mul(.17))).mul(.6));
        const ripple = sin(drift).mul(.5).add(.5).mul(sin(u.mul(9.7).sub(time.mul(.15)).add(info.y.mul(1.7))).mul(.5).add(.5));
        const streaks = float(.78).add(ripple.mul(.3));
        const pulse = float(.78).add(sin(time.mul(.21).add(info.y.mul(3))).mul(.22));
        material.opacityNode = info.x.mul(2.3).mul(across).mul(along).mul(intoSand).mul(streaks).mul(pulse)
          .mul(facing).mul(nearFade).mul(farFade);
      }
      // Night dive: the sun's shafts fade to a faint cool trace of moonlight.
      material.colorNode = mix(color(new THREE.Color('#b7e2d6')), color(new THREE.Color('#8fa8ff')), night);
      material.opacityNode = (material.opacityNode as ReturnType<typeof float>).mul(float(1).sub(night.mul(.9)));
      shaftMesh = new THREE.Mesh(merged, material);
      shaftMesh.name = 'light-shafts-soft'; shaftMesh.frustumCulled = false; shaftMesh.renderOrder = 2;
      options.shafts.add(shaftMesh);
      hiddenBeams.forEach(beam => { beam.visible = false; });
      disposables.push(merged, material);
    }
  }

  // ---- Marine snow: one instanced sprite draw. Flakes sink slowly, sway on the current, vary in size and
  // brightness, and fade at the volume edges and right in front of the lens, so nothing ever pops.
  const SNOW = 680, SPAN = 140, TOP = 54;
  const snowA = new Float32Array(SNOW * 4), snowB = new Float32Array(SNOW * 4);
  for (let i = 0; i < SNOW; i++) {
    const big = hash(i * 9.7) > .9;
    snowA.set([(hash(i * 2.1) - .5) * SPAN, hash(i * 4.3) * TOP, (hash(i * 6.7) - .5) * SPAN,
      big ? .7 + hash(i * 3.9) * .4 : .28 + hash(i * 3.9) * .27], i * 4);
    snowB.set([hash(i * 5.3) * 6.28, .10 + hash(i * 7.1) * .22, .25 + hash(i * 8.3) * .7, .45 + hash(i * 1.9) * .55], i * 4);
  }
  const sA = instancedBufferAttribute(new THREE.InstancedBufferAttribute(snowA, 4));
  const sB = instancedBufferAttribute(new THREE.InstancedBufferAttribute(snowB, 4));
  const snowMap = flakeTexture();
  const snowMaterial = new THREE.PointsNodeMaterial({ map: snowMap, color: '#d4efe9', transparent: true,
    depthWrite: false, sizeAttenuation: true });
  const half = SPAN / 2;
  const sx = mod(sA.x.add(time.mul(.32)).add(sin(time.mul(.21).add(sB.x)).mul(sB.z)).add(half), SPAN).sub(half);
  const sy = mod(sA.y.sub(time.mul(sB.y)).add(sin(time.mul(.37).add(sB.x.mul(1.3))).mul(.25)), TOP);
  const sz = mod(sA.z.add(time.mul(.11)).add(cos(time.mul(.17).add(sB.x.mul(.7))).mul(sB.z)).add(half), SPAN).sub(half);
  const snowPosition = vec3(sx, sy, sz);
  snowMaterial.positionNode = snowPosition;
  snowMaterial.sizeNode = sA.w.mul(float(1).add(night.mul(.3)));
  // Rare large flakes read as out-of-focus specks, so they stay fainter than the fine snow.
  const bokehDim = (size: typeof sA.w) => float(1).sub(smoothstep(.5, 1.1, size).mul(.55));
  const snowDistance = length(snowPosition.sub(cameraPosition));
  const snowFade = smoothstep(0, 4, sy).mul(float(1).sub(smoothstep(TOP - 6, TOP, sy)))
    .mul(float(1).sub(smoothstep(half - 10, half, abs(sx)))).mul(float(1).sub(smoothstep(half - 10, half, abs(sz))))
    .mul(smoothstep(3, 12, snowDistance)).mul(sB.w).mul(bokehDim(sA.w));
  // Round 3: flakes that drift through a light shaft catch the sun (dust in the god rays), and distant
  // flakes dim into the water so the snow reads in depth layers instead of one flat screen of dots.
  const beamAxes = hiddenBeams.map(() => ({ point: uniform(new THREE.Vector3()), dir: uniform(new THREE.Vector3(0, 1, 0)), width: uniform(8) }));
  let snowLight: ReturnType<typeof float> = float(1);
  if (!atmoClassic) {
    let lit: ReturnType<typeof float> = float(0);
    for (const axis of beamAxes) {
      const offset = snowPosition.sub(axis.point);
      const across = offset.sub(axis.dir.mul(dot(offset, axis.dir)));
      const d = length(across).div(axis.width);
      lit = lit.add(exp(d.mul(d).mul(-1.6)));
    }
    const depthDim = float(1).sub(smoothstep(55, 150, snowDistance).mul(.55));
    snowLight = clamp(float(.62).add(lit.min(1.4).mul(2.4)), 0, 3).mul(depthDim);
  }
  // Night dive: the snow becomes bioluminescent plankton: cyan-blue, gently twinkling (one sine per flake,
  // in the vertex stage), lit by itself instead of by the (faded) sun shafts.
  const twinkle = varying(sin(nightClock.mul(sB.y.mul(9).add(.6)).add(sB.x.mul(5))).mul(.5).add(.5));
  const plankton = mix(vec3(.6, 1.9, 2.6), vec3(1.4, 3.2, 3.6), twinkle.mul(twinkle));
  snowMaterial.colorNode = materialColor.mul(vec4(mix(vec3(1, 1, 1), plankton, night), 1));
  const nightLight = mix(snowLight, twinkle.mul(1.2).add(.6), night);
  snowMaterial.opacityNode = clamp(varying(snowFade.mul(nightLight)).mul(.55), 0, 1);
  const snow = new THREE.Sprite(snowMaterial);
  snow.count = SNOW; snow.frustumCulled = false; snow.name = 'marine-snow'; snow.renderOrder = 3;
  root.add(snow);
  disposables.push(snowMap, snowMaterial);

  // ---- Bubble streams: a few slow, wobbling columns from the wreck, the chest and reef vents.
  const PER = 11;
  const sources = options.bubbleSources;
  const bubbleCount = sources.length * PER;
  let bubbles: THREE.Sprite | null = null;
  let bubbleOrigins: THREE.InstancedBufferAttribute | null = null;
  if (bubbleCount) {
    const bA = new Float32Array(bubbleCount * 4), bB = new Float32Array(bubbleCount * 4);
    sources.forEach((origin, s) => {
      for (let i = 0; i < PER; i++) {
        const k = s * PER + i;
        // Bubbles leave in loose bursts: clustered phases with a little jitter.
        const phase = (Math.floor(i / 3) / Math.ceil(PER / 3) + hash(k * 2.7) * .09 + hash(s * 5.1)) % 1;
        bA.set([origin.x, origin.y, origin.z, phase], k * 4);
        bB.set([1.25 + hash(k * 3.3) * .7, .36 + hash(k * 4.1) * .26, .10 + hash(k * 6.1) * .14, 10 + hash(s * 7.7) * 6], k * 4);
      }
    });
    bubbleOrigins = new THREE.InstancedBufferAttribute(bA, 4);
    const a = instancedBufferAttribute(bubbleOrigins);
    const b = instancedBufferAttribute(new THREE.InstancedBufferAttribute(bB, 4));
    const bubbleMap = bubbleTexture();
    const material = new THREE.PointsNodeMaterial({ map: bubbleMap, color: '#e4faff', transparent: true,
      depthWrite: false, sizeAttenuation: true });
    const rise = mod(time.mul(b.x).add(a.w.mul(b.w)), b.w);
    const progress = rise.div(b.w);
    const wobble = b.z.mul(progress.mul(1.4).add(.35));
    const position = vec3(
      a.x.add(sin(time.mul(2.3).add(a.w.mul(41))).mul(wobble)),
      a.y.add(rise),
      a.z.add(cos(time.mul(1.9).add(a.w.mul(29))).mul(wobble)));
    material.positionNode = position;
    material.sizeNode = b.y.mul(progress.mul(.55).add(.8));
    material.opacityNode = varying(smoothstep(0, .05, progress).mul(float(1).sub(smoothstep(.62, 1, progress)))).mul(.72);
    bubbles = new THREE.Sprite(material);
    bubbles.count = bubbleCount; bubbles.frustumCulled = false; bubbles.name = 'bubble-streams'; bubbles.renderOrder = 3;
    root.add(bubbles);
    disposables.push(bubbleMap, material);
  }

  if (options.motes) options.motes.visible = false;
  root.userData.bubbleSources = sources.map(source => source.toArray());
  /** Moves the streams (same order and count) once the scene settles, e.g. after the reef rock swap. */
  const setBubbleSources = (next: THREE.Vector3[]) => {
    if (!bubbleOrigins || next.length !== sources.length) return;
    const array = bubbleOrigins.array as Float32Array;
    next.forEach((origin, s) => { for (let i = 0; i < PER; i++) array.set([origin.x, origin.y, origin.z], (s * PER + i) * 4); });
    bubbleOrigins.needsUpdate = true;
    root.userData.bubbleSources = next.map(source => source.toArray());
  };
  root.userData.setBubbleSources = setBubbleSources;
  const scratch = new THREE.Vector3();

  return {
    update(t: number, quality: AtmosphereQuality) {
      time.value = t;
      if (!atmoClassic) hiddenBeams.forEach((beam, i) => {
        // The beam planes are 100 units tall along their local Y; their axis follows the swaying shaft group.
        const axis = beamAxes[i], e = beam.matrixWorld.elements;
        axis.point.value.set(e[12], e[13], e[14]);
        axis.dir.value.set(e[4], e[5], e[6]).normalize();
        axis.width.value = Math.max(3, scratch.set(e[0], e[1], e[2]).length()
          * (((beam as THREE.Mesh).geometry as THREE.PlaneGeometry).parameters?.width ?? 20) * .3);
      });
      snow.count = quality === 'low' ? 150 : quality === 'medium' ? 320 : atmoClassic ? 520 : SNOW;
      if (bubbles) bubbles.count = quality === 'low' ? Math.min(bubbleCount, PER * 2) : bubbleCount;
    },
    dispose() {
      scene.remove(root);
      if (shaftMesh) shaftMesh.removeFromParent();
      hiddenBeams.forEach(beam => { beam.visible = true; });
      if (options.motes) options.motes.visible = true;
      disposables.forEach(item => item.dispose());
    },
  };
}

export type WaterColumn = ReturnType<typeof createWaterColumn>;

/**
 * The water itself (round 3): one background shader and one scene fog that share a single colour model,
 * so far terrain always dissolves into exactly the water behind it.
 *  - Vertical gradient: deep blue below, clear teal at the horizon, bright shimmering surface above.
 *  - A soft back-glow where the sun sits behind the reef, for depth and subject separation.
 *  - Two faint layers of distant seamount ridges on the horizon, rising out of the haze.
 *  - Fog: the app's distance range, a gentle exponential veil and a low ground haze that grows outward
 *    from the sand pad (grounding the background boulders without hazing the reef or the animals).
 * Background and fog cost no draw calls; everything is closed-form in the app's swim time.
 */
export function createWaterColumn(target: THREE.Scene) {
  const scene = target as THREE.Scene & { backgroundNode: unknown; fogNode: unknown };
  const time = uniform(0);
  const shimmer = uniform(1);
  const fogNear = uniform(112), fogFar = uniform(220);
  // Night dive blends each water colour toward a calm indigo-navy, with a pale moonlit surface.
  const tone = (day: string, nightHex: string) => mix(color(new THREE.Color(day)), color(new THREE.Color(nightHex)), night);
  const deep = tone('#071f37', '#020615');
  const mid = tone('#175b75', '#07163a');
  const horizon = tone('#23809c', '#0e2a5c');
  const surface = tone('#8fe0e4', '#4c6cb4');
  const glowColour = tone('#a8f0e8', '#6d86d8');
  const ridgeColour = tone('#0d3d57', '#030a20');
  // Behind the reef as seen from the home camera, a little above the horizon.
  const glowAxis = new THREE.Vector3(-.78, .3, -.55).normalize();
  const glowDir = vec3(glowAxis.x, glowAxis.y, glowAxis.z);

  type Tsl = ShaderNodeObject<THREE.Node>;
  const water = (dir: Tsl): Tsl => {
    const y = dir.y;
    let c: Tsl = mix(mid, horizon, smoothstep(-.42, .02, y));
    c = mix(deep, c, smoothstep(-.98, -.45, y));
    c = mix(c, surface, pow(smoothstep(0, .8, y), 1.4));
    const g = max(dot(dir, glowDir), 0);
    return c.add(glowColour.mul(pow(g, 6).mul(.09).add(pow(g, 30).mul(.11))));
  };

  // ---- Background: water + ridges + surface shimmer, evaluated per view direction.
  const viewDir = normalize(positionWorld.sub(cameraPosition)) as unknown as Tsl;
  const azimuth = atan(viewDir.z, viewDir.x);
  const ridge = (a: ReturnType<typeof float>, base: number, amp: number, seed: number) =>
    float(base).add(sin(a.mul(3).add(seed)).mul(.5).add(.5).mul(amp))
      .add(sin(a.mul(7).add(seed * 2.3)).mul(amp * .38)).add(sin(a.mul(17).add(seed * 5.1)).mul(amp * .12))
      .add(pow(sin(a.mul(2).add(seed * .7)).mul(.5).add(.5), 6).mul(amp * 1.4));
  const farRidge = ridge(azimuth, -.17, .07, 1.3), nearRidge = ridge(azimuth, -.25, .075, 4.1);
  const farMask = smoothstep(farRidge.add(.014), farRidge.sub(.01), viewDir.y).mul(smoothstep(-.3, -.1, viewDir.y));
  const nearMask = smoothstep(nearRidge.add(.012), nearRidge.sub(.008), viewDir.y).mul(smoothstep(-.33, -.15, viewDir.y));
  let sky: Tsl = water(viewDir);
  sky = mix(sky, mix(sky, ridgeColour, .2), farMask);
  sky = mix(sky, mix(sky, ridgeColour, .3), nearMask);
  // Surface shimmer from below: a drifting caustic net on the underside of the waves, plus Snell's window.
  const up = smoothstep(.04, .7, viewDir.y);
  const plane = viewDir.xz.div(viewDir.y.max(.06)).mul(2.4);
  const p1 = plane.add(vec2(time.mul(.05), time.mul(.03)));
  const net = sin(p1.x.add(sin(p1.y.mul(1.3).add(time.mul(.4))))).add(sin(p1.y.mul(1.1).add(sin(p1.x.mul(.9).sub(time.mul(.33))))));
  const caustic = pow(max(0, float(1).sub(abs(net).mul(.9))), 3);
  const snell = smoothstep(.72, .97, viewDir.y);
  sky = sky.add(surface.mul(caustic.mul(float(.32).sub(night.mul(.2))).add(snell.mul(float(.35).add(night.mul(.25)))).mul(up).mul(shimmer)));
  scene.backgroundNode = sky;

  // ---- Fog: same water colour, three layered terms.
  const toFrag = positionWorld.sub(cameraPosition);
  const dist = length(toFrag);
  const fogDir = toFrag.div(dist.max(1e-3)) as unknown as Tsl;
  const range = smoothstep(fogNear, fogFar, dist);
  const radius = length(positionWorld.xz);
  // The veil leaves the reef itself (and anything over the sand pad) crisp at every camera distance.
  const veil = float(1).sub(exp(dist.mul(-.0042))).mul(.22).mul(smoothstep(28, 80, radius));
  // Ground haze belongs to the far field: it needs both distance from the reef and from the camera, so
  // foreground boulders stay crisp while the far ring softens into the water (foreground / mid / far).
  const ground = smoothstep(44, 125, radius).mul(smoothstep(40, 110, dist))
    .mul(float(1).sub(smoothstep(1, 20, positionWorld.y))).mul(.3);
  const factor = float(1).sub(float(1).sub(range).mul(float(1).sub(veil)).mul(float(1).sub(ground)));
  scene.fogNode = fog(water(fogDir), factor);

  return {
    update(t: number, quality: AtmosphereQuality) {
      time.value = t;
      shimmer.value = quality === 'low' ? .5 : 1;
      if (scene.fog instanceof THREE.Fog) { fogNear.value = scene.fog.near; fogFar.value = scene.fog.far; }
    },
    dispose() { scene.backgroundNode = null; scene.fogNode = null; },
  };
}
