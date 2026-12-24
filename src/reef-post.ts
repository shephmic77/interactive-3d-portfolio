import * as THREE from 'three/webgpu';
import { dot, float, fract, length, max, mix, pass, pow, screenUV, sin, smoothstep, uniform, vec2, vec3, vec4 } from 'three/tsl';
import { bloom } from 'three/addons/tsl/display/BloomNode.js';
import { night } from './reef-night';

export type ReefQuality = 'low' | 'medium' | 'high';

/**
 * Look settings in one place so they can be tuned from screenshots.
 * All values act on linear HDR color, before the output transform applies tone mapping and sRGB.
 */
export const reefLook = {
  bloomStrength: .2,
  bloomRadius: .42,
  /** Linear luminance above which pixels glow. Sunlit sand sits around 1–1.3, so this stays above it. */
  bloomThreshold: 1.35,
  saturation: 1.06,
  /** How strongly shadows lean teal and highlights lean warm. */
  splitTone: .12,
  shadowTint: '#2a8fa8',
  highlightTint: '#ffd9a8',
  vignette: .26,
  grain: .010,
};

/**
 * Round-3 grade (default): a little more colour and depth, cooler blue shadows, warm sunlit highlights,
 * a softer bloom and a vignette that falls off into deep water blue instead of grey.
 * `?atmo=classic` (or `?fxv=classic`) keeps `reefLook` above.
 */
export const reefLookR3 = {
  ...reefLook,
  bloomStrength: .26,
  bloomRadius: .55,
  bloomThreshold: 1.18,
  saturation: 1.1,
  splitTone: .14,
  shadowTint: '#2e8fb4',
  highlightTint: '#ffdcaa',
  vignette: .3,
  grain: .008,
  /** Gentle S-curve around mid-grey (0 = none). */
  contrast: .06,
  /** Colour the vignette darkens toward. */
  vignetteTint: '#0d4466',
  /** Extra light toward the top of the frame (the surface) and slight depth toward the bottom. */
  surfaceLight: .07,
};

/** Tint colours scaled so their brightest channel is 1 (computed once on the CPU). */
function normalizedTint(hex: string) {
  const c = new THREE.Color(hex);
  return c.multiplyScalar(1 / Math.max(c.r, c.g, c.b, 1e-3));
}

export type ReefPost = ReturnType<typeof createReefPost>;

/**
 * Post-processing for the reef (TSL): MSAA half-float scene pass → bloom → grade/vignette/grain → tone map + sRGB.
 * `?fx=off` or the "low" quality tier render the scene directly, exactly as before.
 */
