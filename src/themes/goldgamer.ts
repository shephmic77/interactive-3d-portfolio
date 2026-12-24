/* Card theme: Golden Gamer (2026-12-24). Same system as project-themes.ts / project-figures.ts: a theme only sets
 * colour, a faint texture, a header motif, a heading glyph and figure colours. The card skeleton (header layout, tab
 * bar and order, "At a glance" row, footer) is untouched. Figure CSS lives in goldgamer.css.
 *
 * Metaphor: an achievement rank ladder. A faint pixel-sparkle texture, a header motif of seven rising tier steps with
 * the Gold step crowned by the app's own crest, and a rank-chevron heading glyph.
 *
 * Every number in a figure is copied from the private Golden-Gamer repository (README.md, docs/architecture.md,
 * docs/ranking_methodology.md, core.py, ranking.py, ui.js, metrics.js); the comment above each figure and its Source
 * line name the file. The repository's AGENTS.md keeps personal records private, so no personal score, Elo or rank
 * appears anywhere on the card: only the method, the ladder and the pipeline.
 *
 * Accent: rose gold #f4bf9c, 8.7:1 on the card glass (#0a2d40). Gold is crowded (For the Realm #fcc848, All-Star
 * #feefa6, Shot Make amber #e08f2e, King of the Court #f9835c), so the accent moves to rose gold: its nearest
 * neighbours are kotc (CIEDE2000 16.3), shotmake (16.7) and aisafety (18.1); the plan's minimum stays >= 12
 * (palette check over all 22 accents, /home/claude/theme-tools/palette21.py). onFill #24140a on the fill: 10.8:1.
 * The ladder's bars use a one-hue rose-gold ramp (7 steps; dataviz validator --ordinal: all checks pass) and every
 * rung is labelled with its tier name and bounds; the tier crests keep the app's own tier colours (metrics.js) as
 * identity marks beside those labels, never as the only cue.
 */
import type { ProjectTheme } from '../project-themes';
import type { FigureSlot } from '../project-figures';

const svg = (markup: string) => `url("data:image/svg+xml,${encodeURIComponent(markup.replace(/\s+/g, ' ').trim())}")`;

type Table = { head: string[]; rows: (string | number)[][] };

function el<K extends keyof HTMLElementTagNameMap>(tag: K, className?: string, text?: string) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

/* Same figure shell as project-figures.ts (copied, so the shared file stays untouched). */
function figure(kind: string, o: { title: string; sub?: string; summary: string; note?: string; source: string; table: Table }, body: HTMLElement) {
  const fig = el('figure', `dive-chart th-fig th-fig--${kind}`);
  fig.append(el('figcaption', '', o.title));
  if (o.sub) fig.append(el('p', 'th-fig-sub', o.sub));
  body.setAttribute('role', 'img');
  body.setAttribute('aria-label', o.summary);
  fig.append(body);
  if (o.note) fig.append(el('p', 'th-fig-note', o.note));
  const data = el('details', 'th-fig-data');
  const table = el('table');
  const head = table.createTHead().insertRow();
  for (const cell of o.table.head) head.append(el('th', '', cell));
  const tbody = table.createTBody();
  for (const row of o.table.rows) {
    const tr = tbody.insertRow();
    row.forEach((cell, index) => {
      const td = el(index === 0 ? 'th' : 'td', '', String(cell));
      if (index === 0) td.setAttribute('scope', 'row');
      tr.append(td);
    });
  }
  data.append(el('summary', '', 'Show the numbers'), table);
  fig.append(data, el('p', 'th-fig-source', `Source: ${o.source}`));
  return fig;
}

const tip = <T extends HTMLElement>(node: T, text: string) => { node.dataset.tip = text; return node; };

/* ================================================================================================ textures & motifs */

