// Lightweight screenshot regression check (`npm run check:visual`).
// Loads the reef with the WebGL2 backend (`?gl=1`) and reduced motion, so the swim clock only moves when the
// test sets it, freezes it at a fixed time, and captures the home view plus three project cards. Each shot is
// compared with a small committed baseline in tests/visual/ (640×400 WebP). A shot fails when more than
// MAX_CHANGED of its pixels (0.1 % home, 0.3 % cards) differ by more than PIXEL_TOLERANCE on any channel.
//
//   npm run check:visual                 compare against the baselines (starts its own Vite dev server)
//   npm run check:visual -- --update     rewrite the baselines after an intended visual change
//   VISUAL_URL=http://127.0.0.1:4173/ npm run check:visual   test an already-running server or a built preview
//   VISUAL_OUT=some/folder               also keep the full-size screenshots there
//   VISUAL_QUERY='&night=1'              extra URL flags (use a separate VISUAL_BASELINES folder)
import { mkdir, writeFile, access } from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';
import { chromium } from 'playwright';

const update = process.argv.includes('--update');
const root = process.cwd();
const baselineDir = path.resolve(root, process.env.VISUAL_BASELINES ?? 'tests/visual');
const reportDir = path.join(root, 'output/review/visual-check');
const SIZE = { width: 960, height: 600 };
const STORED = { width: 640, height: 400 };
const SWIM_TIME = 12;
const PIXEL_TOLERANCE = 24; // per channel, 0–255, after a light blur (covers WebP storage and rasterizer noise)
// Fraction of pixels allowed past the tolerance. Cards get more room: the selected animal's highlight behind the
// card is eased in real time, so it varies a little from run to run (measured noise: home 0.02 %, cards up to 0.15 %).
const MAX_CHANGED = { home: 0.001, card: 0.003 };
const CARDS = ['futwar', 'gas', 'singapore'];

let server;
let base = process.env.VISUAL_URL;
if (!base) {
  const { createServer } = await import('vite');
  server = await createServer({ root, logLevel: 'error', server: { host: '127.0.0.1', port: Number(process.env.PORT ?? 5180) } });
  await server.listen();
  base = server.resolvedUrls.local[0];
}
const executablePath = await access('/usr/bin/google-chrome').then(() => '/usr/bin/google-chrome', () => undefined);
const browser = await chromium.launch({ executablePath, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const context = await browser.newContext({ viewport: SIZE, deviceScaleFactor: 1, reducedMotion: 'reduce' });
const page = await context.newPage();
const errors = [];
page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
page.on('pageerror', error => errors.push(error.message));

/** Freeze the swim clock at SWIM_TIME and let a few frames settle (shader compiles finish, post stack fills). */
async function settle() {
  await page.evaluate(async time => {
    const frames = n => new Promise(resolve => { const step = () => (n-- > 0 ? requestAnimationFrame(step) : resolve()); step(); });
    for (let i = 0; i < 4; i++) { window.__reef.swim(time); await frames(3); await new Promise(r => setTimeout(r, 250)); }
  }, SWIM_TIME);
}

const shots = [];
await page.goto(new URL(`?gl=1${process.env.VISUAL_QUERY ?? ''}`, base).href);
await page.waitForFunction(() => document.querySelector('#aquarium')?.dataset.ready === 'true', null, { timeout: 300_000 });
await page.waitForFunction(() => document.querySelector('#reef-loading')?.hidden, null, { timeout: 30_000 });
await settle();
shots.push(['home', await page.screenshot()]);
// Optional reef close-ups (VISUAL_CLOSEUPS=1), used when checking model compression; not part of the baselines.
const CLOSEUPS = process.env.VISUAL_CLOSEUPS ? [['close-peak', [22, 26, 24], [0, 16, 0]], ['close-wreck', [-34, 10, 18], [-18, 4, 6]], ['close-ledge', [14, 9, 30], [6, 6, 10]]] : [];
for (const [name, position, target] of CLOSEUPS) {
  await page.evaluate(([p, t]) => { const { camera, controls } = window.__reef; camera.position.set(...p); controls.target.set(...t); controls.update(); }, [position, target]);
  await settle();
  shots.push([name, await page.screenshot()]);
}
if (CLOSEUPS.length) await page.click('#reset');
for (const id of CARDS) {
  await page.evaluate(project => {
    document.querySelector('#projects').click();
    document.querySelector(`#project-list button[data-project="${project}"]`).click();
  }, id);
  await page.waitForFunction(() => document.querySelector('#project-dive')?.open, null, { timeout: 60_000 });
  await page.waitForTimeout(1200);
  await page.evaluate(() => document.activeElement?.blur?.());
  await settle();
  shots.push([`card-${id}`, await page.screenshot()]);
  await page.keyboard.press('Escape');
  await page.waitForFunction(() => !document.querySelector('#project-dive')?.open, null, { timeout: 30_000 });
  await page.waitForTimeout(800);
}
await browser.close();
await server?.close();

// A light blur before comparing hides anti-aliasing and WebP edge noise; real changes (moved animals, colour shifts) remain.
const raw = buffer => sharp(buffer).resize(STORED.width, STORED.height).removeAlpha().blur(0.9).raw().toBuffer();
await mkdir(baselineDir, { recursive: true });
if (process.env.VISUAL_OUT) await mkdir(process.env.VISUAL_OUT, { recursive: true });
let failed = errors.length > 0;
const rows = [];
for (const [name, png] of shots) {
  if (process.env.VISUAL_OUT) await writeFile(path.join(process.env.VISUAL_OUT, `${name}.png`), png);
  const file = path.join(baselineDir, `${name}.webp`);
  if (update) {
    await sharp(png).resize(STORED.width, STORED.height).webp({ quality: 92, smartSubsample: true, effort: 6 }).toFile(file);
    rows.push({ shot: name, result: 'baseline written' });
    continue;
  }
  let expected;
  try { expected = await raw(await sharp(file).toBuffer()); } catch { rows.push({ shot: name, result: 'no baseline (run with --update)' }); failed = true; continue; }
  const actual = await raw(png);
  const diff = Buffer.alloc(actual.length);
  let changed = 0;
  for (let i = 0; i < actual.length; i += 3) {
    const delta = Math.max(Math.abs(actual[i] - expected[i]), Math.abs(actual[i + 1] - expected[i + 1]), Math.abs(actual[i + 2] - expected[i + 2]));
    if (delta > PIXEL_TOLERANCE) { changed++; diff[i] = 255; } else { diff[i] = diff[i + 1] = diff[i + 2] = actual[i + 1] >> 2; }
  }
  const fraction = changed / (actual.length / 3);
  const pass = fraction <= (name.startsWith('card') ? MAX_CHANGED.card : MAX_CHANGED.home);
  if (!pass) {
    failed = true;
    await mkdir(reportDir, { recursive: true });
    await sharp(diff, { raw: { ...STORED, channels: 3 } }).png().toFile(path.join(reportDir, `${name}-diff.png`));
    await writeFile(path.join(reportDir, `${name}-actual.png`), png);
  }
  rows.push({ shot: name, changedPixels: `${(fraction * 100).toFixed(3)}%`, result: pass ? 'pass' : 'FAIL' });
}
console.table(rows);
if (errors.length) console.error('Console errors:\n' + errors.join('\n'));
if (failed && !update) console.error(`Visual check failed. Diffs are in ${path.relative(root, reportDir)}/ (red = changed).`);
process.exit(failed ? 1 : 0);
