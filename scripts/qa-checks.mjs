// Content checks (`npm run check:content`). Standalone: it reads only the current working tree.
//
// Bundles the content modules with esbuild (assets become file names, CSS is skipped), then checks:
//   - the project list (count, unique ids, names, categories, colours, link format);
//   - that every project has an animal (species name, outline icon, skin colour), a brief, and card details
//     with the required chart (and well-formed optional charts);
//   - every card theme (or the species-colour default): colours are valid, the accent reads at >= 4.5:1 on the
//     card glass (#0a2d40) and the button text reads at >= 4.5:1 on its fill;
//   - every relative import, CSS url(), public model URL and index.html asset exists on disk;
//   - the résumé is a valid PDF.
// Prints a table and writes output/review/content-checks.json. Exits 1 if anything fails.
import { build } from 'esbuild';
import { readFile, readdir, writeFile, mkdir, access } from 'node:fs/promises';
import { runInNewContext } from 'node:vm';
import path from 'node:path';

const root = process.cwd();
const EXPECTED_PROJECTS = 22;
const GLASS = '#0a2d40';
const MIN_CONTRAST = 4.5;
const CATEGORIES = ['Data Science & ML', 'Software & AI', 'Hardware', 'Engineering'];
const CHART_KINDS = ['gallery', 'image', 'board', 'bars', 'prob', 'gauge', 'stack', 'steps', 'matrix', 'keys', 'shelf', 'contrast', 'cards', 'chat'];
const GITHUB = /^https:\/\/github\.com\/shephmic77\/[A-Za-z0-9._-]+\/?$/;
const HEX = /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i;

// ---------------------------------------------------------------- load the content modules
const bundle = await build({
  stdin: {
    contents: `export { projects, projectDetails } from './project-content';
      export { projectBriefs } from './project-briefs';
      export { species, speciesColors, animalIcon } from './reef-species';
      export { projectThemes } from './project-themes';
      export { CREATURE_MODELS } from './reef-models';`,
    resolveDir: path.join(root, 'src'), loader: 'ts',
  },
  nodePaths: [path.join(root, 'node_modules')], bundle: true, format: 'cjs', platform: 'neutral', write: false, logLevel: 'error',
  mainFields: ['module', 'main'],
  plugins: [{ name: 'content-only', setup(b) {
    b.onResolve({ filter: /^three(\/|$)/ }, args => ({ path: args.path, namespace: 'stub' }));
    b.onLoad({ filter: /.*/, namespace: 'stub' }, () => ({ contents: 'module.exports = new Proxy({}, { get: () => function () {} });', loader: 'js' }));
    b.onLoad({ filter: /\.(png|jpe?g|webp|avif|svg|pdf)$/ }, args => ({ contents: `export default ${JSON.stringify(path.basename(args.path))}`, loader: 'js' }));
    b.onLoad({ filter: /\.css$/ }, () => ({ contents: '', loader: 'js' }));
  } }],
});
// animalIcon builds an SVG; a tiny element stub records the outline path it draws.
const element = () => { const attributes = {}; return { attributes, setAttribute(k, v) { attributes[k] = v; }, append(...children) { this.children = children; }, namespaceURI: 'svg' }; };
const sandbox = { module: { exports: {} }, document: { createElementNS: element, createElement: element, documentElement: { classList: { contains: () => true } } }, URLSearchParams, location: { search: '' }, console };
sandbox.exports = sandbox.module.exports;
runInNewContext(bundle.outputFiles[0].text, sandbox);
const { projects, projectDetails, projectBriefs, species, speciesColors, animalIcon, projectThemes, CREATURE_MODELS } = sandbox.module.exports;

// ---------------------------------------------------------------- check helpers
const results = [];
function check(name, run) {
  const problems = [];
  try { run(message => problems.push(message)); } catch (error) { problems.push(`threw: ${error.message}`); }
  results.push({ check: name, result: problems.length ? 'FAIL' : 'pass', problems });
}
const exists = file => access(file).then(() => true, () => false);
const luminance = hex => {
  const full = hex.length === 4 ? '#' + [...hex.slice(1)].map(c => c + c).join('') : hex;
  const [r, g, b] = [1, 3, 5].map(i => parseInt(full.slice(i, i + 2), 16) / 255).map(c => c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4);
  return .2126 * r + .7152 * g + .0722 * b;
};
const contrast = (a, b) => { const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p); return (x + .05) / (y + .05); };
const ids = projects.map(p => p.id);