/* Pixel sparkles: tiny 2 px plus-signs and single pixels, like an achievement screen's glitter (under 3% ink). */
const pixels = svg(`<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96" shape-rendering="crispEdges" fill="#f4bf9c">
  <g fill-opacity=".09"><path d="M14 10h2v2h-2zM12 12h6v2h-6zM14 14h2v2h-2z"/><path d="M66 58h2v2h-2zM64 60h6v2h-6zM66 62h2v2h-2z"/></g>
  <g fill-opacity=".07"><rect x="40" y="30" width="2" height="2"/><rect x="82" y="20" width="2" height="2"/><rect x="26" y="74" width="2" height="2"/><rect x="88" y="86" width="2" height="2"/><rect x="52" y="88" width="2" height="2"/></g>
</svg>`);
/* Seven rising tier steps (heights follow the ladder's lower bounds), the Gold step crowned with the app's crest. */
const tierSteps = svg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 200" fill="none" shape-rendering="geometricPrecision">
  <g fill="#f4bf9c" fill-opacity=".16" stroke="#f4bf9c" stroke-opacity=".42">
    <rect x="22" y="176" width="30" height="24"/><rect x="58" y="158" width="30" height="42"/>
    <rect x="94" y="140" width="30" height="60" fill-opacity=".34" stroke-opacity=".8"/>
    <rect x="130" y="124" width="30" height="76"/><rect x="166" y="112" width="30" height="88"/>
    <rect x="202" y="104" width="30" height="96"/><rect x="238" y="100" width="30" height="100"/>
  </g>
  <g stroke="#f4bf9c" stroke-opacity=".5" stroke-width="2"><path d="M30 170l7-5 7 5M66 152l7-5 7 5M138 118l7-5 7 5M174 106l7-5 7 5M210 98l7-5 7 5M246 94l7-5 7 5"/></g>
  <path d="M109 62l26 11-4 30-22 22-22-22-4-30Z" fill="#f4bf9c" fill-opacity=".2" stroke="#f4bf9c" stroke-opacity=".75" stroke-width="2"/>
  <path d="M92 84l9 6 8-12 8 12 9-6-4 15h-26Z" fill="#f4bf9c" fill-opacity=".6"/>
  <path d="M109 129v8" stroke="#f4bf9c" stroke-opacity=".45" stroke-width="2"/>
</svg>`);
const chevrons = svg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16"><path d="M2 7.2 8 3.4l6 3.8v2.4L8 5.8 2 9.6ZM2 11.6l6-3.8 6 3.8V14l-6-3.8L2 14Z" fill="#000"/></svg>`);

export const themes: Record<string, ProjectTheme> = {
  goldgamer: {
    accent: '#f4bf9c', fill: '#f4bf9c', onFill: '#24140a', secondary: '#dfbf7a', tint: '#c98a5a',
    /* One-hue rose-gold ramp, dark to light, for the seven ordered tiers (validated as ordinal). */
    series: ['#76543a', '#8e6545', '#a77651', '#c0885d'],
    texture: pixels, textureSize: '96px 96px',
    motif: tierSteps, motifSize: 'auto 112%', motifPosition: 'right 3rem bottom -.6rem', motifOpacity: .36,
    glyph: chevrons,
  },
};

/* ================================================================================================ shared data */

/* docs/ranking_methodology.md, "Universal ranking v1": inclusive lower bounds, Grandmaster runs 99 through 100;
 * core.py rank() bisects [25, 50, 70, 85, 95, 99];
 * the same thresholds as ui.js (`[25,50,70,85,95,99,101]`). Crest colours and shapes from metrics.js `emblem()`. */
