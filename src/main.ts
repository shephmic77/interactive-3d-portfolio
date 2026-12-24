import * as THREE from 'three/webgpu';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { projects } from './project-content';
import { animalIcon, species, speciesColors } from './reef-species';
import { createReefAudio } from './reef-audio';
import { creatureDistance } from './reef-picking';
import { createReefPost, type ReefPost, type ReefQuality } from './reef-post';
import { createNightDive, nightFromUrl } from './reef-night';
import resumeUrl from '../output/pdf/Michael_Shepherd_Resume.pdf?url';
import { enhanceAbout } from './about-console';
import { tuneTouchGestures, TOUCH_SLOP } from './touch-gestures';
import './style.css';

const host = document.querySelector<HTMLElement>('#aquarium')!;
const status = document.querySelector<HTMLElement>('#status')!;
const label = document.querySelector<HTMLOutputElement>('#label')!;
const picker = document.querySelector<HTMLDialogElement>('#project-picker')!;
const projectList = document.querySelector<HTMLUListElement>('#project-list')!;
const pickerButton = document.querySelector<HTMLButtonElement>('#projects')!;
const reset = document.querySelector<HTMLButtonElement>('#reset')!;
const bio = document.querySelector<HTMLDialogElement>('#bio')!;
const settings = document.querySelector<HTMLDialogElement>('#settings')!;
const motionControl = document.querySelector<HTMLInputElement>('#calm')!;
const qualityControl = document.querySelector<HTMLSelectElement>('#quality')!;
const soundControl = document.querySelector<HTMLInputElement>('#sound')!;
const nightControl = document.querySelector<HTMLInputElement>('#night')!;
const volumeControl = document.querySelector<HTMLInputElement>('#volume')!;
const loader = document.querySelector<HTMLElement>('#reef-loading')!;
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const audio = createReefAudio();
const catalog = new Map(projects.map(project => [project.id, project]));
const projectKey = (key: string) => key.startsWith('engineering-') ? 'engineering' : key;
function readSetting(key: string, fallback: string) {
  try { return localStorage.getItem('reef-' + key) ?? fallback; } catch { return fallback; }
}
function saveSetting(key: string, value: string) {
  try { localStorage.setItem('reef-' + key, value); } catch { /* Storage can be unavailable. */ }
}
motionControl.checked = readSetting('calm', 'false') === 'true';
soundControl.checked = readSetting('sound', 'false') === 'true';
// Night dive: `?night=1` / `?night=0` override the saved choice for this visit (without saving it).
nightControl.checked = nightFromUrl() ?? readSetting('night', 'false') === 'true';
volumeControl.value = readSetting('volume', '25');
qualityControl.value = ['auto', 'high', 'low'].includes(readSetting('quality', 'auto')) ? readSetting('quality', 'auto') : 'auto';
const calm = () => motionControl.checked || reducedMotion.matches;
const syncCalmClass = () => document.documentElement.classList.toggle('reef-calm', motionControl.checked);
syncCalmClass();
let highlightProject = (_id: string, _frame = false) => {};
let refreshQuality = () => {};
let setNightDive = (_on: boolean) => {};
let requestRender = () => {};
// Camera glide toward a project's animal before its card opens (replaced once the scene exists).
let glideToProject = (_id: string) => Promise.resolve();
let glideToAbout = () => {};
let projectRequest = 0;
let markSceneReady = () => {};
const sceneReady = new Promise<void>(resolve => { markSceneReady = resolve; });
const diveDialog = document.querySelector<HTMLDialogElement>('#project-dive')!;