export function createReefPost(renderer: THREE.WebGPURenderer, scene: THREE.Scene, camera: THREE.Camera) {
  const disabledByUrl = new URL(location.href).searchParams.get('fx') === 'off';
  let quality: ReefQuality = 'high';

  // PassNode renders into a HalfFloat target with the renderer's MSAA sample count (4 with antialias),
  // so highlights above 1.0 reach the bloom just like the old EffectComposer target.
  // Same switches as reef-atmosphere.ts (read here so this eagerly loaded module stays small).
  const r3 = !['atmo', 'fxv'].some(key => new URL(location.href).searchParams.get(key) === 'classic');
  const look = r3 ? reefLookR3 : reefLook;
  const scenePass = pass(scene, camera);
  const sceneColor = scenePass.getTextureNode('output');
  const bloomPass = bloom(sceneColor, look.bloomStrength, look.bloomRadius, look.bloomThreshold);

  const time = uniform(0);
  const aspect = uniform(1);
  const shadowTint = uniform(normalizedTint(look.shadowTint));
  const highlightTint = uniform(normalizedTint(look.highlightTint));
  const splitTone = uniform(look.splitTone);
  const saturation = uniform(look.saturation);
  const vignette = uniform(look.vignette);
  const grain = uniform(look.grain);

  // Same grade as the old ReefGradeShader, applied to scene + bloom.
  const source = sceneColor.add(bloomPass);
  const luma = dot(source.rgb, vec3(.2126, .7152, .0722));
  // Gentle saturation, then a split tone: cool water in the shadows, warm sun on the highlights.
  const saturated = mix(vec3(luma), source.rgb, saturation);
  const tint = mix(shadowTint, highlightTint, smoothstep(.04, 1.1, luma));
  const toned = saturated.mul(mix(vec3(1), tint, splitTone));
  // Soft oval vignette that frames the reef without crushing the corners.
  const centered = screenUV.sub(.5).mul(vec2(aspect, 1));
  const edge = smoothstep(.38, 1.05, length(centered).mul(1.2));
  let framed = toned.mul(float(1).sub(vignette.mul(edge)));
  if (r3) {
    // Contrast as a soft S-curve on luminance (hue preserved), so the water stays deep while the sand
    // and coral keep their sparkle; the vignette leans into deep-water blue rather than grey.
    const l = dot(toned, vec3(.2126, .7152, .0722)).max(1e-4);
    const contrasted = toned.mul(pow(l.div(.18), reefLookR3.contrast).clamp(.78, 1.3));
    const tint = vec3(...normalizedTint(reefLookR3.vignetteTint).toArray() as [number, number, number]);
    const vignetted = mix(contrasted, contrasted.mul(tint).mul(.72), vignette.mul(edge));
    // screenUV.y is 0 at the top of the frame.
    const surface = float(1).add(smoothstep(.55, 0, screenUV.y).mul(reefLookR3.surfaceLight))
      .sub(smoothstep(.7, 1, screenUV.y).mul(reefLookR3.surfaceLight * .6));
    framed = vignetted.mul(surface);
  }
  // Very light film grain, scaled by brightness so dark water stays clean.
  const grainUv = screenUV.mul(vec2(1931, 1373)).add(fract(time.mul(7.13)));
  const noise = fract(sin(dot(grainUv, vec2(12.9898, 78.233))).mul(43758.5453));
  const grained = framed.add(noise.sub(.5).mul(grain).mul(luma.add(.35)));
  const graded = vec4(max(grained, 0), sceneColor.a);

  const postProcessing = new THREE.PostProcessing(renderer, graded);
  // Tone mapping (ACES, renderer exposure) and sRGB output happen once at the end, like OutputPass did.
  postProcessing.outputColorTransform = true;

  const active = () => !disabledByUrl && quality !== 'low';
  // Night dive: the same bloom picks up the bioluminescence (lower threshold, a little stronger) and the
  // warm sunlit highlight tint turns moon-cool. Uniform values only: no extra pass.
  const dayHighlight = normalizedTint(look.highlightTint), nightHighlight = normalizedTint('#bcd0ff');

  return {
    get active() { return active(); },
    setQuality(value: ReefQuality) {
      quality = value;
    },
    setSize(width: number, height: number, _pixelRatio: number) {
      // The scene pass and bloom follow the renderer's size and pixel ratio automatically.
      aspect.value = width / Math.max(1, height);
    },
    render(swimTime: number, _delta: number) {
      if (!active()) { renderer.render(scene, camera); return; }
      time.value = swimTime;
      const n = night.value;
      bloomPass.threshold.value = THREE.MathUtils.lerp(look.bloomThreshold, .55, n);
      bloomPass.strength.value = THREE.MathUtils.lerp(look.bloomStrength, .5, n);
      bloomPass.radius.value = THREE.MathUtils.lerp(look.bloomRadius, .6, n);
      highlightTint.value.copy(dayHighlight).lerp(nightHighlight, n);
      // Count every pass in renderer.info so ?debug draw-call metrics stay comparable.
      const autoReset = renderer.info.autoReset;
      renderer.info.autoReset = false; renderer.info.reset();
      postProcessing.render();
      renderer.info.autoReset = autoReset;
    },
    dispose() {
      postProcessing.dispose();
      bloomPass.dispose();
      scenePass.dispose();
    },
  };
}