const TIERS = [
  { name: 'Bronze', low: 0, high: 25, color: '#ad7759', shape: 'M21 27L36 36 51 27V35L36 44 21 35Z' },
  { name: 'Silver', low: 25, high: 50, color: '#c5d3dd', shape: 'M36 17L49 31 36 45 23 31ZM36 25L30 31 36 37 42 31Z' },
  { name: 'Gold', low: 50, high: 70, color: '#ebbd62', shape: 'M19 24L29 30 36 18 43 30 53 24 48 40H24Z' },
  { name: 'Platinum', low: 70, high: 85, color: '#76d1ba', shape: 'M36 15L41 27 54 31 41 35 36 47 31 35 18 31 31 27Z' },
  { name: 'Diamond', low: 85, high: 95, color: '#78baff', shape: 'M18 27L26 19H46L54 27 36 45ZM21 28H51L36 34Z' },
  { name: 'Master', low: 95, high: 99, color: '#be97fa', shape: 'M36 13L43 26 55 22 48 37 36 45 24 37 17 22 29 26Z' },
  { name: 'Grandmaster', low: 99, high: 100, color: '#ff7e74', shape: 'M16 19L28 26 36 12 44 26 56 19 49 40H23ZM36 26L31 33 36 39 41 33Z' },
];
const RAMP = ['#76543a', '#8e6545', '#a77651', '#c0885d', '#d89c6d', '#e9b289', '#f9caa8'];

/* The app's rank crest (metrics.js `emblem()`), redrawn as DOM SVG: outer shield, inner shield, tier shape, and one
 * facet pip per tier step. */
function crest(index: number) {
  const ns = 'http://www.w3.org/2000/svg', t = TIERS[index];
  const node = document.createElementNS(ns, 'svg');
  node.setAttribute('viewBox', '0 0 72 76'); node.setAttribute('aria-hidden', 'true'); node.classList.add('th-crest');
  node.style.color = t.color;
  const path = (d: string, attrs: Record<string, string>) => {
    const p = document.createElementNS(ns, 'path'); p.setAttribute('d', d);
    for (const [k, v] of Object.entries(attrs)) p.setAttribute(k, v);
    node.append(p);
  };
  path('M36 3L65 15 61 47 36 71 11 47 7 15Z', { fill: 'currentColor', 'fill-opacity': '.14', stroke: 'currentColor', 'stroke-width': '2.5' });
  path('M12 18L36 8 60 18 56 45 36 64 16 45Z', { fill: '#0b1a24', stroke: 'currentColor', 'stroke-opacity': '.5' });
  path(t.shape, { fill: 'currentColor', 'fill-rule': 'evenodd' });
  for (let i = 0; i <= index; i++) { const x = 36 + (i - index / 2) * 6; path(`M${x} 48l2 3-2 3-2-3z`, { fill: 'currentColor' }); }
  return node;
}

/* ================================================================================================ Overview */

/* README.md (local app, extension, watcher, dashboard at 127.0.0.1:8765, JSON export), docs/architecture.md and
 * core.py (schema version 1: games, results, sync, benchmarks, ratings; imports update matching records),
 * docs/ranking_methodology.md (identical puzzle dates; one ladder of seven tiers; Gold from 50). */
