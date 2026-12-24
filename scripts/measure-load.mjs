// Cold-load measurement of a production build (`npm run build` first).
// Serves dist/ like Vercel's CDN does (brotli only for text types; GLB, images and PDF are sent as-is),
// then loads `?gl=1` in headless Chrome under simulated slow 4G (150 ms RTT, 1.6 Mbps down, 0.75 Mbps up)
// and 4x CPU throttle. Prints transfer sizes by type and the paint / scene-ready timings.
// Usage: node scripts/measure-load.mjs [distDir] [runs]
import http from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { brotliCompressSync, constants } from 'node:zlib';
import path from 'node:path';
import { chromium } from 'playwright';

const dist = path.resolve(process.argv[2] ?? 'dist');
const runs = Number(process.argv[3] ?? 1);
const cpuRate = Number(process.env.CPU ?? 4);
const port = Number(process.env.PORT ?? 5502);
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.json': 'application/json',
  '.glb': 'model/gltf-binary', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.avif': 'image/avif', '.pdf': 'application/pdf' };
const compressible = /^(text\/|image\/svg|application\/json)/;
const cache = new Map();
const server = http.createServer(async (req, res) => {
  try {
    let file = path.join(dist, decodeURIComponent(new URL(req.url, 'http://x').pathname));
    if ((await stat(file)).isDirectory()) file = path.join(file, 'index.html');
    const type = types[path.extname(file)] ?? 'application/octet-stream';
    let body = await readFile(file);
    const headers = { 'Content-Type': type, 'Cache-Control': 'no-store' };
    if (compressible.test(type) && /\bbr\b/.test(req.headers['accept-encoding'] ?? '')) {
      if (!cache.has(file)) cache.set(file, brotliCompressSync(body, { params: { [constants.BROTLI_PARAM_QUALITY]: 9 } }));
      body = cache.get(file); headers['Content-Encoding'] = 'br';
    }
    res.writeHead(200, { ...headers, 'Content-Length': body.length }); res.end(body);
  } catch { res.writeHead(404); res.end(); }
}).listen(port, '127.0.0.1');

const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const results = [];
for (let run = 0; run < runs; run++) {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();
  const cdp = await context.newCDPSession(page);
  await cdp.send('Network.enable');
  await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });
  await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 150, downloadThroughput: 1.6e6 / 8, uploadThroughput: 0.75e6 / 8 });
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: cpuRate });
  const requests = new Map(), bytes = {}, starts = new Map(), glb = [];
  cdp.on('Network.requestWillBeSent', e => starts.set(e.requestId, e.timestamp));
  cdp.on('Network.responseReceived', e => requests.set(e.requestId, e.response.url));
  cdp.on('Network.loadingFinished', e => {
    const url = requests.get(e.requestId); if (!url) return;
    const ext = path.extname(new URL(url).pathname) || '.html';
    const key = ext === '.glb' ? 'models (.glb)' : ext === '.js' ? 'JavaScript' : ext === '.css' ? 'CSS' : ext === '.html' ? 'HTML' : `other (${ext})`;
    bytes[key] = (bytes[key] ?? 0) + e.encodedDataLength;
    if (ext === '.glb' && !url.includes('/creatures/')) glb.push(`${path.basename(url)} ${(starts.get(e.requestId) - origin).toFixed(1)}→${(e.timestamp - origin).toFixed(1)}s`);
    if (url.includes('/creatures/')) creatures = [Math.min(creatures[0], starts.get(e.requestId) - origin), Math.max(creatures[1], e.timestamp - origin)];
  });
  const errors = [];
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  let origin = 0, creatures = [Infinity, 0];
  cdp.on('Network.requestWillBeSent', e => { if (!origin) origin = e.timestamp; });
  const t0 = Date.now();
  await page.goto(`http://127.0.0.1:${port}/?gl=1`, { waitUntil: 'commit' });
  await page.waitForFunction(() => document.querySelector('#aquarium')?.dataset.ready, null, { timeout: 600_000, polling: 250 });
  const sceneReadyWall = (Date.now() - t0) / 1000;
  const timing = await page.evaluate(() => ({
    fcp: performance.getEntriesByName('first-contentful-paint')[0]?.startTime ?? null,
    ready: document.querySelector('#aquarium').dataset.ready,
    metrics: (window).__reef?.metrics ? { startupMs: Math.round(window.__reef.metrics.startupMs), modelWaitMs: Math.round(window.__reef.metrics.modelWaitMs), sceneBuildMs: Math.round(window.__reef.metrics.sceneBuildMs) } : null,
    nav: performance.getEntriesByType('navigation')[0]?.domContentLoadedEventEnd ?? null,
  }));
  // Let late requests (fonts, decor) settle so totals include everything fetched for the home view.
  await page.waitForTimeout(3000);
  const total = Object.values(bytes).reduce((a, b) => a + b, 0);
  results.push({ run, fcpMs: Math.round(timing.fcp), domContentLoadedMs: Math.round(timing.nav), sceneReadyS: +sceneReadyWall.toFixed(1), ready: timing.ready,
    transferKB: Math.round(total / 1024), phases: timing.metrics, glb, creatures: `${creatures[0].toFixed(1)}→${creatures[1].toFixed(1)}s`, byTypeKB: Object.fromEntries(Object.entries(bytes).map(([k, v]) => [k, Math.round(v / 1024)])), consoleErrors: errors });
  console.log(JSON.stringify(results.at(-1)));
  await context.close();
}
await browser.close(); server.close();