// ---------------------------------------------------------------- projects
check(`${EXPECTED_PROJECTS} projects with unique ids`, fail => {
  if (projects.length !== EXPECTED_PROJECTS) fail(`found ${projects.length} projects`);
  const seen = new Set();
  for (const id of ids) { if (seen.has(id)) fail(`duplicate id ${id}`); seen.add(id); if (!/^[a-z0-9]+$/.test(id)) fail(`id "${id}" is not lowercase alphanumeric`); }
  const names = new Set();
  for (const p of projects) { if (names.has(p.name)) fail(`duplicate name ${p.name}`); names.add(p.name); }
});
check('Every project has a name, category, description, tools and colour', fail => {
  for (const p of projects) {
    if (!p.name?.trim()) fail(`${p.id}: name missing`);
    if (!CATEGORIES.includes(p.category)) fail(`${p.id}: unknown category "${p.category}"`);
    if (!p.description?.trim()) fail(`${p.id}: description missing`);
    if (!Array.isArray(p.tools) || !p.tools.length) fail(`${p.id}: tools missing`);
    if (!HEX.test(p.color ?? '')) fail(`${p.id}: colour "${p.color}" is not a hex colour`);
  }
});
const noLink = projects.filter(p => !p.link).map(p => p.id);
check('Repository links are well-formed GitHub URLs', fail => {
  for (const p of projects) if (p.link !== undefined && !GITHUB.test(p.link)) fail(`${p.id}: "${p.link}" is not https://github.com/shephmic77/<repo>`);
  // Only the engineering collection (CAD work, no repository) is allowed to have no link.
  for (const id of noLink) if (id !== 'engineering') fail(`${id}: link missing`);
});

// ---------------------------------------------------------------- animals
check('Every project has an animal: species name, outline icon and skin colour', fail => {
  const fallback = animalIcon('__none__').children[0].attributes.d;
  for (const id of ids) {
    if (!species[id]?.trim()) fail(`${id}: species name missing`);
    const outline = animalIcon(id).children?.[0]?.attributes.d;
    if (!outline || outline === fallback) fail(`${id}: outline icon missing (falls back to the generic fish)`);
    if (!HEX.test(speciesColors[id] ?? '')) fail(`${id}: species colour missing or invalid`);
  }
  for (const id of Object.keys(species)) if (!ids.includes(id)) fail(`species entry "${id}" has no project`);
  for (const id of Object.keys(speciesColors)) if (!ids.includes(id)) fail(`species colour "${id}" has no project`);
  const names = Object.values(species); if (new Set(names).size !== names.length) fail('two projects share a species name');
});
check('Creature models point at projects (or the submarine)', fail => {
  for (const key of Object.keys(CREATURE_MODELS)) if (key !== 'submarine' && !ids.includes(key)) fail(`model entry "${key}" has no project`);
});

// ---------------------------------------------------------------- briefs and card details
check('Every project has a brief (summary and flow)', fail => {
  for (const id of ids) {
    const brief = projectBriefs[id];
    if (!brief?.summary?.trim()) fail(`${id}: brief summary missing`);
    if (!Array.isArray(brief?.flow) || !brief.flow.length) fail(`${id}: brief flow missing`);
  }
  for (const id of Object.keys(projectBriefs)) if (!ids.includes(id)) fail(`brief "${id}" has no project`);
});
function checkChart(where, chart, fail) {
  if (!chart || typeof chart !== 'object') { fail(`${where}: chart missing`); return; }
  if (!CHART_KINDS.includes(chart.kind)) fail(`${where}: unknown chart kind "${chart.kind}"`);
  if (!chart.title?.trim()) fail(`${where}: chart title missing`);
  if (chart.kind === 'image' && (!chart.src || !chart.alt?.trim())) fail(`${where}: image needs src and alt text`);
  if (chart.kind === 'gallery') for (const image of chart.images ?? []) if (!image.src || !image.alt?.trim()) fail(`${where}: gallery image needs src and alt text`);
  for (const key of ['items', 'steps', 'segments', 'rows', 'keys', 'pieces', 'groups', 'images']) if (key in chart && !(Array.isArray(chart[key]) && chart[key].length)) fail(`${where}: ${key} is empty`);
}
check('Every project has card details with the required chart', fail => {
  for (const id of ids) {
    const d = projectDetails[id];
    if (!d) { fail(`${id}: card details missing`); continue; }
    if (!d.tagline?.trim()) fail(`${id}: tagline missing`);
    if (!Array.isArray(d.overview) || !d.overview.length) fail(`${id}: overview missing`);
    if (!Array.isArray(d.data)) fail(`${id}: data list missing`);
    if (!Array.isArray(d.findings)) fail(`${id}: findings list missing`);
    checkChart(`${id} chart`, d.chart, fail);
    if (d.extra) checkChart(`${id} extra`, d.extra, fail);
    for (const [tab, charts] of Object.entries(d.graphics ?? {})) charts.forEach((chart, i) => checkChart(`${id} graphics.${tab}[${i}]`, chart, fail));
  }
  for (const id of Object.keys(projectDetails)) if (!ids.includes(id)) fail(`details "${id}" have no project`);
});