function goldPipeline() {
  const stages = [
    { n: 1, name: 'Collect', a: 'Chrome extension reads loaded game pages and account caches', b: 'Watcher imports MapTap CSV exports every 30 s', file: 'extension/, app.py' },
    { n: 2, name: 'Store', a: 'SQLite schema v1: games, results, sync, benchmarks, ratings', b: 'Repeat imports update matching records', file: 'core.py' },
    { n: 3, name: 'Compare', a: 'Matched by date, against real benchmark data only', b: 'Score distribution · displayed percentile · Elo buckets', file: 'ranking.py' },
    { n: 4, name: 'Rank', a: 'One universal ladder of seven tiers', b: 'Gold starts at the 50th percentile', file: 'core.py rank()' },
    { n: 5, name: 'Show', a: 'Local dashboard at 127.0.0.1:8765', b: 'Distance from Gold, rank history, JSON export', file: 'ui.js' },
  ];
  const track = el('ol', 'th-quest');
  for (const s of stages) {
    const step = el('li', 'th-quest-step');
    const badge = el('span', 'th-quest-badge', String(s.n));
    badge.setAttribute('aria-hidden', 'true');
    const text = el('div', 'th-quest-text');
    text.append(el('strong', '', s.name), el('span', '', s.a), el('span', 'th-quest-b', s.b), el('code', '', s.file));
    step.append(badge, text);
    track.append(tip(step, `${s.n}. ${s.name}: ${s.a}. ${s.b}.`));
  }
  const split = el('div', 'th-quest-split');
  split.append(el('span', 'th-quest-chip is-fact', 'Observed: results and benchmark snapshots'), el('span', 'th-quest-chip is-est', 'Estimated: ratings, kept in their own table'));
  const body = el('div'); body.append(track, split);
  return figure('quest', {
    title: 'From game page to rank',
    sub: 'Five stages, all on the owner’s own computer. Nothing is sent to a game, and no credentials are read.',
    summary: 'Pipeline in five stages: 1 Collect, the Chrome extension and a CSV watcher; 2 Store, SQLite with games, results, sync, benchmarks and ratings tables; 3 Compare, matched by date against real benchmark data only; 4 Rank, one ladder of seven tiers with Gold from the 50th percentile; 5 Show, a local dashboard with distance from Gold, rank history and JSON export. Observed results and benchmark snapshots are stored apart from estimated ratings.',
    source: 'Golden-Gamer README.md, docs/architecture.md, core.py (schema v1) and docs/ranking_methodology.md.',
    table: { head: ['Stage', 'What happens', 'Detail', 'Where'], rows: stages.map(s => [`${s.n} ${s.name}`, s.a, s.b, s.file]) },
  }, body);
}

/* ================================================================================================ Method */

/* docs/ranking_methodology.md ("Daily competitions", "PokéChess") and ranking.py: MIN_DAYS = 10, WINDOW = 20,
 * daily_percentile() needs 101 bins and at least 100 scores; the Elo window is the benchmark date and the 29 days
 * before (`< 30`) with at least 10 ranked games; bucket counts may disagree by one, widening both ends. */
function goldCompare() {
  const games = [
    { name: 'MapTap', kind: 'Daily puzzle', rows: [
      ['Compared with', 'The nightly score distribution from MapTap’s official daily comparison code'],
      ['Matched by', 'The same puzzle date'],
      ['Sample gate', '101 score bins and at least 100 scores that day'],
      ['Estimate', 'Mean of the last 20 matched daily percentiles, from 10'],
    ] },
    { name: 'Krillion', kind: 'Daily puzzle', rows: [
      ['Compared with', 'The game’s own displayed better-than percentage'],
      ['Matched by', 'The Eastern date and saved score of the signed-in dive'],
      ['Sample gate', 'No rank before 10 paired days'],
      ['Estimate', 'Mean of the last 20 matched daily percentiles, from 10'],
    ] },
    { name: 'PokéChess', kind: 'Ranked Elo', rows: [
      ['Compared with', 'The server’s Elo buckets: every account with an Elo'],
      ['Matched by', 'Latest ranked Elo on the benchmark date or the 29 days before'],
      ['Sample gate', 'At least 10 ranked games in that window'],
      ['Estimate', 'Bounded by accounts below and through the bucket; a tier only if both ends agree'],
    ] },
  ];
  const grid = el('div', 'th-games');
  for (const g of games) {
    const card = el('div', 'th-game');
    const head = el('div', 'th-game-head');
    head.append(el('strong', '', g.name), el('span', '', g.kind));
    const list = el('dl', 'th-game-rows');
    for (const [k, v] of g.rows) { const row = el('div'); row.append(el('dt', '', k), el('dd', '', v)); list.append(tip(row, `${g.name} · ${k}: ${v}`)); }
    card.append(head, list);
    grid.append(card);
  }
  const rule = el('p', 'th-games-rule', 'Each puzzle gets equal weight. A result without a qualifying comparison leaves the tier pending.');
  const body = el('div'); body.append(grid, rule);
  return figure('games', {
    title: 'One comparison rule, three games',
    sub: 'Each game is compared only with the population data it publishes itself.',
    summary: 'Per-game comparison. MapTap: the nightly score distribution from its official comparison code, same puzzle date, 101 bins and at least 100 scores, mean of the last 20 matched daily percentiles from 10. Krillion: the game’s displayed better-than percentage, matched by Eastern date and saved score, no rank before 10 paired days, mean of the last 20. PokéChess: server Elo buckets of every account with an Elo, latest ranked Elo on the benchmark date or the 29 days before, at least 10 ranked games, bounded by accounts below and through the bucket, a tier only if both ends agree.',
    note: 'These sample thresholds are design choices, not validated cutoffs, and the comparison data is not yet a verified representative cohort.',
    source: 'Golden-Gamer docs/ranking_methodology.md; ranking.py (MIN_DAYS = 10, WINDOW = 20, the 101-bin / 100-score and 30-day / 10-game checks).',
    table: { head: ['Game', 'Compared with', 'Matched by', 'Sample gate', 'Estimate'], rows: games.map(g => [g.name, ...g.rows.map(r => r[1])]) },
  }, body);
}