async function presentProject(id: string, fromHistory = false, section?: string, trigger?: HTMLElement) {
  const project = catalog.get(id);
  if (!project) return;
  const request = ++projectRequest;
  const dive = import('./project-dive');
  if (!diveDialog.open) {
    // Deep links wait for the reef (briefly) so they can glide in from the home view.
    await Promise.race([sceneReady, new Promise(resolve => setTimeout(resolve, 6000))]);
    if (request !== projectRequest) return;
    highlightProject(id);
    await glideToProject(id);
  } else highlightProject(id);
  const { openProject } = await dive;
  if (request !== projectRequest) return;
  openProject(project, { fromHistory, section, trigger });
  audio.ui('open'); audio.setDuck(true);
}
document.querySelector('#project-count')!.textContent = String(projects.length);
pickerButton.addEventListener('click', () => { picker.showModal(); audio.ui('projects'); });
document.querySelector('.skip-link')!.addEventListener('click', event => { event.preventDefault(); picker.showModal(); });
/** About me: the panel opens at once while the camera settles on the submarine behind it (a hero shot). */
function presentAbout() {
  if (!bio.open) bio.showModal();
  audio.ui('open'); audio.setDuck(true); glideToAbout();
}
document.querySelector('#about')!.addEventListener('click', presentAbout);
document.querySelector('#settings-button')!.addEventListener('click', () => settings.showModal());
// Importing an asset URL does not fetch the PDF; the native download starts on activation.
document.querySelector<HTMLAnchorElement>('#resume-download')!.href = resumeUrl;
// Round 5: About me as the captain's log, the résumé viewer and Copy email (`?about=classic` keeps the round-4 panel).
enhanceAbout(resumeUrl);
for (const dialog of [picker, bio, settings]) dialog.addEventListener('click', event => {
  if (event.target !== dialog) return;
  const bounds = dialog.getBoundingClientRect();
  if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) dialog.close();
});
for (const project of projects) {
  const item = document.createElement('li');
  const button = document.createElement('button');
  button.type = 'button'; button.dataset.project = project.id;
  button.style.setProperty('--project-color', speciesColors[project.id]);
  const portrait = document.createElement('span');
  portrait.className = 'animal-portrait'; portrait.append(animalIcon(project.id));
  const text = document.createElement('span'); text.className = 'project-directory-text';
  const title = document.createElement('strong'); title.textContent = project.name;
  const animal = document.createElement('small'); animal.textContent = species[project.id] + ' · ' + project.category;
  text.append(title, animal);
  const arrow = document.createElement('span'); arrow.className = 'project-arrow';
  arrow.textContent = '›'; arrow.setAttribute('aria-hidden', 'true');
  button.append(portrait, text, arrow); button.setAttribute('aria-haspopup', 'dialog');
  button.addEventListener('click', () => { picker.close(); void presentProject(project.id, false, undefined, pickerButton); });
  item.append(button); projectList.append(item);
}
// Up/Down/Home/End move between directory entries; Tab still works as usual.
projectList.addEventListener('keydown', event => {
  if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) return;
  const items = [...projectList.querySelectorAll<HTMLButtonElement>('button')];
  const index = items.indexOf(document.activeElement as HTMLButtonElement);
  if (index < 0) return;
  event.preventDefault();
  const next = event.key === 'Home' ? 0 : event.key === 'End' ? items.length - 1
    : Math.max(0, Math.min(items.length - 1, index + (event.key === 'ArrowDown' ? 1 : -1)));
  items[next].focus(); items[next].scrollIntoView({ block: 'nearest' });
});
motionControl.addEventListener('change', () => { saveSetting('calm', String(motionControl.checked)); syncCalmClass(); requestRender(); });
qualityControl.addEventListener('change', () => { saveSetting('quality', qualityControl.value); refreshQuality(); });
nightControl.addEventListener('change', () => { saveSetting('night', String(nightControl.checked)); setNightDive(nightControl.checked); });
const syncVolumeState = () => { volumeControl.disabled = !soundControl.checked; };
syncVolumeState();
soundControl.addEventListener('change', () => {
  saveSetting('sound', String(soundControl.checked)); syncVolumeState();
  void audio.setEnabled(soundControl.checked, +volumeControl.value / 100).then(() => { if (soundControl.checked) audio.ui('toggle-on'); });
});
const volumeValue = document.querySelector<HTMLOutputElement>('#volume-value')!;
volumeValue.textContent = volumeControl.value + '%';
volumeControl.addEventListener('input', () => { saveSetting('volume', volumeControl.value); audio.setVolume(+volumeControl.value / 100); volumeValue.textContent = volumeControl.value + '%'; });
function unlockAudio(event: Event) {
  if (event instanceof KeyboardEvent && !['Enter', ' '].includes(event.key)) return;
  document.removeEventListener('pointerdown', unlockAudio); document.removeEventListener('keydown', unlockAudio);
  if (soundControl.checked) void audio.setEnabled(true, +volumeControl.value / 100);
}
document.addEventListener('pointerdown', unlockAudio);
document.addEventListener('keydown', unlockAudio);
document.addEventListener('visibilitychange', () => audio.setVisible(!document.hidden));
// ---- sound hooks (round 5 audio, reef-audio.ts / reef-sound.ts) ----
audio.setNight(nightControl.checked); audio.setCalm(motionControl.checked);
for (const dialog of [diveDialog, bio]) dialog.addEventListener('close', () => setTimeout(() => {
  if (diveDialog.open || bio.open) return;
  audio.ui('close'); audio.setDuck(false);
}, 0));
// Tab switches (clicks and arrow keys); capture runs before the tab marks itself selected.
diveDialog.addEventListener('click', event => {
  const tab = (event.target as Element).closest?.('[role="tab"]');
  if (tab && tab.getAttribute('aria-selected') !== 'true') audio.ui('tab');
}, true);
diveDialog.addEventListener('keydown', event => {
  if ((event.target as Element).matches?.('[role="tab"]') && ['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) audio.ui('tab');
}, true);
projectList.addEventListener('pointerover', event => {
  const item = (event.target as Element).closest?.('button');
  if (item && !item.contains(event.relatedTarget as Node | null)) audio.ui('hover');
});
for (const control of [motionControl, nightControl, soundControl]) control.addEventListener('change', () => audio.ui(control.checked ? 'toggle-on' : 'toggle-off'));
qualityControl.addEventListener('change', () => audio.ui('toggle-on'));
motionControl.addEventListener('change', () => audio.setCalm(motionControl.checked));
// ---- end sound hooks ----
document.addEventListener('close', () => requestRender(), true);
async function applyRoute() {
  const query = new URL(location.href).searchParams;
  const id = query.get('project');
  if (id && catalog.has(id)) await presentProject(id, true, query.get('section') ?? undefined);
  else { projectRequest++; (await import('./project-dive')).closeProjectFromHistory(); }
}
window.addEventListener('popstate', () => { void applyRoute(); });
if (new URL(location.href).searchParams.has('project')) void applyRoute();

async function start() {
  const startupStart = performance.now();
  const query = new URL(location.href).searchParams;
  const debug = query.has('debug');
  // Close-up framing v2 (polish round 4); `?cam=classic` keeps the previous framing rule and glide.
  const camClassic = query.get('cam') === 'classic';
  // Hand-made animal models download and decode while the renderer starts (`?models=classic` skips them).
  const modelsLoading = import('./reef-models').then(m => m.loadCreatureModels()).catch(error => {
    console.warn('Creature models unavailable; using procedural animals.', error); return undefined;
  });
  // ---- perf (round 5 #41): fetch the scene code now, and the reef GLB as soon as the animals are in.
  const aquariumModule = import('./aquarium'), reefRockModule = import('./reef-rock');
  // ---- end perf
  // WebGPU where available; WebGPURenderer falls back to WebGL2 by itself. `?gl=1` forces the WebGL2 backend for debugging.
  const renderer = new THREE.WebGPURenderer({ antialias: true, powerPreference: 'high-performance', forceWebGL: query.get('gl') === '1', trackTimestamp: debug });
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.14;
  // Rejects when neither WebGPU nor WebGL2 is available; start() then falls back to the projects directory.
  await renderer.init();
  const canvas = renderer.domElement; canvas.tabIndex = 0;
  canvas.setAttribute('aria-label', 'Explore the reef. Arrow keys orbit, plus and minus zoom, J and K select animals, Enter opens a project, Home resets.');
  host.append(canvas);
  const camera = new THREE.PerspectiveCamera(43, 1, .15, 360);
  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true; controls.dampingFactor = .065; controls.enablePan = false;
  controls.minDistance = 16; controls.maxDistance = 205; controls.zoomToCursor = true;
  controls.minPolarAngle = .38; controls.maxPolarAngle = Math.PI * .485;
  controls.rotateSpeed = .6; controls.zoomSpeed = .65;
  // Round 5 phone gestures: one finger orbits (after a small slop, so a tap never nudges the view), a pinch zooms
  // toward its centre, and a two-finger drag orbits / tilts; each two-finger gesture commits to pinch or orbit.
  tuneTouchGestures(controls, THREE.TOUCH);
  /** Drop any damping OrbitControls still has queued (a fling's leftover spin), so a scripted move lands exactly. */
  const settleControls = () => {
    const c = controls as unknown as { _sphericalDelta: THREE.Spherical; _panOffset: THREE.Vector3; _scale: number; _performCursorZoom: boolean };
    c._sphericalDelta.set(0, 0, 0); c._panOffset.set(0, 0, 0); c._scale = 1; c._performCursorZoom = false;
  };
  /** Set by a user gesture; the view only stops being "home" once that gesture actually moves the camera. */
  let userMoving = false;
  let tween: { start: number; from: THREE.Vector3; targetFrom: THREE.Vector3; to: THREE.Vector3; target: THREE.Vector3 } | null = null;
  let homeView = true;
  let initialized = false;
  let needsRender = true;
  let feedbackUntil = 0;
  requestRender = () => { needsRender = true; feedbackUntil = performance.now() + 400; };
  let autoRatio = Math.min(devicePixelRatio, 1.4);
  let applyWorldQuality = () => {};
  let post: ReefPost | null = null;
  const pixelRatio = () => qualityControl.value === 'low' ? 1 : qualityControl.value === 'high' ? Math.min(devicePixelRatio, 1.75) : autoRatio;
  const sceneQuality = (): ReefQuality => qualityControl.value === 'low' ? 'low' : qualityControl.value === 'high' ? 'high' : autoRatio < 1 ? 'low' : 'medium';
  const resizePost = () => post?.setSize(host.clientWidth, host.clientHeight, renderer.getPixelRatio());
  refreshQuality = () => { renderer.setPixelRatio(pixelRatio()); renderer.setSize(host.clientWidth, host.clientHeight); resizePost(); applyWorldQuality(); needsRender = true; };
  refreshQuality();
  function transition(to: THREE.Vector3, target: THREE.Vector3, immediate = false) {
    settleControls(); userMoving = false;
    if (immediate || calm()) { camera.position.copy(to); controls.target.copy(target); tween = null; }
    else tween = { start: performance.now(), from: camera.position.clone(), targetFrom: controls.target.clone(), to, target };
    needsRender = true;
  }
  function homePose() {
    const portrait=camera.aspect<.85;
    const target = portrait ? new THREE.Vector3(1.3,14.5,3.5) : new THREE.Vector3(0,15,0);
    return { position: new THREE.Vector3(76, 60, 49).lerp(target, portrait ? -.57 : -.15), target };
  }
  function home(immediate = false) {
    homeView = true;
    const pose = homePose();
    transition(pose.position, pose.target, immediate);
  }
  function resize() {
    camera.aspect = host.clientWidth / host.clientHeight; camera.fov = camera.aspect < .85 ? 54 : 43;
    camera.filmOffset = -.25 * camera.aspect * camera.getFilmWidth() * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * THREE.MathUtils.smoothstep(camera.aspect, 1.2, 2.03);
    camera.updateProjectionMatrix(); renderer.setSize(host.clientWidth, host.clientHeight); resizePost();
    if (initialized && homeView) home(true); needsRender = true;
  }
  resize(); home(true); controls.update();
  reset.addEventListener('click', () => home()); window.addEventListener('resize', resize);
  controls.addEventListener('start', () => { tween = null; userMoving = true; });
  let glideBusy = () => false;
  controls.addEventListener('change', () => { if (userMoving && !glideBusy()) homeView = false; });
  canvas.addEventListener('wheel', () => { tween = null; homeView = false; }, { passive: true });
  loader.querySelector('p')!.textContent = 'Shaping the reef…';
  await new Promise<void>(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve())));
  const { buildAquarium } = await aquariumModule;
  const modelWaitStart = performance.now();
  const creatureModels = await modelsLoading;
  const modelWaitMs = performance.now() - modelWaitStart;
  const reefRock = await reefRockModule; reefRock.prefetchReefRock(); // perf #41: download while the aquarium builds
  const sceneStart = performance.now();
  const world = buildAquarium(creatureModels);
  // New Blender-made rock island; `?rock=classic` keeps the original. Everything else is unchanged.
  const { applyReefRock, reefRockRequested } = reefRock;
  if (reefRockRequested()) await applyReefRock(world.scene, world.occluders, world);
  const sceneBuildMs = performance.now() - sceneStart;
  // ---- night dive (reef-night.ts): wraps world.animate / setQuality, so it is created before quality applies.
  const nightDive = createNightDive(world, { calm });
  nightDive.set(nightControl.checked, true);
  setNightDive = on => { nightDive.set(on); audio.setNight(on); requestRender(); };
  try {
    post = createReefPost(renderer, world.scene, camera); resizePost();
  } catch (error) {
    // The reef still renders directly if post-processing cannot start on this GPU.
    console.warn('Reef post-processing unavailable; rendering directly.', error); post = null;
  }
  applyWorldQuality = () => { const quality = sceneQuality(); world.setQuality(quality); post?.setQuality(quality); };
  applyWorldQuality();
  initialized = true;
  if (world.scene.fog instanceof THREE.Fog) { world.scene.fog.near = 165; world.scene.fog.far = 325; }
  type Hit = (typeof world.hits)[number];
  let selected: Hit | null = null;
  let hover: Hit | null = null;
  const hitObjects = world.hits.map(hit => hit.object);
  const hitByObject = new Map(world.hits.map(hit => [hit.object, hit]));
  const ray = new THREE.Raycaster();
  // Every occluder is static terrain with an accelerated bounds tree.
  (ray as THREE.Raycaster & { firstHitOnly: boolean }).firstHitOnly = true;
  const pointer = new THREE.Vector2();
  const center = new THREE.Vector3();
  const projected = new THREE.Vector3();
  let bounds = canvas.getBoundingClientRect();
  let pointerPosition: { x: number; y: number; type: string } | null = null;
  let lastPick = 0;
  let keyboardIndex = -1;
  let press: { x: number; y: number; id: number } | null = null;
  const activePointers = new Set<number>();
  const modalOpen = () => document.querySelector('dialog[open]') !== null;

  /* ---- Cinematic focus: glide to an animal, open its card beside it, glide back on close. ----
   * Target and offset are interpolated separately (offset in spherical coordinates), so the
   * camera swings around the reef instead of cutting through it. The goal follows the animal
   * every frame while it keeps swimming. Calm water / reduced motion cut straight to the shot. */
  const BASE_MIN_DISTANCE = controls.minDistance;
  type Pose = { position: THREE.Vector3; target: THREE.Vector3 };
  /** `arc` lifts the middle of the path (radians of elevation) when a straight swing would pass through rock;
   *  `resolveAt` lets the card start opening during the final, slow part of the glide (it lands as the card arrives). */
  let glide: { start: number; duration: number; from: Pose; goal: (out: Pose) => void; minDistance: number; done: () => void; arc: number; resolveAt: number } | null = null;
  let returnView: (Pose & { home: boolean }) | null = null;
  const animalPosition = new THREE.Vector3();
  const goalPose: Pose = { position: new THREE.Vector3(), target: new THREE.Vector3() };
  const shotCamera = camera.clone();
  const fromOffset = new THREE.Spherical(), toOffset = new THREE.Spherical(), offsetVector = new THREE.Vector3();
  const ndc = new THREE.Vector3(), cameraRight = new THREE.Vector3(), cameraUp = new THREE.Vector3();
  /** Phone bottom sheet height at rest, as a fraction of the screen. Keep in sync with style.css (--sheet-rest). */
  const SHEET_REST = document.documentElement.classList.contains('ui-v3') ? .66 : .74;
  /** The open part of the screen beside the open panel (CSS px): an open card or About panel is measured;
   *  otherwise the card's size is predicted from style.css. */
  function openArea() {
    const panel = camClassic ? null : document.querySelector<HTMLElement>('#project-dive[open], #bio[open]');
    if (innerWidth >= 900) {
      const gutter = THREE.MathUtils.clamp(innerWidth * .04, 16, 56);
      const left = panel && panel.offsetLeft > innerWidth * .3 ? panel.offsetLeft : innerWidth - Math.min(704, innerWidth * .52) - gutter;
      return { width: left, height: innerHeight, x: left / 2, y: innerHeight * .48 };
    }
    const top = panel && panel.offsetTop > innerHeight * .12 ? panel.offsetTop : innerHeight * (1 - SHEET_REST);
    return { width: innerWidth, height: top, x: innerWidth / 2, y: top / 2 };
  }
  /** Where the animal should sit on screen (NDC) so the project card does not cover it. Mirrors style.css. */
  function cardAnchor() {
    if (!camClassic) { const area = openArea(); return { x: area.x / innerWidth * 2 - 1, y: 1 - area.y / innerHeight * 2 }; }
    if (innerWidth >= 900) {
      const gutter = THREE.MathUtils.clamp(innerWidth * .04, 16, 56);
      const card = Math.min(704, innerWidth * .52) + gutter;
      return { x: (innerWidth - card) / innerWidth - 1, y: .04 };
    }
    return { x: 0, y: .72 }; // Bottom sheet covers ~74% of the height: frame the animal above it.
  }
  function lineOfSight(from: THREE.Vector3, direction: THREE.Vector3, distance: number) {
    ray.set(from, direction); ray.near = 0; ray.far = distance;
    const clear = ray.intersectObjects(world.occluders, false).length === 0;
    ray.far = Infinity; return clear;
  }
  function startGlide(from: Pose, goal: (out: Pose) => void, minDistance: number, duration: number, options: { resolveAt?: number; avoidRock?: boolean } = {}) {
    glide?.done();
    return new Promise<void>(resolve => {
      controls.minDistance = Math.min(BASE_MIN_DISTANCE, minDistance);
      tween = null; settleControls(); userMoving = false;
      glide = { start: performance.now(), duration, from: { position: from.position.clone(), target: from.target.clone() }, goal, minDistance, done: resolve, arc: 0, resolveAt: options.resolveAt ?? 1 };
      if (calm()) { goal(goalPose); camera.position.copy(goalPose.position); controls.target.copy(goalPose.target); glide = null; resolve(); }
      else if (options.avoidRock) glide.arc = pathArc(glide);
      requestRender();
    });
  }
  const glideEase = (t: number) => t < .5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2;
  /** Camera pose part-way along a glide: target lerps, the offset swings in spherical coordinates
   *  (around the reef rather than through it), lifted by `arc` in the middle. */
  function glidePose(g: NonNullable<typeof glide>, ease: number, goal: Pose, out: Pose) {
    out.target.lerpVectors(g.from.target, goal.target, ease);
    fromOffset.setFromVector3(offsetVector.copy(g.from.position).sub(g.from.target));
    toOffset.setFromVector3(offsetVector.copy(goal.position).sub(goal.target));
    let turn = toOffset.theta - fromOffset.theta;
    turn = Math.atan2(Math.sin(turn), Math.cos(turn));
    const phi = THREE.MathUtils.lerp(fromOffset.phi, toOffset.phi, ease) - g.arc * Math.sin(Math.PI * ease);
    offsetVector.setFromSphericalCoords(THREE.MathUtils.lerp(fromOffset.radius, toOffset.radius, ease), Math.max(.2, phi), fromOffset.theta + turn * ease);
    return out.position.copy(out.target).add(offsetVector);
  }
  /** Smallest lift (0-0.6 rad) that keeps every sampled point of the path above the sand and in clear view of its target. */
  function pathArc(g: NonNullable<typeof glide>) {
    const goal: Pose = { position: new THREE.Vector3(), target: new THREE.Vector3() }, probe: Pose = { position: new THREE.Vector3(), target: new THREE.Vector3() };
    const look = new THREE.Vector3();
    g.goal(goal);
    for (let arc = 0; arc <= .6; arc += .15) {
      g.arc = arc;
      let clear = true;
      for (let i = 1; i < 10 && clear; i++) {
        glidePose(g, glideEase(i / 10), goal, probe);
        look.copy(probe.position).sub(probe.target); const length = look.length();
        clear = probe.position.y > 2 && lineOfSight(probe.target, look.normalize(), length);
      }
      if (clear) return arc;
    }
    return 0;
  }
  // Coral, sponges and seagrass are not occluders for picking, but a close-up camera must not sit in them
  // or look through them either: close shots (small animals) also test against these.
  const softCover: THREE.Object3D[] = [];
  world.scene.getObjectByName('reef-rock')?.traverse(o => {
    const m = o as THREE.Mesh;
    if (m.isMesh && m.visible && /^(coral|seagrass|kitcoral)/.test(m.name) && !/branches/.test(m.name)) softCover.push(m);
  });
  for (const name of ['wreck-hull', 'shipwreck', 'treasure-chest', 'fallen-wreck-timbers']) {
    world.scene.getObjectByName(name)?.traverse(o => { if ((o as THREE.Mesh).isMesh && o.visible) softCover.push(o); });
  }
  // Scene dressing (boulders, props, kelp beds, the anchor) also blocks a close-up. Bounds trees for these
  // merged meshes are built once the reef is idle, so the first glide stays responsive.
  if (!camClassic) {
    const dressing = ['scene-stone', 'scene-props', 'scene-vegetation', 'wreck-anchor', 'wreck-anchor-chain', 'wreck-sand-berm']
      .map(name => world.scene.getObjectByName(name) as THREE.Mesh | undefined).filter((m): m is THREE.Mesh => !!m?.isMesh && m.visible);
    softCover.push(...dressing);
    const accelerate = () => import('./reef-raycast').then(({ accelerateTerrain }) => { for (const mesh of dressing) accelerateTerrain(mesh as never); });
    if ('requestIdleCallback' in window) requestIdleCallback(() => void accelerate(), { timeout: 3000 }); else setTimeout(() => void accelerate(), 1500);
  }
  function clearShot(from: THREE.Vector3, to: THREE.Vector3) {
    offsetVector.copy(to).sub(from); const length = offsetVector.length();
    if (length < 1e-3 || !lineOfSight(from, offsetVector.normalize(), length)) return false;
    ray.set(from, offsetVector); ray.near = 0; ray.far = length;
    const clear = ray.intersectObjects(softCover, false).length === 0;
    ray.far = Infinity; return clear;
  }
  /** Framing distance from the hit-box radius. Larger animals keep the 14-36 framing; small ones now come in
   *  as close as 6.5 units instead of stopping at 14, so they fill the open part of the screen. */
  const FAR_FRAMING = 14;
  /** True for a body at least ~as wide as it is long (in its own frame) and clearly flatter than wide. */
  const broadBodies = new WeakMap<THREE.Object3D, boolean>();
  const broadBody = (visual: THREE.Object3D) => {
    let broadValue = broadBodies.get(visual);
    if (broadValue === undefined) {
      visual.updateWorldMatrix(true, true);
      const inverse = visual.matrixWorld.clone().invert(), box = new THREE.Box3(), part = new THREE.Box3(), local = new THREE.Matrix4();
      visual.traverse(node => {
        const mesh = node as THREE.Mesh;
        if (!mesh.isMesh) return;
        if (!mesh.geometry.boundingBox) mesh.geometry.computeBoundingBox();
        box.union(part.copy(mesh.geometry.boundingBox!).applyMatrix4(local.multiplyMatrices(inverse, mesh.matrixWorld)));
      });
      const size = box.getSize(new THREE.Vector3());
      broadValue = !box.isEmpty() && size.z >= .9 * size.x && size.y < .75 * size.z;
      broadBodies.set(visual, broadValue);
    }
    return broadValue;
  };
  const framingDistance = (size: number) => THREE.MathUtils.clamp(size * 4.4, 6.5, 36);
  const classicGlide = (id: string) => {
    const members = world.hits.filter(candidate => projectKey(String(candidate.object.userData.key)) === id);
    const hit = members[0];
    if (!hit) return Promise.resolve();
    if (!returnView) returnView = { position: camera.position.clone(), target: controls.target.clone(), home: homeView };
    homeView = false;
    const memberSize = (member: Hit) => {
      const proxy = member.object as THREE.Mesh;
      proxy.geometry.computeBoundingSphere();
      return proxy.geometry.boundingSphere!.radius * Math.max(...proxy.getWorldScale(offsetVector).toArray());
    };
    // A school (several hit boxes for one project) is framed as a whole, around its centre.
    const focusPoint = (out: THREE.Vector3) => {
      if (members.length === 1) return hit.object.getWorldPosition(out);
      out.set(0, 0, 0);
      for (const member of members) out.add(member.object.getWorldPosition(center));
      return out.divideScalar(members.length);
    };
    focusPoint(animalPosition);
    let size = 0;
    for (const member of members) size = Math.max(size, memberSize(member) + (members.length > 1 ? member.object.getWorldPosition(center).distanceTo(animalPosition) : 0));
    const portrait = camera.aspect < .85;
    const close = framingDistance(size);
    const near = close < FAR_FRAMING;
    // Keep the current side of the reef; settle at a calm 12-36 degree elevation; find a clear view.
    const view = new THREE.Spherical().setFromVector3(offsetVector.copy(camera.position).sub(animalPosition));
    // Broad, flat swimmers (manta, turtle) read as a thin sliver from a low angle: larger shots of them
    // look down a little more (at least ~29 degrees), so the wings / shell face the camera.
    const broad = members.length === 1 && !near && broadBody(hit.visual);
    const basePhi = THREE.MathUtils.clamp(view.phi, Math.PI / 2 - .63, Math.PI / 2 - (broad ? .5 : .21));
    const direction = new THREE.Vector3();
    // Phones frame the animal in the strip above the bottom sheet: close shots step back a little more there.
    let distance = close * (portrait ? (near ? 1.5 : 1.35) : 1);
    /** Final camera pose for a direction: the animal sits in the open part of the screen, beside the card. */
    const shot = (dir: THREE.Vector3, dist: number, out: Pose) => {
      out.target.copy(animalPosition); out.position.copy(animalPosition).addScaledVector(dir, dist);
      // Shift the shot sideways/up so the animal lands in the open part of the screen.
      shotCamera.copy(camera); shotCamera.position.copy(out.position); shotCamera.lookAt(out.target); shotCamera.updateMatrixWorld();
      ndc.copy(animalPosition).project(shotCamera);
      const anchor = cardAnchor();
      const halfHeight = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * dist, halfWidth = halfHeight * camera.aspect;
      cameraRight.setFromMatrixColumn(shotCamera.matrixWorld, 0); cameraUp.setFromMatrixColumn(shotCamera.matrixWorld, 1);
      offsetVector.copy(cameraRight).multiplyScalar((ndc.x - anchor.x) * halfWidth).addScaledVector(cameraUp, (ndc.y - anchor.y) * halfHeight);
      out.target.add(offsetVector); out.position.add(offsetVector);
      return out;
    };
    const trial: Pose = { position: new THREE.Vector3(), target: new THREE.Vector3() };
    let chosen = false;
    // Close shots: the final (shifted) camera spot must be clear of rock, coral and the wreck, with a clear
    // view of the animal; if no angle works, step back towards the standard distance.
    const TURNS = [0, .35, -.35, .7, -.7, 1.05, -1.05, 1.5, -1.5, 2.1, -2.1, Math.PI];
    let angles = TURNS.flatMap(turn => [[turn, 0], [turn, -.22]]);
    const heading = new THREE.Vector3(1, 0, 0).applyQuaternion(hit.visual.getWorldQuaternion(new THREE.Quaternion()));
    // Up close, the whole body must be in view: centre, nose and tail each need a clear line to the camera.
    const bodyPoints = members.length === 1
      ? [0, .6, -.6].map(f => animalPosition.clone().addScaledVector(heading, f * size))
      : [animalPosition.clone()];
    heading.setY(0);
    if (near) {
      // Up close, a head-on or tail-on view hides the animal: prefer seeing it from the side,
      // with a small preference for staying on the current side of the reef.
      if (members.length === 1 && heading.lengthSq() > .09) {
        heading.normalize();
        const score = ([turn, lift]: number[]) => Math.abs(direction.setFromSpherical(new THREE.Spherical(1, Math.PI / 2, view.theta + turn)).dot(heading)) + Math.abs(turn) * .12 - lift * .05;
        angles = angles.map(a => ({ a, s: score(a) })).sort((x, y) => x.s - y.s).map(x => x.a);
      }
    }
    const steps = near ? [distance, (distance + FAR_FRAMING * (portrait ? 1.35 : 1)) / 2] : [distance];
    for (const dist of steps) {
      for (const [turn, lift] of angles) {
        direction.setFromSpherical(new THREE.Spherical(1, basePhi + lift, view.theta + turn));
        if (animalPosition.y + direction.y * dist <= 1.5 || !lineOfSight(animalPosition, direction, dist)) continue;
        if (near) {
          shot(direction, dist, trial);
          if (trial.position.y <= 1.5 || !bodyPoints.every(point => clearShot(point, trial.position))) continue;
        }
        chosen = true; distance = dist; break;
      }
      if (chosen) break;
    }
    if (!chosen && near) {
      // Nothing clear up close: the standard framing, exactly as for larger animals.
      distance = FAR_FRAMING * (portrait ? 1.35 : 1);
      for (const turn of [0, .35, -.35, .7, -.7, 1.05, -1.05, 1.5, -1.5, 2.1, -2.1, Math.PI]) {
        for (const lift of [0, -.22]) {
          direction.setFromSpherical(new THREE.Spherical(1, basePhi + lift, view.theta + turn));
          if (animalPosition.y + direction.y * distance > 1.5 && lineOfSight(animalPosition, direction, distance)) { chosen = true; break; }
        }
        if (chosen) break;
      }
    }
    if (!chosen) direction.setFromSpherical(new THREE.Spherical(1, basePhi, view.theta));
    const goal = (out: Pose) => { focusPoint(animalPosition); shot(direction, distance, out); };
    const travel = camera.position.distanceTo(animalPosition);
    return startGlide({ position: camera.position, target: controls.target }, goal, distance - 1, THREE.MathUtils.clamp(.85 + travel / 260, .9, 1.4) * 1000);
  };
  /* ---- Close-up framing v2 ----
   * Each subject is framed from its own body shape rather than its hit-box radius: the camera distance makes the
   * animal fill a set share of the open part of the screen (beside the desktop card, above the phone sheet), and the
   * view prefers a front three-quarter angle at a height that suits the body (flat swimmers from above, tall ones
   * from level, the crab from a little above the sand). Every candidate must have a clear view of the head, centre
   * and tail past rock, coral, kelp, the wreck and scene dressing, and the camera must keep clear of all of them. */
  type Shape = { length: number; height: number; width: number };
  const shapes = new WeakMap<THREE.Object3D, Shape>();
  const shapeOf = (visual: THREE.Object3D): Shape => {
    let shape = shapes.get(visual);
    if (!shape) {
      visual.updateWorldMatrix(true, true);
      const inverse = visual.matrixWorld.clone().invert(), box = new THREE.Box3(), part = new THREE.Box3(), local = new THREE.Matrix4();
      visual.traverse(node => {
        const mesh = node as THREE.Mesh;
        if (!mesh.isMesh || mesh.name.startsWith('target:') || !mesh.visible) return;
        if (!mesh.geometry.boundingBox) mesh.geometry.computeBoundingBox();
        box.union(part.copy(mesh.geometry.boundingBox!).applyMatrix4(local.multiplyMatrices(inverse, mesh.matrixWorld)));
      });
      const size = box.isEmpty() ? new THREE.Vector3(2, 1, 1) : box.getSize(new THREE.Vector3());
      const scale = visual.getWorldScale(new THREE.Vector3());
      shape = { length: size.x * scale.x, height: size.y * scale.y, width: size.z * scale.z };
      shapes.set(visual, shape);
    }
    return shape;
  };
  /** Per-subject hints where the shape rule alone is not enough. `elevation`: radians above the horizon;
   *  `fill`: scales the on-screen size; `yaw`: preferred angles (degrees) between the view and the head. */
  const FRAMING: Record<string, { elevation?: number; fill?: number; yaw?: number[] }> = {
    submarine: { elevation: .14, fill: .8, yaw: [38, 52, 26, 66, 80] },
  };
  // Bounding boxes include spread fins, so the fill shares above are generous by design.
  const YAWS = [60, 76, 46, 92, 108, 34, 124, 140, 22, 158, 10, 172];
  /** Laterally flat fish (butterflyfish, triggerfish, sunfish) read best almost side-on. */
  const SIDE_YAWS = [78, 66, 90, 54, 102, 42, 116, 130, 30, 148, 16, 166];
  const frameRay = new THREE.Raycaster();
  (frameRay as THREE.Raycaster & { firstHitOnly: boolean }).firstHitOnly = true;
  const hitsAny = (from: THREE.Vector3, direction: THREE.Vector3, far: number, objects: THREE.Object3D[]) => {
    frameRay.set(from, direction); frameRay.near = 0; frameRay.far = far;
    return frameRay.intersectObjects(objects, false).length > 0;
  };
  const AXES = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]].map(a => new THREE.Vector3(...a));
  function frameSubject(members: Hit[], key: string) {
    const frameStart = performance.now();
    const hit = members[0];
    if (!returnView) returnView = { position: camera.position.clone(), target: controls.target.clone(), home: homeView };
    homeView = false;
    const school = members.length > 1;
    const focusPoint = (out: THREE.Vector3) => {
      if (!school) return hit.object.getWorldPosition(out);
      out.set(0, 0, 0);
      for (const member of members) out.add(member.object.getWorldPosition(center));
      return out.divideScalar(members.length);
    };
    focusPoint(animalPosition);
    const body = shapeOf(hit.visual);
    let { length, height, width } = body;
    if (school) {
      const spread = new THREE.Box3();
      for (const member of members) spread.expandByPoint(member.object.getWorldPosition(center));
      const extent = spread.getSize(new THREE.Vector3());
      // Frame the heart of the school (a few fish large enough to read), not its whole spread.
      length = width = Math.min(Math.max(extent.x, extent.z) * .5, body.length * 4) + body.length; height = Math.min(extent.y, body.height * 3) + body.height;
    }
    const hint = FRAMING[key] ?? {};
    const broad = !school && width >= .9 * length && height < .75 * width;
    const tall = !school && height > .85 * Math.max(length, width);
    const walker = !!hit.visual.parent?.userData.walker;
    const elevation = hint.elevation ?? (broad ? .52 : walker ? .44 : tall ? .1 : .2);
    // Heading (+X of the body) on the horizontal plane; the view yaw is measured from it.
    const heading3 = new THREE.Vector3(1, 0, 0).applyQuaternion((hit.visual.parent ?? hit.visual).getWorldQuaternion(new THREE.Quaternion()));
    const heading = heading3.clone().setY(0);
    const current = new THREE.Spherical().setFromVector3(offsetVector.copy(camera.position).sub(animalPosition));
    const headingTheta = heading.lengthSq() > .05 ? Math.atan2(heading.x, heading.z) : current.theta;
    // Points that must stay in view: centre, nose, tail and back (or a few school members).
    const points = school
      ? [animalPosition.clone(), ...members.filter((_, i) => i % 2 === 0).map(member => member.object.getWorldPosition(new THREE.Vector3()))]
      : [0, .42, -.42].map(f => animalPosition.clone().addScaledVector(heading3, f * length)).concat(animalPosition.clone().setY(animalPosition.y + height * .35));
    const portrait = innerWidth < 900;
    const tanHalf = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    type Candidate = { direction: THREE.Vector3; distance: number; score: number };
    const candidates: Candidate[] = [];
    const compressed = !school && !broad && width < .62 * height;
    const yaws = hint.yaw ?? (compressed ? SIDE_YAWS : YAWS);
    for (const [rank, yaw] of yaws.entries()) {
      for (const side of [1, -1]) {
        const psi = THREE.MathUtils.degToRad(yaw);
        const theta = headingTheta + side * psi;
        let turn = theta - current.theta; turn = Math.atan2(Math.sin(turn), Math.cos(turn));
        for (const [lift, elev] of [[0, elevation], [1, elevation + .16], [2, Math.max(.04, elevation - .12)]]) {
          // On-screen footprint of the body from this angle, and the distance that gives it the intended share
          // of the open area (about half its width beside the desktop card, two thirds of the strip on phones).
          const across = length * Math.abs(Math.sin(psi)) + width * Math.abs(Math.cos(psi));
          const depth = length * Math.abs(Math.cos(psi)) + width * Math.abs(Math.sin(psi));
          const tallness = height * Math.cos(elev) + depth * Math.sin(elev) * .6;
          const area = openArea(), fill = hint.fill ?? 1;
          const fitWidth = across * innerHeight / (2 * tanHalf * (portrait ? .78 : .64) * fill * area.width);
          const fitHeight = tallness * innerHeight / (2 * tanHalf * (portrait ? .7 : .64) * fill * area.height);
          const distance = THREE.MathUtils.clamp(Math.max(fitWidth, fitHeight), 4.5, 42);
          const direction = new THREE.Vector3().setFromSphericalCoords(1, Math.PI / 2 - elev, theta);
          candidates.push({ direction, distance, score: rank * .1 + Math.abs(turn) * .14 + lift * .12 });
        }
      }
    }
    candidates.sort((a, b) => a.score - b.score);
    const trial: Pose = { position: new THREE.Vector3(), target: new THREE.Vector3() };
    const cover = [...world.occluders, ...softCover];
    // Other animals may not swim through the shot either (their hit boxes stand in for their bodies).
    const view = [...cover, ...world.hits.filter(other => !members.includes(other)).map(other => other.object)];
    const look = new THREE.Vector3();
    let best: { candidate: Candidate; scale: number; blocked: number } | null = null;
    let tested = 0;
    search: for (const scale of [1, .86, 1.16]) {
      for (const candidate of candidates) {
        const distance = candidate.distance * scale; tested++;
        shot(candidate.direction, distance, trial);
        // Above the sand, and not touching rock, coral, kelp or the wreck.
        if (trial.position.y < 2.2 || hitsAny(trial.position, AXES[3], 1.6, world.occluders)) continue;
        if (AXES.some(axis => hitsAny(trial.position, axis, .9, cover))) continue;
        let blocked = 0;
        for (const point of points) {
          look.copy(trial.position).sub(point); const far = look.length();
          if (hitsAny(point, look.normalize(), far - .2, view)) blocked++;
        }
        // Foreground clutter: nothing large may sit in the near half of the view around the subject.
        if (!blocked) {
          shotCamera.position.copy(trial.position); shotCamera.lookAt(animalPosition); shotCamera.updateMatrixWorld();
          cameraRight.setFromMatrixColumn(shotCamera.matrixWorld, 0); cameraUp.setFromMatrixColumn(shotCamera.matrixWorld, 1);
          const reach = trial.position.distanceTo(animalPosition);
          for (const [sx, sy] of [[.5, .4], [-.5, .4], [.5, -.4], [-.5, -.4]]) {
            look.copy(animalPosition).addScaledVector(cameraRight, sx * Math.max(length, width) * .8).addScaledVector(cameraUp, sy * Math.max(height * 1.6, length * .5)).sub(trial.position).normalize();
            if (hitsAny(trial.position, look, reach * .55, view)) blocked += .5;
          }
        }
        if (!best || blocked < best.blocked) best = { candidate, scale, blocked };
        if (blocked === 0) break search;
      }
    }
    const chosen = best ?? { candidate: candidates[0], scale: 1, blocked: 0 };
    if (debug) (window as unknown as { __reefFrame: unknown }).__reefFrame = { key, length, height, width, broad, tall, walker, elevation, distance: chosen.candidate.distance * chosen.scale, blocked: best?.blocked ?? -1, score: chosen.candidate.score, ms: performance.now() - frameStart, tested };
    const direction = chosen.candidate.direction, distance = chosen.candidate.distance * chosen.scale;
    const goal = (out: Pose) => { focusPoint(animalPosition); shot(direction, distance, out); };
    const travel = camera.position.distanceTo(animalPosition);
    return { goal, distance, duration: THREE.MathUtils.clamp(1.05 + travel / 230, 1.1, 1.75) * 1000 };
    /** Final camera pose for a direction: the subject sits in the open part of the screen, beside the panel. */
    function shot(dir: THREE.Vector3, dist: number, out: Pose) {
      out.target.copy(animalPosition); out.position.copy(animalPosition).addScaledVector(dir, dist);
      shotCamera.copy(camera); shotCamera.position.copy(out.position); shotCamera.lookAt(out.target); shotCamera.updateMatrixWorld();
      ndc.copy(animalPosition).project(shotCamera);
      const anchor = cardAnchor();
      // Lead room: a swimmer sits a little behind the centre of the open area, facing into the space ahead of it.
      if (!school && heading.lengthSq() > .05) {
        const ahead = center.copy(animalPosition).addScaledVector(heading, 1).project(shotCamera).x - ndc.x;
        const span = openArea().width / innerWidth * 2;
        anchor.x -= Math.sign(ahead) * Math.min(1, Math.abs(ahead) * 12) * span * .07;
      }
      const halfHeight = tanHalf * dist, halfWidth = halfHeight * camera.aspect;
      cameraRight.setFromMatrixColumn(shotCamera.matrixWorld, 0); cameraUp.setFromMatrixColumn(shotCamera.matrixWorld, 1);
      offsetVector.copy(cameraRight).multiplyScalar((ndc.x - anchor.x) * halfWidth).addScaledVector(cameraUp, (ndc.y - anchor.y) * halfHeight);
      out.target.add(offsetVector); out.position.add(offsetVector);
      return out;
    }
  }
  const framedGlide = (key: string, members: Hit[]) => {
    if (!members.length) return Promise.resolve();
    // The animal reacts once (a short beat of its hover move) as the camera sets off, then holds a calm pose.
    world.react(key);
    const { goal, distance, duration } = frameSubject(members, key);
    if (!calm()) audio.ui('glide', { duration: duration / 1000 });
    // The card starts opening during the slow final fifth of the glide, so the camera settles as it arrives.
    return startGlide({ position: camera.position, target: controls.target }, goal, distance - 1, duration, { resolveAt: .8, avoidRock: true });
  };
  glideToProject = id => camClassic ? classicGlide(id)
    : framedGlide(id, world.hits.filter(candidate => projectKey(String(candidate.object.userData.key)) === id));
  glideToAbout = () => {
    if (camClassic || !document.documentElement.classList.contains('ui-v3')) return;
    void framedGlide('submarine', world.hits.filter(candidate => candidate.object.userData.key === 'submarine'));
  };
  function glideBack() {
    const back = returnView; returnView = null;
    if (!back) return;
    // Home is re-read every frame, so a resize or rotation while the card was open still lands on the current home pose.
    const goal = (out: Pose) => { const pose = back.home ? homePose() : back; out.position.copy(pose.position); out.target.copy(pose.target); };
    if (!calm()) audio.ui('glide', { duration: 1.1 });
    void startGlide({ position: camera.position, target: controls.target }, goal, BASE_MIN_DISTANCE, 1100)
      .then(() => { if (!glide) controls.minDistance = BASE_MIN_DISTANCE; homeView = back.home; });
  }
  // Closing the card (Esc, Close, backdrop, browser Back) glides back unless another project took over.
  diveDialog.addEventListener('close', () => setTimeout(() => { if (!diveDialog.open && (!glide || !camClassic)) glideBack(); }, 0));
  bio.addEventListener('close', () => setTimeout(() => { if (!bio.open && !diveDialog.open) glideBack(); }, 0));
  const livePose: Pose = { position: camera.position, target: controls.target };
  function stepGlide(now: number) {
    if (!glide) return;
    const t = Math.min(1, (now - glide.start) / glide.duration);
    glide.goal(goalPose);
    glidePose(glide, glideEase(t), goalPose, livePose);
    needsRender = true;
    if (t >= glide.resolveAt) glide.done();
    // Land exactly on the goal: nothing queued in OrbitControls may nudge the camera after the glide.
    if (t === 1) { const done = glide.done; glide = null; settleControls(); done(); }
  }
  function showHover(hit: Hit | null) {
    if (hover !== hit) { needsRender = true; feedbackUntil = performance.now() + 400; if (hit && hit !== selected) audio.ui('hover'); }
    hover = hit; world.setHovered(hit ?? selected, !hit); canvas.style.cursor = hit ? 'pointer' : 'grab';
    label.hidden = !hit;
    if (hit) {
      const key = projectKey(String(hit.object.userData.key));
      const kind = document.createElement('span'); kind.className = 'label-species';
      kind.textContent = species[key] ?? 'Yellow submarine';
      label.style.setProperty('--label-accent', speciesColors[key] ?? '#f4d35e');
      const title = document.createElement('span'); title.className = 'label-title'; title.textContent = hit.label;
      const hint = document.createElement('span'); hint.className = 'label-hint';
      hint.textContent = document.activeElement === canvas && !pointerPosition ? 'Press Enter to open' : 'Select to open';
      label.replaceChildren(kind, title, hint);
    }
  }
  function anchorLabel() {
    if (!hover || modalOpen()) { label.hidden = true; return; }
    hover.object.getWorldPosition(center); projected.copy(center).project(camera);
    if (projected.z < -1 || projected.z > 1) { label.hidden = true; return; }
    label.hidden = false;
    // Keep the whole tooltip on screen; the caret still points at the animal.
    const x = (projected.x + 1) * bounds.width / 2 + bounds.left;
    const half = label.offsetWidth / 2, margin = 12;
    const left = THREE.MathUtils.clamp(x, half + margin, Math.max(half + margin, innerWidth - half - margin));
    const top = Math.max(label.offsetHeight + margin, (1 - projected.y) * bounds.height / 2 + bounds.top - 30);
    label.style.left = `${left}px`; label.style.top = `${top}px`;
    label.style.setProperty('--caret-x', `${THREE.MathUtils.clamp(half + x - left, 14, half * 2 - 14)}px`);
  }
  /** Stereo position of a point for sound: -1 (left of the camera) .. 1 (right), also correct behind the camera. */
  const soundPoint = new THREE.Vector3();
  const soundPan = (point: THREE.Vector3) => {
    soundPoint.copy(point).applyMatrix4(camera.matrixWorldInverse);
    return soundPoint.x / Math.max(1, Math.hypot(soundPoint.x, soundPoint.z));
  };
  function selectHit(hit: Hit) {
    hit.object.getWorldPosition(center); audio.animal(projectKey(String(hit.object.userData.key)), soundPan(center));
    selected = hit; showHover(null);
    if (hit.object.userData.key === 'submarine') presentAbout();
    else void presentProject(projectKey(String(hit.object.userData.key)), false, undefined, canvas);
  }
  function pick(position: { x: number; y: number; type: string }, select = false) {
    let found: Hit | null = null;
    const offsets = select && position.type === 'touch' ? [[0, 0], [12, 0], [-12, 0], [0, 12], [0, -12]] : [[0, 0]];
    for (const [dx, dy] of offsets) {
      pointer.set((position.x + dx - bounds.left) / bounds.width * 2 - 1, 1 - (position.y + dy - bounds.top) / bounds.height * 2);
      ray.setFromCamera(pointer, camera);
      const candidates=ray.intersectObjects(hitObjects,false).map(candidate=>{
        const hit=hitByObject.get(candidate.object)!;
        return {hit,distance:creatureDistance(ray,hit.visual)};
      }).filter(candidate=>Number.isFinite(candidate.distance)).sort((a,b)=>a.distance-b.distance);
      for (const candidate of candidates) {
        ray.far = Math.max(0, candidate.distance - .15);
        const blocked = ray.intersectObjects(world.occluders, false).length > 0; ray.far = Infinity;
        if (!blocked) { found = candidate.hit; break; }
      }
      if (found) break;
    }
    showHover(found);
    if (found && select) selectHit(found);
  }
  highlightProject = (id, frame = false) => {
    requestRender();
    selected = world.hits.find(hit => projectKey(String(hit.object.userData.key)) === id) ?? null;
    showHover(null);
    document.querySelectorAll<HTMLButtonElement>('#project-list button').forEach(button => button.setAttribute('aria-current', String(button.dataset.project === id)));
    if (frame && selected && !calm()) {
      selected.object.getWorldPosition(center);
      const target = controls.target.clone().lerp(center, .18);
      transition(target.clone().add(camera.position.clone().sub(controls.target)), target);
    }
  };
  const initialId = new URL(location.href).searchParams.get('project');
  if (initialId) highlightProject(initialId);
  window.addEventListener('resize', () => { bounds = canvas.getBoundingClientRect(); });
  canvas.addEventListener('pointerleave', () => { pointerPosition = null; showHover(null); });
  canvas.addEventListener('pointerdown', event => {
    bounds = canvas.getBoundingClientRect(); activePointers.add(event.pointerId);
    press = event.isPrimary && event.button === 0 && activePointers.size === 1 ? { x: event.clientX, y: event.clientY, id: event.pointerId } : null;
    pointerPosition = null; showHover(null);
  });
  canvas.addEventListener('pointermove', event => {
    if (press && Math.hypot(event.clientX - press.x, event.clientY - press.y) > (event.pointerType === 'touch' ? TOUCH_SLOP : 7)) press = null;
    if (!event.buttons && event.pointerType !== 'touch') { pointerPosition = { x: event.clientX, y: event.clientY, type: event.pointerType }; needsRender = true; }
  });
  canvas.addEventListener('pointerup', event => {
    activePointers.delete(event.pointerId);
    if (press?.id === event.pointerId && activePointers.size === 0) pick({ x: event.clientX, y: event.clientY, type: event.pointerType }, true);
    press = null;
  });
  for (const type of ['pointercancel', 'lostpointercapture']) canvas.addEventListener(type, event => { activePointers.delete((event as PointerEvent).pointerId); press = null; });
  canvas.addEventListener('keydown', event => {
    if (event.key === 'Home') { event.preventDefault(); home(); }
    if (event.key.toLowerCase() === 'p') { event.preventDefault(); picker.showModal(); audio.ui('projects'); }
    if (['j', 'k'].includes(event.key.toLowerCase())) {
      event.preventDefault(); keyboardIndex = (keyboardIndex + (event.key.toLowerCase() === 'j' ? 1 : -1) + projects.length) % projects.length;
      const project = projects[keyboardIndex]; highlightProject(project.id, true); showHover(selected);
      status.textContent = `${species[project.id]} · ${project.name}. Press Enter to open.`;
    }
    if (event.key === 'Enter' && selected) { event.preventDefault(); selectHit(selected); }
    if (['+', '=', '-'].includes(event.key)) {
      event.preventDefault(); tween = null; camera.position.sub(controls.target).multiplyScalar(event.key === '-' ? 1.08 : .92).add(controls.target); homeView = false; needsRender = true;
    }
    if (event.key.startsWith('Arrow')) {
      event.preventDefault(); tween = null; homeView = false;
      const spherical = new THREE.Spherical().setFromVector3(camera.position.clone().sub(controls.target));
      spherical.theta += event.key === 'ArrowLeft' ? .1 : event.key === 'ArrowRight' ? -.1 : 0;
      spherical.phi = THREE.MathUtils.clamp(spherical.phi + (event.key === 'ArrowUp' ? -.08 : event.key === 'ArrowDown' ? .08 : 0), controls.minPolarAngle, controls.maxPolarAngle);
      camera.position.setFromSpherical(spherical).add(controls.target); needsRender = true;
    }
  });
  const backend = (renderer.backend as { isWebGPUBackend?: boolean }).isWebGPUBackend ? 'webgpu' : 'webgl2';
  // GPU time comes from the renderer's timestamp queries (?debug only; needs the timestamp-query feature).
  const gpuTimer = debug && renderer.hasFeature('timestamp-query');
  let gpuPending = false;
  const metrics = { backend, startupMs: performance.now() - startupStart, sceneBuildMs, modelWaitMs, creatureModels: creatureModels?.size ?? 0, fps: 0, frameMs: 0, medianFrameMs: 0, p95FrameMs: 0, totalCpuMs: 0, animationMs: 0, renderCpuMs: 0, gpuMs: null as number | null, gpuTimerSupported: gpuTimer, drawCalls: 0, triangles: 0, geometries: 0, textures: 0, pixelRatio: pixelRatio(), quality: qualityControl.value, frames: 0 };
  const diagnostics = document.querySelector<HTMLOutputElement>('#reef-metrics')!;
  diagnostics.hidden = !debug;
  (window as unknown as { __reef: unknown }).__reef = { renderer, camera, world, metrics, focus: highlightProject, controls, THREE,
    /** Testing hook: jump the swim clock (used by the screenshot tools; deterministic in t). */
    swim: (t: number) => { swimTime = t; needsRender = true; }, night: nightDive, audio };
  let swimTime = 0;
  let lastListen = -1e9;
  const reefCenter = new THREE.Vector3(0, 10, 0);
  const wreckCenter = world.scene.getObjectByName('shipwreck')?.getWorldPosition(new THREE.Vector3()) ?? new THREE.Vector3(5, 3, 28);
  let previous = performance.now();
  let previousRender = previous;
  let sampleStart = previous;
  let sampleFrames = 0;
  let animationTotal = 0;
  let renderTotal = 0;
  let cpuTotal = 0;
  const frameSamples: number[] = [];
  let slowWindows = 0;
  controls.addEventListener('change', requestRender);
  glideBusy = () => glide !== null;
  reducedMotion.addEventListener('change', () => { needsRender = true; });
  motionControl.addEventListener('change', () => { needsRender = true; });
  canvas.addEventListener('webglcontextlost', event => { event.preventDefault(); status.textContent = 'The reef is resting. Projects remain available below.'; });
  canvas.addEventListener('webglcontextrestored', () => { needsRender = true; status.textContent = 'Reef restored. Drag to orbit · Scroll to zoom'; });
  // WebGPU equivalent of a lost context.
  renderer.onDeviceLost = () => { status.textContent = 'The reef is resting. Projects remain available below.'; };
  window.addEventListener('pagehide', event => {
    if (event.persisted) return;
    renderer.setAnimationLoop(null); controls.dispose();
    post?.dispose(); world.dispose(); renderer.dispose(); audio.dispose();
  });
  renderer.setAnimationLoop(now => {
    const delta = Math.max(0, Math.min((now - previous) / 1000, .05)); previous = now;
    if (document.hidden) return;
    const modal = modalOpen(); controls.enabled = !modal && !glide;
    // The night-dive fade runs on real time, at full frame rate even behind the open settings panel.
    const nightFading = nightDive.tick(now);
    if (modal && !glide && !nightFading && now - previousRender < 100) return;
    if (calm() && !needsRender && !tween && !glide && !nightFading && now > feedbackUntil) return;
    const frameStart = performance.now();
    frameSamples.push(now - previousRender); if (frameSamples.length > 240) frameSamples.shift();
    if (!modal && !calm()) swimTime += delta;
    // Shy drift only with the free camera: frozen during glides and while a card or the About panel is framed.
    world.setShy(!modal && !glide && !returnView);
    const animationStart = performance.now(); if (!modal) world.animate(swimTime, delta);
    animationTotal += performance.now() - animationStart;
    if (tween) {
      const t = Math.min(1, (now - tween.start) / 650); const ease = 1 - (1 - t) ** 3;
      camera.position.lerpVectors(tween.from, tween.to, ease); controls.target.lerpVectors(tween.targetFrom, tween.target, ease);
      if (t === 1) tween = null;
    }
    stepGlide(now);
    controls.update();
    // Zoom-to-cursor can carry the orbit focus down to the sand; keep the focus and camera just above it.
    // A framed close-up (card or About panel open) may aim below the sand to place its subject above the sheet.
    if (!glide && !tween && (camClassic || !returnView)) { if (controls.target.y < 2) controls.target.y = 2; if (camera.position.y < 2.5) camera.position.y = 2.5; }
    world.scene.updateMatrixWorld(true);
    if (!modal && pointerPosition && now - lastPick > 85) { pick(pointerPosition); lastPick = now; }
    anchorLabel();
    // Sound follows the camera (four times a second, only while sound plays): pan the reef and wreck, muffle with distance.
    if (now - lastListen > 250 && audio.listening()) {
      lastListen = now;
      audio.setListener({ distance: camera.position.distanceTo(reefCenter), reefPan: soundPan(reefCenter), wreckPan: soundPan(wreckCenter), wreckDistance: camera.position.distanceTo(wreckCenter) });
    }
    const renderStart = performance.now();
    if (post) post.render(swimTime, delta); else renderer.render(world.scene, camera);
    // Resolve every rendered frame so the query pool never fills; the value covers all passes of the frame.
    if (gpuTimer && !gpuPending) {
      gpuPending = true;
      void renderer.resolveTimestampsAsync(THREE.TimestampQuery.RENDER).then(ms => { if (typeof ms === 'number') metrics.gpuMs = +ms.toFixed(2); }).finally(() => { gpuPending = false; });
    }
    renderTotal += performance.now() - renderStart; cpuTotal += performance.now() - frameStart;
    previousRender = now; needsRender = false; sampleFrames++; metrics.frames++;
    if (now - sampleStart >= 1200) {
      metrics.fps = +(sampleFrames * 1000 / (now - sampleStart)).toFixed(1);
      metrics.frameMs = +((now - sampleStart) / sampleFrames).toFixed(2);
      metrics.animationMs = +(animationTotal / sampleFrames).toFixed(2); metrics.renderCpuMs = +(renderTotal / sampleFrames).toFixed(2);
      const ordered = [...frameSamples].sort((a, b) => a - b);
      metrics.medianFrameMs = +ordered[Math.floor(ordered.length * .5)].toFixed(2);
      metrics.p95FrameMs = +ordered[Math.min(ordered.length - 1, Math.floor(ordered.length * .95))].toFixed(2);
      metrics.totalCpuMs = +(cpuTotal / sampleFrames).toFixed(2);
      Object.assign(metrics, { drawCalls: renderer.info.render.drawCalls, triangles: renderer.info.render.triangles, geometries: renderer.info.memory.geometries, textures: renderer.info.memory.textures, pixelRatio: renderer.getPixelRatio(), quality: qualityControl.value });
      diagnostics.textContent = JSON.stringify(metrics); diagnostics.dataset.ready = 'true';
      if (!modal && qualityControl.value === 'auto') {
        slowWindows = metrics.fps < 43 ? slowWindows + 1 : Math.max(0, slowWindows - 1);
        if (slowWindows >= 2 && autoRatio > .85) { autoRatio = Math.max(.85, autoRatio - .15); refreshQuality(); slowWindows = 0; }
      }
      sampleStart = now; sampleFrames = 0; animationTotal = 0; renderTotal = 0; cpuTotal = 0;
    }
  });
  host.dataset.ready = 'true'; markSceneReady();
  // Fade the loader out while the canvas fades in (see style.css), instead of a hard swap.
  loader.classList.add('is-leaving');
  // Round 3b "surfacing" loader (.ui-v3.p2) clears over ~0.9 s; the previous loader faded in 0.5 s.
  const surfacing = document.documentElement.classList.contains('ui-v3') && document.documentElement.classList.contains('p2');
  setTimeout(() => { loader.hidden = true; }, calm() ? 0 : surfacing ? 950 : 520);
  status.textContent = matchMedia('(pointer: coarse)').matches ? 'Drag to orbit · Pinch to zoom · Tap an animal' : 'Drag to orbit · Scroll to zoom · Select an animal';
}

if (new URL(location.href).searchParams.get('view') === 'projects') {
  loader.hidden = true; reset.disabled = true; host.dataset.ready = 'directory'; markSceneReady();
  status.textContent = 'Explore the project collection. No 3D rendering is running.';
  picker.showModal();
} else void start().catch(error => {
  console.error(error); loader.hidden = true; host.dataset.ready = 'fallback'; markSceneReady();
  status.textContent = 'Explore every project through the Projects directory.'; reset.disabled = true;
});