// ---------------------------------------------------------------- themes and contrast
const themeRows = [];
check(`Every card theme (or the default) is valid and readable (>= ${MIN_CONTRAST}:1 on ${GLASS})`, fail => {
  for (const id of Object.keys(projectThemes)) if (!ids.includes(id)) fail(`theme "${id}" has no project`);
  for (const p of projects) {
    const own = projectThemes[p.id];
    // Same fallback as themeFor() in project-themes.ts: the project colour, with dark text on it.
    const theme = own ?? { accent: p.color, fill: p.color, onFill: '#062130', secondary: p.color, tint: p.color, series: [p.color] };
    for (const key of ['accent', 'fill', 'onFill', 'secondary', 'tint']) if (!HEX.test(theme[key] ?? '')) fail(`${p.id}: theme ${key} "${theme[key]}" is not a hex colour`);
    if (!Array.isArray(theme.series) || !theme.series.length || theme.series.some(c => !HEX.test(c))) fail(`${p.id}: theme series invalid`);
    if (!HEX.test(theme.accent) || !HEX.test(theme.fill) || !HEX.test(theme.onFill)) continue;
    const accent = contrast(theme.accent, GLASS), button = contrast(theme.onFill, theme.fill);
    themeRows.push({ project: p.id, theme: own ? 'own' : 'default', accent: theme.accent, accentContrast: +accent.toFixed(2), buttonContrast: +button.toFixed(2) });
    if (accent < MIN_CONTRAST) fail(`${p.id}: accent ${theme.accent} is ${accent.toFixed(2)}:1 on ${GLASS}`);
    if (button < MIN_CONTRAST) fail(`${p.id}: button text ${theme.onFill} on ${theme.fill} is ${button.toFixed(2)}:1`);
  }
});

// ---------------------------------------------------------------- assets
async function sourceFiles(dir) {
  const out = [];
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...await sourceFiles(full));
    else if (/\.(ts|css)$/.test(entry.name)) out.push(full);
  }
  return out;
}
const missing = [];
let assetRefs = 0;
for (const file of await sourceFiles(path.join(root, 'src'))) {
  const text = await readFile(file, 'utf8');
  const refs = [...text.matchAll(/(?:from\s+|import\s*\(?\s*)['"](\.{1,2}\/[^'"]+)['"]/g), ...text.matchAll(/url\(\s*['"]?(\.{1,2}\/[^'")]+)['"]?\s*\)/g)].map(m => m[1]);
  for (const ref of refs) {
    assetRefs++;
    const target = path.resolve(path.dirname(file), ref.replace(/\?.*$/, ''));
    const candidates = /\.[a-z0-9]+$/i.test(target) ? [target] : ['.ts', '.tsx', '.js', '/index.ts'].map(ext => target + ext);
    if (!(await Promise.all(candidates.map(exists))).some(Boolean)) missing.push(`${path.relative(root, file)} → ${ref}`);
  }
  for (const m of text.matchAll(/['"`/](models\/[A-Za-z0-9_/.-]+\.glb)/g)) {
    assetRefs++;
    if (!await exists(path.join(root, 'public', m[1]))) missing.push(`${path.relative(root, file)} → public/${m[1]}`);
  }
}
for (const spec of Object.values(CREATURE_MODELS)) {
  if (spec.pending) continue;
  assetRefs++;
  const file = path.join('public/models/creatures', `${spec.file}.glb`);
  if (!await exists(path.join(root, file))) missing.push(`reef-models.ts → ${file}`);
}
const html = await readFile(path.join(root, 'index.html'), 'utf8');
for (const m of html.matchAll(/(?:href|src)="(?!https?:|#|data:)\/?([^"?]+)"/g)) {
  assetRefs++;
  if (!await exists(path.join(root, 'public', m[1])) && !await exists(path.join(root, m[1]))) missing.push(`index.html → ${m[1]}`);
}
check('Every imported asset, model and page asset exists', fail => missing.forEach(fail));
const resume = await readFile(path.join(root, 'output/pdf/Michael_Shepherd_Resume.pdf')).catch(() => null);
check('Résumé is a valid PDF', fail => { if (!resume) fail('output/pdf/Michael_Shepherd_Resume.pdf missing'); else if (resume.subarray(0, 4).toString() !== '%PDF') fail('not a PDF'); });

// ---------------------------------------------------------------- report
const failed = results.filter(r => r.result === 'FAIL');
console.table(results.map(r => ({ check: r.check, result: r.result })));
for (const r of failed) console.error(`\n✗ ${r.check}\n  - ${r.problems.join('\n  - ')}`);
console.log(`${projects.length} projects · ${Object.keys(projectThemes).length} own themes · ${assetRefs} asset references checked`
  + (noLink.length ? ` · no repository link: ${noLink.join(', ')}` : ''));
console.log(`Lowest accent contrast: ${themeRows.reduce((a, b) => (b.accentContrast < a.accentContrast ? b : a)).project} ${Math.min(...themeRows.map(r => r.accentContrast))}:1`);
await mkdir(path.join(root, 'output/review'), { recursive: true });
await writeFile(path.join(root, 'output/review/content-checks.json'), JSON.stringify({ checkedAt: new Date().toISOString(), projectCount: projects.length, results, themes: themeRows }, null, 2));
process.exit(failed.length ? 1 : 0);