/* ================================================================================================ Results */

/* docs/ranking_methodology.md, "Universal ranking v1" (bounds, one achievement per game from its highest recorded
 * tier, current ranks and falls below Gold tracked separately); ui.js thresholds; metrics.js crest colours. */
function goldLadder() {
  const ladder = el('ol', 'th-ladder');
  for (let i = TIERS.length - 1; i >= 0; i--) {
    const t = TIERS[i];
    const rung = el('li', 'th-rung' + (t.name === 'Gold' ? ' is-target' : ''));
    const name = el('span', 'th-rung-name');
    name.append(crest(i), el('strong', '', t.name));
    if (t.name === 'Gold') name.append(el('em', 'th-rung-flag', 'Target'));
    const track = el('span', 'th-rung-track');
    track.setAttribute('aria-hidden', 'true');
    const fill = el('i');
    fill.style.left = `${t.low}%`; fill.style.width = `${t.high - t.low}%`; fill.style.background = RAMP[i];
    track.append(fill);
    const bound = el('span', 'th-rung-bound', t.name === 'Grandmaster' ? '99–100' : `${t.low}+`);
    rung.append(name, track, bound);
    ladder.append(tip(rung, `${t.name}: percentile ${t.low}${t.name === 'Grandmaster' ? ' through 100' : ` up to ${t.high}`}`));
  }
  const axis = el('div', 'th-ladder-axis'), ticks = el('span', 'th-ladder-ticks');
  axis.setAttribute('aria-hidden', 'true');
  for (const v of [0, 25, 50, 75, 100]) { const tick = el('span', '', String(v)); tick.style.left = `${v}%`; ticks.append(tick); }
  axis.append(el('span', '', 'Percentile'), ticks, el('span'));
  const body = el('div', 'th-ladder-wrap'); body.append(ladder, axis);
  return figure('ladder', {
    title: 'The universal rank ladder',
    sub: 'Every game maps its percentile onto the same seven tiers. Bars span each tier’s range on a 0–100 percentile scale.',
    summary: 'Seven tiers by percentile: Bronze 0 to 25, Silver 25 to 50, Gold 50 to 70, Platinum 70 to 85, Diamond 85 to 95, Master 95 to 99, Grandmaster 99 to 100. Lower bounds are inclusive. Gold is the target.',
    note: 'Lower bounds are inclusive and compared unrounded. Each game contributes at most one achievement, from its highest recorded tier; current ranks and falls below Gold are tracked separately. Native Elo and daily scores stay unchanged.',
    source: 'Golden-Gamer docs/ranking_methodology.md (“Universal ranking v1”); ui.js (tier thresholds); metrics.js (tier crests).',
    table: { head: ['Tier', 'Lower bound', 'Range (percentile points)'], rows: TIERS.map(t => [t.name, t.low, t.name === 'Grandmaster' ? '99–100' : `${t.low}–${t.high}`]) },
  }, body);
}

export const figures: Record<string, Partial<Record<FigureSlot, () => HTMLElement>>> = {
  goldgamer: { evidence: goldPipeline, method: goldCompare, results: goldLadder },
};
