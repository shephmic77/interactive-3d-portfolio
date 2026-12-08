import { build } from 'esbuild';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { runInNewContext } from 'node:vm';
import assert from 'node:assert/strict';
import path from 'node:path';
import { reviewBaseline } from './review-baseline.mjs';

const root = process.cwd();
const baseline = await reviewBaseline();
async function loadData(directory, current) {
  const result = await build({
    stdin: { contents: `export {projects, projectDetails} from './project-content'; export {projectBriefs} from './project-briefs'; ${current ? "export {species} from './reef-species';" : ''}`,
      resolveDir: path.join(directory, 'src'), loader: 'ts' },
    nodePaths: [path.join(root, 'node_modules')], bundle: true, format: 'cjs', write: false,
    plugins: [{ name: 'asset-paths', setup(build) {
      build.onLoad({ filter: /\.(png|jpg|pdf)$/ }, args => ({ contents: `export default ${JSON.stringify(path.basename(args.path))}`, loader: 'js' }));
    } }],
  });
  const sandbox = { exports: {}, module: { exports: {} } };
  sandbox.exports = sandbox.module.exports;
  runInNewContext(result.outputFiles[0].text, sandbox);
  return JSON.parse(JSON.stringify(sandbox.module.exports));
}

const [oldData, data] = await Promise.all([loadData(baseline, false), loadData(root, true)]);
const results = [];
function check(name, run) { run(); results.push({ name, status: 'pass' }); }
check('All 19 original projects remain available with unique IDs', () => {
  assert.equal(data.projects.length, 19);
  assert.equal(new Set(data.projects.map(p => p.id)).size, 19);
  assert.deepEqual(data.projects.map(p => p.id), oldData.projects.map(p => p.id));
});
check('Project facts, repository links, tools and statuses preserved', () => assert.deepEqual(data.projects, oldData.projects));
check('Existing detailed project content preserved', () => assert.deepEqual(data.projectDetails, oldData.projectDetails));
check('Existing project summaries and workflows preserved', () => assert.deepEqual(data.projectBriefs, oldData.projectBriefs));
check('Every project has its own animal and complete details', () => {
  for (const project of data.projects) {
    assert.ok(data.species[project.id], `${project.id}: animal missing`);
    assert.ok(data.projectDetails[project.id]?.overview?.length, `${project.id}: overview missing`);
    assert.ok(data.projectDetails[project.id]?.chart, `${project.id}: graphic missing`);
    assert.ok(data.projectBriefs[project.id]?.summary, `${project.id}: summary missing`);
    if (project.link) assert.match(project.link, /^https:\/\/github\.com\/shephmic77\//);
  }
});
check('Sunfish, tuna, hammerhead and sardine project mappings preserved', () => {
  assert.equal(data.species.lineup, 'Ocean sunfish');
  assert.equal(data.species.shotmake, 'Bluefin tuna');
  assert.equal(data.species.game, 'Hammerhead shark');
  assert.equal(data.species.engineering, 'Sardine school');
});
const resumePath = 'output/pdf/Michael_Shepherd_Resume.pdf';
const [beforeResume, afterResume] = await Promise.all([readFile(path.join(baseline, resumePath)), readFile(resumePath)]);
check('Resume is a valid PDF and original download content is unchanged', () => {
  assert.equal(afterResume.subarray(0, 4).toString(), '%PDF');
  const digest = b => createHash('sha256').update(b).digest('hex');
  assert.equal(digest(afterResume), digest(beforeResume));
});
const report = { checkedAt: new Date().toISOString(), projectCount: data.projects.length, results,
  scope: 'Content and mapping regression checks. Browser behavior and visual quality are reviewed separately.' };
await mkdir('output/review', { recursive: true });
await writeFile('output/review/content-regression.json', JSON.stringify(report, null, 2));
console.log(JSON.stringify(report, null, 2));
