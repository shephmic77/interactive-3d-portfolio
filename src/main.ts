import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { projects } from './project-content';
import { animalIcon, species, speciesColors } from './reef-species';
import { ReefAudio } from './reef-audio';
import { creatureDistance } from './reef-picking';
import resumeUrl from '../output/pdf/Michael_Shepherd_Resume.pdf?url';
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
const volumeControl = document.querySelector<HTMLInputElement>('#volume')!;
const loader = document.querySelector<HTMLElement>('#reef-loading')!;
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const audio = new ReefAudio();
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
volumeControl.value = readSetting('volume', '25');
qualityControl.value = ['auto', 'high', 'low'].includes(readSetting('quality', 'auto')) ? readSetting('quality', 'auto') : 'auto';
const calm = () => motionControl.checked || reducedMotion.matches;
let highlightProject = (_id: string, _frame = false) => {};
let refreshQuality = () => {};
let requestRender = () => {};
let projectRequest = 0;

async function presentProject(id: string, fromHistory = false, section?: string, trigger?: HTMLElement) {
  const project = catalog.get(id);
  if (!project) return;
  highlightProject(id, !fromHistory);
  const request = ++projectRequest;
  const { openProject } = await import('./project-dive');
  if (request !== projectRequest) return;
  openProject(project, { fromHistory, section, trigger });
  audio.cue();
}
document.querySelector('#project-count')!.textContent = String(projects.length);
pickerButton.addEventListener('click', () => { picker.showModal(); audio.cue(); });
document.querySelector('.skip-link')!.addEventListener('click', event => { event.preventDefault(); picker.showModal(); });
document.querySelector('#about')!.addEventListener('click', () => { bio.showModal(); audio.cue(); });
document.querySelector('#settings-button')!.addEventListener('click', () => settings.showModal());
// Importing an asset URL does not fetch the PDF; the native download starts on activation.
document.querySelector<HTMLAnchorElement>('#resume-download')!.href = resumeUrl;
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
  arrow.textContent = '↗'; arrow.setAttribute('aria-hidden', 'true');
  button.append(portrait, text, arrow); button.setAttribute('aria-haspopup', 'dialog');
  button.addEventListener('click', () => { picker.close(); void presentProject(project.id, false, undefined, pickerButton); });
  item.append(button); projectList.append(item);
}
motionControl.addEventListener('change', () => { saveSetting('calm', String(motionControl.checked)); requestRender(); });
qualityControl.addEventListener('change', () => { saveSetting('quality', qualityControl.value); refreshQuality(); });
soundControl.addEventListener('change', () => {
  saveSetting('sound', String(soundControl.checked));
  void audio.setEnabled(soundControl.checked, +volumeControl.value / 100);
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
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.14;
  const canvas = renderer.domElement; canvas.tabIndex = 0;
  canvas.setAttribute('aria-label', 'Explore the reef. Arrow keys orbit, plus and minus zoom, J and K select animals, Enter opens a project, Home resets.');
  host.append(canvas);
  const camera = new THREE.PerspectiveCamera(43, 1, .15, 240);
  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true; controls.dampingFactor = .065; controls.enablePan = false;
  controls.minDistance = 39; controls.maxDistance = 145;
  controls.minPolarAngle = .42; controls.maxPolarAngle = Math.PI * .46;
  controls.rotateSpeed = .6; controls.zoomSpeed = .65;
  let tween: { start: number; from: THREE.Vector3; targetFrom: THREE.Vector3; to: THREE.Vector3; target: THREE.Vector3 } | null = null;
  let homeView = true;
  let initialized = false;
  let needsRender = true;
  let feedbackUntil = 0;
  requestRender = () => { needsRender = true; feedbackUntil = performance.now() + 400; };
  let autoRatio = Math.min(devicePixelRatio, 1.4);
  let applyWorldQuality = () => {};
  const pixelRatio = () => qualityControl.value === 'low' ? 1 : qualityControl.value === 'high' ? Math.min(devicePixelRatio, 1.75) : autoRatio;
  refreshQuality = () => { renderer.setPixelRatio(pixelRatio()); renderer.setSize(host.clientWidth, host.clientHeight); applyWorldQuality(); needsRender = true; };
  refreshQuality();
  function transition(to: THREE.Vector3, target: THREE.Vector3, immediate = false) {
    if (immediate || calm()) { camera.position.copy(to); controls.target.copy(target); tween = null; }
    else tween = { start: performance.now(), from: camera.position.clone(), targetFrom: controls.target.clone(), to, target };
    needsRender = true;
  }
  function home(immediate = false) {
    homeView = true;
    const portrait=camera.aspect<.85;
    const target = portrait ? new THREE.Vector3(1.3,14.5,3.5) : new THREE.Vector3(0,15,0);
    transition(new THREE.Vector3(76, 60, 49).lerp(target, portrait ? -.26 : .16), target, immediate);
  }
  function resize() {
    camera.aspect = host.clientWidth / host.clientHeight; camera.fov = camera.aspect < .85 ? 54 : 43;
    camera.filmOffset = -.25 * camera.aspect * camera.getFilmWidth() * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * THREE.MathUtils.smoothstep(camera.aspect, 1.2, 2.03);
    camera.updateProjectionMatrix(); renderer.setSize(host.clientWidth, host.clientHeight);
    if (initialized && homeView) home(true); needsRender = true;
  }
  resize(); home(true); controls.update();
  reset.addEventListener('click', () => home()); window.addEventListener('resize', resize);
  controls.addEventListener('start', () => { tween = null; homeView = false; });
  canvas.addEventListener('wheel', () => { tween = null; homeView = false; }, { passive: true });
  loader.querySelector('p')!.textContent = 'Shaping the reef…';
  await new Promise<void>(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve())));
  const { buildAquarium } = await import('./aquarium');
  const sceneStart = performance.now();
  const world = buildAquarium();
  const sceneBuildMs = performance.now() - sceneStart;
  applyWorldQuality = () => world.setQuality(qualityControl.value === 'low' ? 'low' : qualityControl.value === 'high' ? 'high' : autoRatio < 1 ? 'low' : 'medium');
  applyWorldQuality();
  initialized = true;
  if (world.scene.fog instanceof THREE.Fog) { world.scene.fog.near = 112; world.scene.fog.far = 220; }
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
  function showHover(hit: Hit | null) {
    if (hover !== hit) { needsRender = true; feedbackUntil = performance.now() + 400; }
    hover = hit; world.setHovered(hit ?? selected); canvas.style.cursor = hit ? 'pointer' : 'grab';
    label.hidden = !hit;
    if (hit) label.textContent = `${species[projectKey(String(hit.object.userData.key))] ?? 'Yellow submarine'} · ${hit.label}`;
  }
  function anchorLabel() {
    if (!hover || modalOpen()) { label.hidden = true; return; }
    hover.object.getWorldPosition(center); projected.copy(center).project(camera);
    if (projected.z < -1 || projected.z > 1) { label.hidden = true; return; }
    label.style.left = `${THREE.MathUtils.clamp((projected.x + 1) * bounds.width / 2 + bounds.left, 100, innerWidth - 100)}px`;
    label.style.top = `${Math.max(16, (1 - projected.y) * bounds.height / 2 + bounds.top - 48)}px`; label.hidden = false;
  }
  function selectHit(hit: Hit) {
    selected = hit; showHover(null);
    if (hit.object.userData.key === 'submarine') { bio.showModal(); audio.cue(); }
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
    if (press && Math.hypot(event.clientX - press.x, event.clientY - press.y) > (event.pointerType === 'touch' ? 11 : 7)) press = null;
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
    if (event.key.toLowerCase() === 'p') { event.preventDefault(); picker.showModal(); }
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
  const debug = new URL(location.href).searchParams.has('debug');
  // WebGLRenderer in r180 requires WebGL2; the older union remains in @types/three.
  const gl = renderer.getContext() as WebGL2RenderingContext;
  const gpuTimer = debug ? gl.getExtension('EXT_disjoint_timer_query_webgl2') as { TIME_ELAPSED_EXT: number; GPU_DISJOINT_EXT: number } | null : null;
  let gpuQuery: WebGLQuery | null = null;
  const metrics = { startupMs: performance.now() - startupStart, sceneBuildMs, fps: 0, frameMs: 0, medianFrameMs: 0, p95FrameMs: 0, totalCpuMs: 0, animationMs: 0, renderCpuMs: 0, gpuMs: null as number | null, gpuTimerSupported: !!gpuTimer, drawCalls: 0, triangles: 0, geometries: 0, textures: 0, pixelRatio: pixelRatio(), quality: qualityControl.value, frames: 0 };
  const diagnostics = document.querySelector<HTMLOutputElement>('#reef-metrics')!;
  diagnostics.hidden = !debug;
  (window as unknown as { __reef: unknown }).__reef = { renderer, camera, world, metrics, focus: highlightProject };
  let swimTime = 0;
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
  reducedMotion.addEventListener('change', () => { needsRender = true; });
  motionControl.addEventListener('change', () => { needsRender = true; });
  canvas.addEventListener('webglcontextlost', event => { event.preventDefault(); status.textContent = 'The reef is resting. Projects remain available below.'; });
  canvas.addEventListener('webglcontextrestored', () => { needsRender = true; status.textContent = 'Reef restored. Drag to orbit · Scroll to zoom'; });
  window.addEventListener('pagehide', event => {
    if (event.persisted) return;
    renderer.setAnimationLoop(null); controls.dispose();
    if (gpuQuery) gl.deleteQuery(gpuQuery);
    world.dispose(); renderer.dispose(); audio.dispose();
  });
  renderer.setAnimationLoop(now => {
    const delta = Math.max(0, Math.min((now - previous) / 1000, .05)); previous = now;
    if (document.hidden) return;
    const modal = modalOpen(); controls.enabled = !modal;
    if (modal && now - previousRender < 100) return;
    if (calm() && !needsRender && !tween && now > feedbackUntil) return;
    const frameStart = performance.now();
    frameSamples.push(now - previousRender); if (frameSamples.length > 240) frameSamples.shift();
    if (!modal && !calm()) swimTime += delta;
    const animationStart = performance.now(); if (!modal) world.animate(swimTime, delta);
    animationTotal += performance.now() - animationStart;
    if (tween) {
      const t = Math.min(1, (now - tween.start) / 650); const ease = 1 - (1 - t) ** 3;
      camera.position.lerpVectors(tween.from, tween.to, ease); controls.target.lerpVectors(tween.targetFrom, tween.target, ease);
      if (t === 1) tween = null;
    }
    controls.update(); world.scene.updateMatrixWorld(true);
    if (!modal && pointerPosition && now - lastPick > 85) { pick(pointerPosition); lastPick = now; }
    anchorLabel();
    if (gpuTimer && gpuQuery && gl.getQueryParameter(gpuQuery, gl.QUERY_RESULT_AVAILABLE)) {
      if (!gl.getParameter(gpuTimer.GPU_DISJOINT_EXT)) metrics.gpuMs = +(gl.getQueryParameter(gpuQuery, gl.QUERY_RESULT) / 1e6).toFixed(2);
      else metrics.gpuMs = null;
      gl.deleteQuery(gpuQuery); gpuQuery = null;
    }
    let measuringGpu = false;
    if (gpuTimer && !gpuQuery && metrics.frames > 0 && metrics.frames % 60 === 0) {
      gpuQuery = gl.createQuery();
      if (gpuQuery) { gl.beginQuery(gpuTimer.TIME_ELAPSED_EXT, gpuQuery); measuringGpu = true; }
    }
    const renderStart = performance.now(); renderer.render(world.scene, camera);
    if (measuringGpu) gl.endQuery(gpuTimer!.TIME_ELAPSED_EXT);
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
      Object.assign(metrics, { drawCalls: renderer.info.render.calls, triangles: renderer.info.render.triangles, geometries: renderer.info.memory.geometries, textures: renderer.info.memory.textures, pixelRatio: renderer.getPixelRatio(), quality: qualityControl.value });
      diagnostics.textContent = JSON.stringify(metrics); diagnostics.dataset.ready = 'true';
      if (!modal && qualityControl.value === 'auto') {
        slowWindows = metrics.fps < 43 ? slowWindows + 1 : Math.max(0, slowWindows - 1);
        if (slowWindows >= 2 && autoRatio > .85) { autoRatio = Math.max(.85, autoRatio - .15); refreshQuality(); slowWindows = 0; }
      }
      sampleStart = now; sampleFrames = 0; animationTotal = 0; renderTotal = 0; cpuTotal = 0;
    }
  });
  host.dataset.ready = 'true'; loader.hidden = true;
  status.textContent = matchMedia('(pointer: coarse)').matches ? 'Drag to orbit · Pinch to zoom · Tap an animal' : 'Drag to orbit · Scroll to zoom · Select an animal';
}

if (new URL(location.href).searchParams.get('view') === 'projects') {
  loader.hidden = true; reset.disabled = true; host.dataset.ready = 'directory';
  status.textContent = 'Explore the project collection. No 3D rendering is running.';
  picker.showModal();
} else void start().catch(error => {
  console.error(error); loader.hidden = true; host.dataset.ready = 'fallback';
  status.textContent = 'Explore every project through the Projects directory.'; reset.disabled = true;
});
