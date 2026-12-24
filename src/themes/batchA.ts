/* Card themes, batch A (themes round 1, 2026-12-23): the six NBA and basketball analytics projects.
 *
 * Each card gets its own court or analytics metaphor and its own hue, so the six read as siblings without blurring:
 *   allstar     All-Star ballot under a star field          pale star gold on navy
 *   archetypes  hex-bin cells and a cluster constellation   violet
 *   moneyball   ledger paper and a salary-cap line          banknote sage, amber second voice
 *   nbawins     scoreboard dot matrix and a W–L tally       LED lime
 *   lineup      lineup-card grid and five numbered slots     dashboard azure (the repo's own brand blue as tint)
 *   shotmake    hardwood planks and a shot-chart arc         basketball orange, cool blue second voice
 * Accents were re-picked in the merge QA (2026-12-23) as one plan across all 21 cards: every pair of accents is at least
 * CIEDE2000 13.7 apart (theme-tools/palette21.py).
 *
 * Rules (same as project-themes.ts): accents are >= 4.5:1 as text on the glass (#0a2d40), every `onFill` >= 4.5:1 on
 * its `fill`; chart pairs pass the dataviz validator's CVD and normal-vision checks (dark mode, surface #0f3346), and
 * every mark is labelled directly or has a second cue (shape, position), never colour alone.
 *
 * Every number in the figures is copied from the project's own public repository; each figure names its file in a
 * comment and in its "Source" line. Figures are HTML + CSS only and pick up the theme through CSS custom properties.
 */
import type { ProjectTheme } from '../project-themes';
import type { FigureSlot } from '../project-figures';

const svg = (markup: string) => `url("data:image/svg+xml,${encodeURIComponent(markup.replace(/\s+/g, ' ').trim())}")`;

/* ---------------------------------------------------------------- textures (whole card, under ~4% ink) */
const starField = svg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 260 260" fill="#fff3c4">
  <g fill-opacity=".09"><circle cx="22" cy="30" r="1"/><circle cx="118" cy="14" r=".8"/><circle cx="204" cy="62" r="1.1"/><circle cx="64" cy="112" r=".7"/>
  <circle cx="168" cy="138" r=".9"/><circle cx="238" cy="190" r=".8"/><circle cx="30" cy="206" r="1"/><circle cx="132" cy="236" r=".7"/><circle cx="96" cy="176" r=".6"/></g>
  <path fill-opacity=".07" d="M150 78l1.6 4 4 1.6-4 1.6-1.6 4-1.6-4-4-1.6 4-1.6Z M48 152l1.2 3 3 1.2-3 1.2-1.2 3-1.2-3-3-1.2 3-1.2Z M222 236l1.2 3 3 1.2-3 1.2-1.2 3-1.2-3-3-1.2 3-1.2Z"/>
</svg>`);
const ledgerPaper = 'repeating-linear-gradient(180deg, #0000 0 27px, #cfe6cd0a 27px 28px), repeating-linear-gradient(90deg, #0000 0 27px, #cfe6cd05 27px 28px)';
const hexBins = svg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 84 48.5" fill="none" stroke="#cdb8ff" stroke-opacity=".055" stroke-width="1">
  <path d="M14 0l14 8.1v16.2L14 32.4 0 24.3V8.1Z M42 16.2l14 8.1v16.2l-14 8.1-14-8.1V24.3Z M70 0l14 8.1v16.2l-14 8.1-14-8.1V8.1Z"/>
</svg>`);
const dotMatrix = 'radial-gradient(circle at 50% 50%, #dbe77a0d 0 1.1px, #0000 1.6px)';
const lineupGrid = svg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 120" fill="none" stroke="#a8c8fb" stroke-opacity=".05">
  <rect x="8.5" y="8.5" width="183" height="103" rx="3"/><path d="M8.5 30.5H191.5M8.5 50.5H191.5M8.5 70.5H191.5M8.5 90.5H191.5M44.5 30.5V111.5"/>
</svg>`);
const hardwood = [
  'repeating-linear-gradient(90deg, #0000 0 46px, #f0c0880b 46px 47px)',
  'repeating-linear-gradient(180deg, #0000 0 210px, #f0c08808 210px 211px, #0000 211px 420px)',
  'repeating-linear-gradient(90deg, #f0c08803 0 23px, #0000 23px 47px)',
].join(', ');

/* ---------------------------------------------------------------- header motifs (right side, masked from the title) */
const ballot = svg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 150" fill="none">
  <g fill="#feefa6" fill-opacity=".6"><path d="M152 30l5.3 10.8 11.9 1.7-8.6 8.4 2 11.8L152 57.1l-10.6 5.6 2-11.8-8.6-8.4 11.9-1.7Z" transform="translate(0 4) scale(1)"/></g>
  <g fill="#fff3c4" fill-opacity=".35"><path d="M226 96l2.4 4.9 5.4.8-3.9 3.8.9 5.4-4.8-2.6-4.8 2.6.9-5.4-3.9-3.8 5.4-.8Z M108 34l1.8 3.6 4 .6-2.9 2.8.7 4-3.6-1.9-3.6 1.9.7-4-2.9-2.8 4-.6Z"/></g>
  <g stroke="#cdd8ff" stroke-opacity=".32" stroke-width="1.4">
    <rect x="96" y="58" width="112" height="84" rx="5"/><path d="M96 76H208"/>
    <rect x="106" y="86" width="9" height="9" rx="1.5"/><rect x="106" y="104" width="9" height="9" rx="1.5"/><rect x="106" y="122" width="9" height="9" rx="1.5"/>
    <path d="M122 90.5H186M122 108.5H176M122 126.5H192" stroke-opacity=".2"/>
  </g>
  <path d="M107.5 108l3 3 5.5-6.5" stroke="#feefa6" stroke-opacity=".75" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
</svg>`);
const capLine = svg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 150" fill="none">
  <g fill="#9fd0a0" fill-opacity=".1"><rect x="96" y="96" width="16" height="54"/><rect x="118" y="74" width="16" height="76"/><rect x="140" y="88" width="16" height="62"/><rect x="162" y="52" width="16" height="98"/><rect x="184" y="66" width="16" height="84"/><rect x="206" y="40" width="16" height="110"/></g>
  <path d="M80 46H236" stroke="#f0b04a" stroke-opacity=".6" stroke-width="1.6" stroke-dasharray="6 5"/>
  <path d="M92 124L126 104L148 112L170 80L192 88L222 58" stroke="#cfe6cd" stroke-opacity=".5" stroke-width="1.6"/>
  <g fill="#cfe6cd" fill-opacity=".6"><circle cx="126" cy="104" r="2.4"/><circle cx="170" cy="80" r="2.4"/><circle cx="222" cy="58" r="2.4"/></g>
</svg>`);
const constellation = svg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 150" fill="none">
  <g stroke="#cdb8ff" stroke-opacity=".28" stroke-width="1">
    <path d="M116 40L146 28L176 46L160 76L124 70Z M176 46L214 34M160 76L196 98L228 86M124 70L132 112L170 124L196 98M214 34L228 86"/>
  </g>
  <g fill="#aa7fef" fill-opacity=".55"><circle cx="116" cy="40" r="4"/><circle cx="146" cy="28" r="3"/><circle cx="176" cy="46" r="5"/><circle cx="160" cy="76" r="3.5"/><circle cx="124" cy="70" r="3"/></g>
  <g fill="#e9c27a" fill-opacity=".5"><circle cx="214" cy="34" r="3"/><circle cx="196" cy="98" r="5.5"/><circle cx="228" cy="86" r="2.6"/><circle cx="132" cy="112" r="3.2"/><circle cx="170" cy="124" r="4"/></g>
  <g fill="#cdb8ff" fill-opacity=".2"><circle cx="196" cy="98" r="12"/><circle cx="176" cy="46" r="11"/></g>
</svg>`);
/* 5×7 dot-matrix "82": the games in a regular season. */
const scoreboard = (() => {
  const glyphs: Record<string, string[]> = {
    '8': ['01110', '10001', '10001', '01110', '10001', '10001', '01110'],
    '2': ['01110', '10001', '00001', '00110', '01000', '10000', '11111'],
  };
  let dots = '';
  ['8', '2'].forEach((ch, k) => glyphs[ch].forEach((row, y) => [...row].forEach((bit, x) => {
    dots += `<circle cx="${112 + k * 56 + x * 9}" cy="${44 + y * 9}" r="3" fill-opacity="${bit === '1' ? '.62' : '.08'}"/>`;
  })));
  return svg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 150"><g fill="#c4d428">${dots}</g>
    <rect x="98.5" y="30.5" width="128" height="88" rx="6" fill="none" stroke="#c4d428" stroke-opacity=".22"/>
    <g stroke="#e8eef0" stroke-opacity=".35" stroke-width="2" stroke-linecap="round"><path d="M112 134V146M120 134V146M128 134V146M136 134V146M108 144L140 136"/></g>
  </svg>`);
})();
const lineupCard = svg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 150" fill="none">
  <rect x="104.5" y="14.5" width="112" height="124" rx="6" stroke="#a8c8fb" stroke-opacity=".3"/>
  <path d="M104.5 34.5H216.5" stroke="#a8c8fb" stroke-opacity=".3"/>
  <g stroke="#a8c8fb" stroke-opacity=".16"><path d="M140 56H204M140 76H198M140 96H206M140 116H194"/></g>
  <g fill="#4e95f5" fill-opacity=".55"><circle cx="124" cy="56" r="7"/><circle cx="124" cy="76" r="7"/><circle cx="124" cy="96" r="7"/><circle cx="124" cy="116" r="7"/></g>
  <circle cx="124" cy="136" r="7" fill="#ffb56b" fill-opacity=".5"/>
  <g fill="#0a2d40" fill-opacity=".85" font-family="Inter, Arial, sans-serif" font-size="8.5" font-weight="700" text-anchor="middle">
    <text x="124" y="59">1</text><text x="124" y="79">2</text><text x="124" y="99">3</text><text x="124" y="119">4</text><text x="124" y="139">5</text></g>
</svg>`);
const shotChart = svg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 150" fill="none">
  <g stroke="#f3cfa0" stroke-opacity=".3" stroke-width="1.4">
    <path d="M96 150V138A72 72 0 0 1 240 138V150"/><path d="M146 150V112H190V150"/><path d="M152 112A16 16 0 0 1 184 112"/>
    <circle cx="168" cy="146" r="4"/>
  </g>
  <g fill="#e08f2e" fill-opacity=".62"><circle cx="128" cy="76" r="3.4"/><circle cx="222" cy="104" r="3.4"/><circle cx="168" cy="98" r="3.4"/><circle cx="104" cy="112" r="3.4"/></g>
  <g stroke="#7fb2e5" stroke-opacity=".55" stroke-width="1.8" stroke-linecap="round">
    <path d="M150 62l6 6M156 62l-6 6M200 82l6 6M206 82l-6 6M118 96l6 6M124 96l-6 6"/></g>
</svg>`);

/* ---------------------------------------------------------------- 16 px heading glyphs (used as masks) */
const glyphs = {
  star: svg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16"><path d="M8 1l2.1 4.4 4.8.6-3.5 3.3.9 4.8L8 11.8l-4.3 2.3.9-4.8L1.1 6l4.8-.6Z" fill="#000"/></svg>`),
  note: svg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16"><path d="M1 4h14v8H1Zm7 1.6a2.4 2.4 0 1 0 0 4.8 2.4 2.4 0 0 0 0-4.8ZM2.6 5.6v4.8M13.4 5.6v4.8" fill="#000" fill-rule="evenodd" stroke="#000" stroke-width=".01"/></svg>`),
  hexes: svg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" fill="#000"><path d="M4.5 1.5l3 1.7v3.4l-3 1.7-3-1.7V3.2Z M11.5 1.5l3 1.7v3.4l-3 1.7-3-1.7V3.2Z M8 7.6l3 1.7v3.4l-3 1.7-3-1.7V9.3Z"/></svg>`),
  tally: svg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" fill="none" stroke="#000" stroke-width="1.7" stroke-linecap="round"><path d="M3 2.5v11M6.3 2.5v11M9.6 2.5v11M12.9 2.5v11M1.5 11.5L14.5 4.5"/></svg>`),
  five: svg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" fill="#000"><circle cx="3.5" cy="3.5" r="2.2"/><circle cx="12.5" cy="3.5" r="2.2"/><circle cx="8" cy="8" r="2.2"/><circle cx="3.5" cy="12.5" r="2.2"/><circle cx="12.5" cy="12.5" r="2.2"/></svg>`),
  ball: svg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" fill="none" stroke="#000" stroke-width="1.5"><circle cx="8" cy="8" r="6.6"/><path d="M1.4 8h13.2M8 1.4v13.2M3.3 3.3c2.6 2.2 2.6 7.2 0 9.4M12.7 3.3c-2.6 2.2-2.6 7.2 0 9.4"/></svg>`),
};

export const themes: Record<string, ProjectTheme> = {
  allstar: {
    accent: '#feefa6', fill: '#feefa6', onFill: '#062130', secondary: '#a9b8ff', tint: '#3d5bd6',
    /* Selected (gold star) vs not selected (periwinkle ring): CVD ΔE 29 protan; shapes differ as well. */
    series: ['#fbe596', '#7f9cff', '#8fa4ad'],
    texture: starField, textureSize: '260px 260px',
    motif: ballot, motifSize: 'auto 100%', motifPosition: 'right .25rem bottom', motifOpacity: .6,
    glyph: glyphs.star,
  },
  archetypes: {
    accent: '#aa7fef', fill: '#aa7fef', onFill: '#062130', secondary: '#e9c27a', tint: '#7a4fd6',
    /* Diverging pair for centroids: above the league average (violet) / below it (sand). CVD ΔE 27. */
    series: ['#a77ff0', '#e8b05c', '#8fa4ad'],
    texture: hexBins, textureSize: '84px 48.5px',
    motif: constellation, motifSize: 'auto 100%', motifPosition: 'right .25rem bottom', motifOpacity: .6,
    glyph: glyphs.hexes,
  },
  moneyball: {
    accent: '#bcdabb', fill: '#bcdabb', onFill: '#062130', secondary: '#f0b04a', tint: '#4f8a55',
    /* Model estimate (green circle) vs actual salary (amber square). CVD ΔE 9.3: also paired with shape and labels. */
    series: ['#3fb67a', '#f5b94a', '#8fa4ad'],
    texture: ledgerPaper,
    motif: capLine, motifSize: 'auto 100%', motifPosition: 'right .25rem bottom', motifOpacity: .6,
    glyph: glyphs.note,
  },
  nbawins: {
    accent: '#c4d428', fill: '#c4d428', onFill: '#062130', secondary: '#e8eef0', tint: '#7d9a22',
    /* Significant (LED lime) vs not significant (grey, a context colour, not a series). */
    series: ['#c4d428', '#c9a0ff', '#8fa4ad'],
    texture: dotMatrix, textureSize: '9px 9px',
    motif: scoreboard, motifSize: 'auto 100%', motifPosition: 'right .25rem bottom', motifOpacity: .6,
    glyph: glyphs.tally,
  },
  lineup: {
    accent: '#4e95f5', fill: '#4e95f5', onFill: '#062130', secondary: '#ffb56b', tint: '#2563eb',
    /* Net rating (azure) vs possessions (warm sand). CVD ΔE 21.5. */
    series: ['#4e95f5', '#ffb56b', '#8fa4ad'],
    texture: lineupGrid, textureSize: '200px 120px',
    motif: lineupCard, motifSize: 'auto 100%', motifPosition: 'right .25rem bottom', motifOpacity: .6,
    glyph: glyphs.five,
  },
  shotmake: {
    accent: '#e08f2e', fill: '#e08f2e', onFill: '#062130', secondary: '#7fb2e5', tint: '#b8661a',
    /* Shot-chart convention: actual makes warm, expectation cool. CVD ΔE 18.7. */
    series: ['#e08f2e', '#7fb2e5', '#8fa4ad'],
    texture: hardwood,
    motif: shotChart, motifSize: 'auto 86%', motifPosition: 'right .25rem bottom', motifOpacity: .6,
    glyph: glyphs.ball,
  },
};

/* ================================================================================== figure helpers
 * Copies of the small private helpers in project-figures.ts (that file is shared and not edited by batches). */
type Table = { head: string[]; rows: (string | number)[][] };

function el<K extends keyof HTMLElementTagNameMap>(tag: K, className?: string, text?: string) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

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
const signed = (value: number, digits: number) => (value < 0 ? '−' : value > 0 ? '+' : '') + Math.abs(value).toFixed(digits);
const pct = (v: number, lo: number, hi: number) => `${((v - lo) / (hi - lo)) * 100}%`;
function legend(items: [string, string][]) {
  const box = el('div', 'th-legend');
  for (const [cls, text] of items) { const key = el('span', 'th-key'); key.append(el('i', `th-key-swatch ${cls}`), document.createTextNode(text)); box.append(key); }
  return box;
}
function axis(ticks: number[], lo: number, hi: number, fmt: (v: number) => string, label = '', unit = '') {
  const row = el('div', 'tha-row tha-axis');
  const track = el('span', 'tha-track');
  for (const t of ticks) { const tick = el('span', 'th-tick', fmt(t)); tick.style.left = pct(t, lo, hi); track.append(tick); }
  row.append(el('span', 'tha-label', label), track, el('span', 'tha-value', unit));
  return row;
}

/* ================================================================================== All-Star */

/* README.md, "Exploring Potential Snubs" (saved results). */
const allstarMisses: { player: string; season: number; selected: boolean; p: number }[] = [
  { player: 'Russell Westbrook', season: 2021, selected: false, p: 98.8 },
  { player: 'Domantas Sabonis', season: 2024, selected: false, p: 94.0 },
  { player: 'Anthony Davis', season: 2023, selected: false, p: 90.8 },
  { player: 'James Harden', season: 2023, selected: false, p: 85.4 },
  { player: 'Trae Young', season: 2023, selected: false, p: 85.1 },
  { player: 'Jimmy Butler', season: 2023, selected: false, p: 48.8 },
  { player: 'Andrew Wiggins', season: 2022, selected: true, p: 2.4 },
  { player: 'Draymond Green', season: 2022, selected: true, p: 3.6 },
  { player: 'Al Horford', season: 2018, selected: true, p: 5.5 },
  { player: 'Mike Conley', season: 2021, selected: true, p: 5.8 },
];

function allstarBallot() {
  const plot = el('div', 'tha-plot tha-ballot');
  plot.append(axis([0, 25, 50, 75, 100], 0, 100, v => `${v}%`, '', 'Prob.'));
  for (const selected of [false, true]) {
    const group = el('div', 'tha-group');
    const mark = el('i', `tha-mark ${selected ? 'is-star' : 'is-ring'}`);
    mark.setAttribute('aria-hidden', 'true');
    const head = el('p', 'tha-group-head');
    head.append(mark, document.createTextNode(selected ? 'Named All-Star, model gave a low probability' : 'Not selected, model gave a high probability'));
    group.append(head);
    for (const m of allstarMisses.filter(x => x.selected === selected)) {
      const row = el('div', 'tha-row');
      const track = el('span', 'tha-track');
      const half = el('span', 'tha-rule is-half'); half.style.left = '50%';
      const stem = el('span', 'tha-stem'); stem.style.left = selected ? '0%' : pct(m.p, 0, 100); stem.style.width = selected ? pct(m.p, 0, 100) : pct(100 - m.p, 0, 100);
      const dot = el('span', `tha-mark ${selected ? 'is-star' : 'is-ring'}`); dot.style.left = pct(m.p, 0, 100);
      track.append(half, stem, dot);
      tip(row, `${m.player} ${m.season}: ${selected ? 'All-Star' : 'not selected'} · model probability ${m.p}%`);
      row.append(el('span', 'tha-label', `${m.player.split(' ').slice(-1)[0]} ${m.season}`), track, el('span', 'tha-value', `${m.p}%`));
      group.append(row);
    }
    plot.append(group);
  }
  return figure('ballot', {
    title: 'Where the model and the All-Star selections disagreed',
    sub: 'Model probability of selection for ten player-seasons from the saved results. The faint line marks 50%.',
    summary: 'Ten player-seasons. Not selected but given high probabilities: Westbrook 2021 98.8%, Sabonis 2024 94.0%, Anthony Davis 2023 90.8%, Harden 2023 85.4%, Trae Young 2023 85.1%, Jimmy Butler 2023 48.8%. Named All-Stars given low probabilities: Wiggins 2022 2.4%, Draymond Green 2022 3.6%, Horford 2018 5.5%, Conley 2021 5.8%.',
    note: 'A probability shows how closely a statistical profile matches past All-Stars, not who deserved selection.',
    source: 'nba-all-star-prediction README, “Exploring Potential Snubs”.',
    table: { head: ['Player-season', 'Actual result', 'Model probability'], rows: allstarMisses.map(m => [`${m.player} ${m.season}`, m.selected ? 'All-Star' : 'Not selected', `${m.p}%`]) },
  }, plot);
}

/* final/nba_all_star_analysis.ipynb, Cell 5 (CustomScore weights) and the contender table output
 * (Westbrook 2021: 22.2 PTS, 11.7 AST, 11.5 TRB, 1.4 STL, 0.4 BLK, 36.4 MP → 59.35). */
function allstarScore() {
  const parts = [
    { stat: 'PTS', w: 1.0, v: 22.2 }, { stat: 'AST', w: 1.5, v: 11.7 }, { stat: 'TRB', w: 1.2, v: 11.5 },
    { stat: 'STL', w: 1.2, v: 1.4 }, { stat: 'BLK', w: 1.2, v: 0.4 }, { stat: 'MP', w: 0.1, v: 36.4 },
  ];
  const total = 59.35;
  const body = el('div', 'tha-score');
  const weights = el('div', 'tha-weights');
  for (const p of parts) {
    const chip = el('span', 'tha-weight');
    chip.append(el('b', '', p.stat), el('span', '', `× ${p.w.toFixed(1)}`));
    weights.append(tip(chip, `${p.stat} is weighted ${p.w.toFixed(1)}`));
  }
  const bar = el('div', 'tha-stack');
  parts.forEach((p, index) => {
    const value = +(p.w * p.v).toFixed(2);
    const seg = el('span', `tha-seg tha-seg-${index + 1}`);
    seg.style.flexGrow = String(value);
    if (value >= 3) seg.textContent = p.stat;
    tip(seg, `${p.stat} ${p.v} × ${p.w.toFixed(1)} = ${value}`);
    bar.append(seg);
  });
  const total$ = el('p', 'tha-score-total');
  total$.append(el('span', '', 'Westbrook 2021 · score'), el('strong', '', total.toFixed(2)));
  body.append(weights, bar, total$);
  return figure('score', {
    title: 'One custom score, six weighted stats',
    sub: 'The final notebook folds six per-game stats into one score, then fits a logistic regression on that score. Worked example: Westbrook 2021, the highest score among non-All-Stars.',
    summary: 'Custom score equals points × 1.0 plus assists × 1.5 plus rebounds, steals and blocks × 1.2 each, plus minutes × 0.1. For Westbrook 2021: points 22.2, assists 17.55, rebounds 13.8, steals 1.68, blocks 0.48, minutes 3.64, total 59.35.',
    note: 'Assists carry the largest weight, so a triple-double profile scores very high.',
    source: 'nba-all-star-prediction final/nba_all_star_analysis.ipynb (Cell 5 and the contender table).',
    table: { head: ['Stat', 'Weight', 'Westbrook 2021', 'Points of score'], rows: [...parts.map(p => [p.stat, p.w.toFixed(1), p.v, (p.w * p.v).toFixed(2)]), ['Total', '', '', total.toFixed(2)]] },
  }, body);
}

/* final/nba_all_star_analysis.ipynb, Cell 6 output: accuracy 0.9606 on 762 test rows; class 1 (All-Star) precision
 * 0.79, recall 0.65, support 57; class 0 precision 0.97, recall 0.99, support 705. */
function allstarScorecard() {
  const body = el('div', 'tha-card');
  const split = el('div', 'tha-split');
  const no = el('span', 'tha-split-part is-no'); no.style.flexGrow = '705'; no.textContent = 'Not All-Stars · 705';
  const yes = el('span', 'tha-split-part is-yes'); yes.style.flexGrow = '57'; yes.textContent = '57';
  tip(no, 'Test rows that were not All-Stars: 705 of 762'); tip(yes, 'Test rows that were All-Stars: 57 of 762');
  split.append(no, yes);
  const meters = el('div', 'tha-meters');
  for (const [label, value, text] of [
    ['Accuracy, all 762 rows', 0.9606, '96.1%'],
    ['All-Stars the model found (recall)', 0.65, '0.65'],
    ['Predicted All-Stars who were (precision)', 0.79, '0.79'],
  ] as const) {
    const row = el('div', 'tha-meter');
    const track = el('span', 'tha-meter-track'); const fill = el('i'); fill.style.width = `${value * 100}%`; track.append(fill);
    row.append(el('span', 'tha-meter-label', label), el('strong', '', text), track);
    meters.append(tip(row, `${label}: ${text}`));
  }
  body.append(el('p', 'tha-mini-head', 'Test set: 762 player-seasons'), split, meters);
  return figure('scorecard', {
    title: 'Test-set scorecard for the final model',
    sub: 'Held-out 20% of player-seasons, 2015–2025.',
    summary: 'Of 762 test player-seasons, 705 were not All-Stars and 57 were. Accuracy 96.1%; the model found 65% of the All-Stars (recall 0.65) and 79% of its predicted All-Stars were real (precision 0.79).',
    note: 'Most rows are not All-Stars, so accuracy alone flatters the model; the recall of 0.65 is the harder number.',
    source: 'nba-all-star-prediction final/nba_all_star_analysis.ipynb (Cell 6 classification report).',
    table: { head: ['Group', 'Precision', 'Recall', 'Rows'], rows: [['Not All-Star', '0.97', '0.99', 705], ['All-Star', '0.79', '0.65', 57], ['All rows (accuracy 0.961)', '', '', 762]] },
  }, body);
}

/* ================================================================================== Archetypes */

/* final/cluster_centroids_standardized.csv (standardised K-Means centres; names from its Archetype column) and
 * final/nba_2023_24_player_archetypes.csv (399 players; cluster sizes and primary listed position counted from Pos). */
const archetypes: { name: string; n: number; pos: [number, number, number, number, number]; z: number[] }[] = [
  { name: 'Two-Way Rotation Wings', n: 86, pos: [20, 18, 31, 16, 1], z: [-0.142, -0.098, -0.270, 0.458, -0.206, -0.180, -0.269, 0.280, 0.004, 0.263] },
  { name: 'Low-Usage Perimeter Players', n: 76, pos: [16, 27, 15, 14, 4], z: [-0.750, -0.562, -0.847, -0.734, -0.689, -0.710, -0.752, 0.094, 0.760, -0.960] },
  { name: 'Bench Guards / Wings', n: 67, pos: [9, 14, 18, 17, 9], z: [-0.824, -0.720, -0.599, -0.747, -0.282, -0.819, -0.217, 0.156, -0.859, -1.002] },
  { name: 'Playmaking Scorers', n: 62, pos: [27, 20, 10, 5, 0], z: [1.154, 1.322, -0.006, 0.688, -0.195, 1.093, -0.222, 0.370, 0.731, 1.143] },
  { name: 'Rebounding Forwards / Bigs', n: 41, pos: [0, 3, 10, 15, 13], z: [0.292, -0.022, 1.129, 0.192, 0.475, 0.246, 0.429, 0.054, -0.177, 0.549] },
  { name: 'All-Around Stars', n: 23, pos: [5, 4, 1, 8, 5], z: [2.178, 1.901, 1.533, 1.568, 0.517, 2.294, 0.478, 0.259, 0.256, 1.483] },
  { name: 'Low-Usage Interior Finishers', n: 21, pos: [0, 0, 0, 2, 19], z: [-0.890, -0.811, 0.155, -0.931, 0.333, -0.608, 1.876, -2.470, -1.507, -1.097] },
  { name: 'Interior Centers', n: 13, pos: [0, 0, 0, 0, 13], z: [0.114, -0.513, 2.267, -0.130, 2.280, 0.075, 2.399, -2.582, -1.266, 0.567] },
  { name: 'High-Impact Rim Protectors', n: 8, pos: [0, 0, 0, 1, 7], z: [1.206, -0.008, 1.717, 0.362, 3.891, 0.901, 0.565, 0.106, 0.276, 0.950] },
  { name: 'Shooting-Efficiency Outliers', n: 2, pos: [0, 0, 0, 0, 2], z: [-0.845, -0.827, 0.029, -0.917, 0.948, -0.877, 2.480, 5.873, 0.703, -0.951] },
];
const positions = ['PG', 'SG', 'SF', 'PF', 'C'];

function archetypePositions() {
  const grid = el('div', 'tha-pos');
  grid.append(el('span', 'tha-pos-corner', 'Archetype'));
  for (const p of positions) grid.append(el('span', 'tha-pos-col', p));
  grid.append(el('span', 'tha-pos-col is-n', 'Players'));
  for (const a of archetypes) {
    grid.append(el('span', 'tha-pos-row', a.name));
    a.pos.forEach((count, index) => {
      const share = count / a.n;
      const cell = el('span', 'tha-pos-cell' + (count ? '' : ' is-zero'));
      const hex = el('i'); hex.style.setProperty('--share', String(Math.max(share, 0)));
      cell.append(hex, el('b', '', count ? String(count) : '·'));
      tip(cell, `${a.name}: ${count} of ${a.n} players listed ${positions[index]} (${Math.round(share * 100)}%)`);
      grid.append(cell);
    });
    const n = el('span', 'tha-pos-n'); const bar = el('i'); bar.style.width = `${(a.n / 86) * 100}%`;
    n.append(bar, el('b', '', String(a.n)));
    grid.append(n);
  }
  return figure('positions', {
    title: 'Ten statistical archetypes, by listed position',
    sub: 'How many players in each K-Means cluster carry each primary listed position. Bigger, brighter cells hold a larger share of the cluster.',
    summary: 'Most archetypes mix positions. Two-Way Rotation Wings (86 players) include 20 PG, 18 SG, 31 SF, 16 PF and 1 C; Bench Guards / Wings (67) span all five. Interior Centers (13) and Shooting-Efficiency Outliers (2) are all centers; Low-Usage Interior Finishers are 19 C and 2 PF.',
    note: '399 players with at least 20 games and 10 minutes per game, 2023–24. Cluster names are the author’s interpretation; a player listed as “PG-SG” counts as PG.',
    source: 'nba-player-archetypes final/nba_2023_24_player_archetypes.csv.',
    table: { head: ['Archetype', ...positions, 'Players'], rows: archetypes.map(a => [a.name, ...a.pos, a.n]) },
  }, grid);
}

function archetypeCentroids() {
  const features = ['PTS', 'AST', 'TRB', 'STL', 'BLK', 'TOV', 'FG%', '3P%', 'FT%', 'MP'];
  const grid = el('div', 'tha-heat');
  grid.append(el('span', 'tha-heat-corner'));
  for (const f of features) grid.append(el('span', 'tha-heat-col', f));
  for (const a of archetypes) {
    grid.append(el('span', 'tha-heat-row', a.name));
    a.z.forEach((v, index) => {
      const cell = el('span', `tha-heat-cell ${v >= 0 ? 'is-above' : 'is-below'}`, Math.abs(v) < 0.05 ? '0.0' : signed(v, 1).replace('+', ''));
      cell.style.setProperty('--heat', `${Math.round(6 + Math.min(1, Math.abs(v) / 2.5) * 72)}%`);
      if (Math.abs(v) >= 2.5) cell.classList.add('is-capped');
      tip(cell, `${a.name} · ${features[index]}: ${signed(v, 2)} SD from the average player`);
      grid.append(cell);
    });
  }
  const body = el('div');
  body.append(grid, legend([['tha-key--above', 'Above the average player'], ['tha-key--below', 'Below the average player']]));
  return figure('centroids', {
    title: 'What defines each archetype: standardised cluster centres',
    sub: 'Each cell is the cluster centre in standard deviations from the average player. Colour saturates at ±2.5 SD.',
    summary: 'Cluster centres for ten archetypes across ten stats. All-Around Stars sit 1.5 to 2.3 SD above average in points, assists, rebounds, steals and turnovers. High-Impact Rim Protectors are 3.9 SD above in blocks. Interior Centers are 2.4 SD above in FG% and 2.6 below in 3P%. The two Shooting-Efficiency Outliers are 5.9 SD above in 3P%.',
    note: 'The 5.9 SD three-point value comes from two centers listed at 100% from three on almost no attempts (0.0 per game after rounding), so that cluster reflects a tiny sample, not a shooting role.',
    source: 'nba-player-archetypes final/cluster_centroids_standardized.csv.',
    table: { head: ['Archetype', ...features], rows: archetypes.map(a => [a.name, ...a.z.map(v => v.toFixed(2))]) },
  }, body);
}

/* ================================================================================== Moneyball */

/* final/original_notebook_saved_results_2023_24.csv ($ millions). Gordon Hayward appears five times in the saved
 * "overpaid" rows because of the traded-player duplicate described in original_model_summary_2023_24.csv; he is shown
 * once (his first row). Rudy Gobert, the next distinct player, is in the table only. */
const salaryRows = {
  below: [
    ['Tyrese Maxey', 4.47, 29.15], ['Desmond Bane', 3.96, 24.43], ['Tyrese Haliburton', 5.98, 25.37],
    ['Cam Thomas', 2.31, 20.01], ['Alperen Sengun', 3.64, 21.01], ['Eric Gordon', 3.29, 19.25],
  ] as [string, number, number][],
  above: [
    ['Ben Simmons', 39.02, 6.44], ['Bradley Beal', 48.13, 23.38], ['Gordon Hayward', 34.31, 10.84],
    ['Zach LaVine', 41.25, 20.88], ['Klay Thompson', 44.5, 25.07],
  ] as [string, number, number][],
};

function moneyballLedger() {
  const plot = el('div', 'tha-plot tha-ledger');
  plot.append(axis([0, 10, 20, 30, 40, 50], 0, 50, v => `$${v}M`, '', 'Gap'));
  for (const [key, heading] of [['below', 'Paid below the model’s estimate'], ['above', 'Paid above the model’s estimate']] as const) {
    const group = el('div', 'tha-group');
    group.append(el('p', 'tha-group-head', heading));
    for (const [name, actual, predicted] of salaryRows[key]) {
      const gap = predicted - actual;
      const row = el('div', `tha-row is-${key}`);
      const track = el('span', 'tha-track');
      const link = el('span', 'tha-link'); link.style.left = pct(Math.min(actual, predicted), 0, 50); link.style.width = pct(Math.abs(gap), 0, 50);
      const est = el('span', 'tha-mark is-est'); est.style.left = pct(predicted, 0, 50);
      const act = el('span', 'tha-mark is-act'); act.style.left = pct(actual, 0, 50);
      track.append(link, est, act);
      tip(row, `${name}: actual $${actual.toFixed(2)}M · model estimate $${predicted.toFixed(2)}M · gap ${signed(gap, 2)}M`);
      row.append(el('span', 'tha-label', name), track, el('span', 'tha-value', `${signed(gap, 1)}M`));
      group.append(row);
    }
    plot.append(group);
  }
  const body = el('div');
  body.append(plot, legend([['tha-key--act', 'Actual 2023–24 salary'], ['tha-key--est', 'V1 model estimate from production']]));
  return figure('ledger', {
    title: 'The largest salary gaps in the V1 model',
    sub: 'Actual salary against the salary similar production predicts, 2023–24, in millions of dollars. Gap = estimate minus actual.',
    summary: 'Paid below the estimate: Maxey $4.47M vs $29.15M, Bane $3.96M vs $24.43M, Haliburton $5.98M vs $25.37M, Cam Thomas $2.31M vs $20.01M, Sengun $3.64M vs $21.01M, Eric Gordon $3.29M vs $19.25M. Paid above: Simmons $39.02M vs $6.44M, Beal $48.13M vs $23.38M, Hayward $34.31M vs $10.84M, LaVine $41.25M vs $20.88M, Klay Thompson $44.5M vs $25.07M.',
    note: 'Model outputs, not evidence that contracts were mispriced: rookie-scale deals, max-contract rules and injuries sit outside the model. Hayward appears five times in the saved rows because of a traded-player duplicate the final script fixes; he is shown once.',
    source: 'nba-moneyball final/original_notebook_saved_results_2023_24.csv (V1 notebook saved output).',
    table: { head: ['Player', 'Actual ($M)', 'Estimate ($M)', 'Gap ($M)'], rows: [
      ...salaryRows.below.map(([n, a, p]) => [n, a.toFixed(2), p.toFixed(2), signed(p - a, 2)]),
      ...salaryRows.above.map(([n, a, p]) => [n, a.toFixed(2), p.toFixed(2), signed(p - a, 2)]),
      ['Rudy Gobert', '42.22', '23.32', '−18.90'],
    ] },
  }, body);
}

/* final/original_model_summary_2023_24.csv: LinearRegression, 1,151 rows reported, 12 features, test split 0.2,
 * random_state 42, RMSE $6,633,734.01, R² 0.5878. */
function moneyballFit() {
  const body = el('div', 'tha-receipt');
  const lines: [string, string][] = [
    ['Model', 'Multiple linear regression'], ['Rows in the notebook', '1,151'], ['Features', '12'],
    ['Held-out test share', '20% (random_state 42)'], ['Typical miss (RMSE)', '$6,633,734'],
  ];
  for (const [k, v] of lines) { const row = el('div', 'tha-receipt-row'); row.append(el('span', '', k), el('b', '', v)); body.append(row); }
  const r2 = el('div', 'tha-r2');
  const explained = el('span', 'is-in', 'Explained 58.8%'); explained.style.flexGrow = '58.78';
  const rest = el('span', 'is-out', '41.2%'); rest.style.flexGrow = '41.22';
  tip(explained, 'R² 0.5878: share of salary variation the model explains'); tip(rest, 'Not explained by production: 41.2%');
  r2.append(explained, rest);
  const total = el('div', 'tha-receipt-row is-total'); total.append(el('span', '', 'R²'), el('b', '', '0.588'));
  body.append(total, r2);
  return figure('receipt', {
    title: 'How well production explains salary (V1)',
    sub: 'Held-out test results saved in the V1 notebook.',
    summary: 'Multiple linear regression on 1,151 rows with 12 features and a 20% test split: RMSE about $6.63 million, R² 0.588, so production explains about 59% of salary variation.',
    note: 'The original merge duplicated traded-player rows; the final script keeps one row per player, and the README does not restate its metrics.',
    source: 'nba-moneyball final/original_model_summary_2023_24.csv.',
    table: { head: ['Measure', 'Value'], rows: [...lines, ['R²', '0.5878']] },
  }, body);
}

/* ================================================================================== Team winning factors */

/* Visualizations/v3/correlation.png (ProjectCode/stat_modeling.R, cor.test on Data/allNBA.csv, 270 team-seasons);
 * values reproduced from allNBA.csv. */
const winFactors = [
  { name: 'Player age', r: 0.498, t: 9.406, p: '< 0.001', sig: true },
  { name: 'Three-point attempt rate', r: 0.156, t: 2.592, p: '0.010', sig: true },
  { name: 'Pace factor', r: -0.063, t: -1.038, p: '0.30', sig: false },
];

function winsCorrelation() {
  const board = el('div', 'tha-board');
  for (const f of winFactors) {
    const panel = el('div', `tha-panel ${f.sig ? 'is-sig' : 'is-ns'}`);
    const digits = el('span', 'tha-led', signed(f.r, 3).replace('+', ''));
    const track = el('span', 'tha-rbar');
    const zero = el('i', 'tha-rbar-zero');
    const fill = el('i', 'tha-rbar-fill');
    fill.style.left = f.r >= 0 ? '50%' : pct(f.r, -1, 1); fill.style.width = `${(Math.abs(f.r) / 2) * 100}%`;
    track.append(zero, fill);
    panel.append(el('span', 'tha-panel-name', f.name), digits, track, el('span', 'tha-panel-meta', `t = ${signed(f.t, 2).replace('+', '')} · p ${f.p.startsWith('<') ? f.p : '= ' + f.p}`), el('span', 'tha-panel-verdict', f.sig ? 'Significant at 5%' : 'Not significant'));
    board.append(tip(panel, `${f.name}: r = ${f.r} with wins, t = ${f.t}, p ${f.p}`));
  }
  const scale = el('div', 'tha-board-scale');
  scale.append(el('span', '', '−1'), el('span', '', '0'), el('span', '', '+1'));
  const body = el('div'); body.append(board, scale);
  return figure('board', {
    title: 'Correlation with regular-season wins',
    sub: 'Pearson correlation of each factor with a team’s win total, 270 team-seasons. Bars run from −1 to +1.',
    summary: 'Player age r = 0.498 (t 9.41, p < 0.001); three-point attempt rate r = 0.156 (t 2.59, p = 0.010); pace factor r = −0.063 (t −1.04, p = 0.30, not significant).',
    note: 'Correlations describe associations in these seasons, not causes.',
    source: 'nba-team-winning-factors Visualizations/v3/correlation.png (ProjectCode/stat_modeling.R on Data/allNBA.csv).',
    table: { head: ['Factor', 'r', 't', 'p'], rows: winFactors.map(f => [f.name, f.r.toFixed(3), f.t.toFixed(3), f.p]) },
  }, body);
}

/* Data/allNBA.csv `Year` column (season end year) and README.md: 2014–15 to 2024–25 without 2019–20 and 2020–21. */
function winsSeasons() {
  const seasons = [2015, 2016, 2017, 2018, 2019, 2020, 2021, 2022, 2023, 2024, 2025];
  const strip = el('div', 'tha-seasons');
  for (const y of seasons) {
    const out = y === 2020 || y === 2021;
    const cell = el('span', 'tha-season' + (out ? ' is-out' : ''));
    const dots = el('i', 'tha-season-dots');
    cell.append(dots, el('b', '', `${String(y - 1).slice(2)}–${String(y).slice(2)}`), el('small', '', out ? 'Excluded' : '30 teams'));
    tip(cell, `${y - 1}–${String(y).slice(2)}: ${out ? 'excluded (COVID-19 affected games played)' : '30 team-seasons'}`);
    strip.append(cell);
  }
  return figure('seasons', {
    title: 'Nine seasons, 270 team-seasons',
    sub: 'Each kept season contributes all 30 teams. Two COVID-affected seasons are left out.',
    summary: 'Seasons 2014–15 to 2024–25 are included except 2019–20 and 2020–21, giving nine seasons of 30 teams: 270 team-seasons.',
    source: 'nba-team-winning-factors README and Data/allNBA.csv.',
    table: { head: ['Season', 'Team-seasons'], rows: seasons.map(y => [`${y - 1}–${String(y).slice(2)}`, y === 2020 || y === 2021 ? 'Excluded' : 30]) },
  }, strip);
}

/* Visualizations/v3/regression.png (ProjectCode/stat_modeling.R, lm(Wins ~ Age + 3PAr + Pace), n = 270, R² 0.269).
 * 95% intervals computed here as estimate ± 1.969 × std. error (t, 266 df). */
function winsRegression() {
  const models = [
    { term: 'Average player age', unit: 'wins per year of age', b: 3.351, se: 0.377, p: '< 0.001' },
    { term: 'Three-point attempt rate', unit: 'wins per 1.0 of rate (+0.1 ≈ +2.8 wins)', b: 28.312, se: 11.332, p: '0.013' },
    { term: 'Pace factor', unit: 'wins per possession per 48 min', b: -0.118, se: 0.295, p: '0.689' },
  ];
  const fmt = (v: number) => (Math.abs(v) < 1 ? v.toFixed(2) : v.toFixed(1)).replace('-', '−');
  const plot = el('div', 'th-assoc tha-coef');
  for (const m of models) {
    const lo = m.b - 1.969 * m.se, hi = m.b + 1.969 * m.se;
    const span = Math.max(Math.abs(lo), Math.abs(hi)) * 1.15;
    const x = (v: number) => pct(v, -span, span);
    const row = el('div', 'th-assoc-row' + (lo > 0 || hi < 0 ? ' is-sig' : ' is-ns'));
    const label = el('span', 'th-assoc-label'); label.append(el('b', '', m.term), el('small', '', `${m.unit} · p ${m.p}`));
    const track = el('span', 'th-forest-track');
    const zero = el('span', 'th-zero'); zero.style.left = x(0);
    const ci = el('span', 'th-ci'); ci.style.left = x(lo); ci.style.width = `${((hi - lo) / (2 * span)) * 100}%`;
    const dot = el('span', 'th-dot'); dot.style.left = x(m.b);
    const zeroLabel = el('span', 'th-tick is-zero', '0'); zeroLabel.style.left = x(0);
    track.append(zero, ci, dot, zeroLabel);
    tip(row, `${m.term}: ${fmt(m.b)} [${fmt(lo)}, ${fmt(hi)}] · p ${m.p}`);
    row.append(label, track, el('span', 'th-assoc-value', `${fmt(m.b)} [${fmt(lo)}, ${fmt(hi)}]`));
    plot.append(row);
  }
  return figure('coef', {
    title: 'Wins model: age and three-point rate matter, pace does not',
    sub: 'Linear regression of wins on all three factors together (n = 270, R² 0.269), with 95% intervals. Each row has its own scale.',
    summary: 'Coefficients: average age +3.35 wins per year (p < 0.001); three-point attempt rate +28.3 wins per 1.0 of rate, about +2.8 per 0.1 (p = 0.013); pace −0.12 wins per possession (p = 0.689), interval crosses zero.',
    note: 'The three factors together explain about 27% of the variation in wins. Associations, not causes.',
    source: 'nba-team-winning-factors Visualizations/v3/regression.png (ProjectCode/stat_modeling.R); intervals computed from its standard errors.',
    table: { head: ['Term', 'Estimate', 'Std. error', 'p'], rows: [...models.map(m => [m.term, m.b.toFixed(3), m.se.toFixed(3), m.p]), ['Intercept', '−45.880', '31.260', '0.143']] },
  }, plot);
}

/* ================================================================================== Lineup Impact Explorer */

/* README.md, "What the 2025-26 data shows": best five-player lineups with at least 500 possessions. */
const lineups = [
  { team: 'Thunder', players: ['Holmgren', 'Gilgeous-Alexander', 'Williams', 'Wallace', 'Dort'], poss: 567, net: 27.3 },
  { team: 'Pistons', players: ['Robinson', 'Duren', 'Jenkins', 'Harris', 'Thompson'], poss: 764, net: 26.5 },
  { team: 'Hornets', players: ['Bridges', 'Diabaté', 'Miller', 'Knueppel', 'Ball'], poss: 2098, net: 22.0 },
  { team: 'Heat', players: ['Wiggins', 'Larsson', 'Adebayo', 'Mitchell', 'Powell'], poss: 510, net: 21.7 },
  { team: 'Thunder', players: ['Holmgren', 'Gilgeous-Alexander', 'Hartenstein', 'Wallace', 'Dort'], poss: 703, net: 20.9 },
];

function lineupCards() {
  const list = el('ol', 'tha-lineups');
  lineups.forEach((l, index) => {
    const item = el('li', 'tha-lineup');
    const head = el('div', 'tha-lineup-head');
    head.append(el('span', 'tha-lineup-rank', String(index + 1)), el('b', '', l.team), el('span', 'tha-lineup-net', signed(l.net, 1)));
    const slots = el('div', 'tha-slots');
    l.players.forEach(p => slots.append(el('span', 'tha-slot', p)));
    const poss = el('div', 'tha-poss');
    const bar = el('i'); bar.style.width = `${(l.poss / 2098) * 100}%`;
    poss.append(bar, el('span', '', `${l.poss.toLocaleString('en-US')} possessions`));
    item.append(head, slots, poss);
    list.append(tip(item, `${l.team}: ${l.players.join(', ')} · net rating ${signed(l.net, 1)} over ${l.poss.toLocaleString('en-US')} possessions`));
  });
  return figure('lineups', {
    title: 'Best five-player units, 2025–26 (500+ possessions)',
    sub: 'Net rating is point differential per 100 possessions. The bar under each unit shows its sample.',
    summary: 'Top five units: Thunder (Holmgren, Gilgeous-Alexander, Williams, Wallace, Dort) +27.3 over 567 possessions; Pistons (Robinson, Duren, Jenkins, Harris, Thompson) +26.5 over 764; Hornets (Bridges, Diabaté, Miller, Knueppel, Ball) +22.0 over 2,098; Heat (Wiggins, Larsson, Adebayo, Mitchell, Powell) +21.7 over 510; Thunder (Holmgren, Gilgeous-Alexander, Hartenstein, Wallace, Dort) +20.9 over 703.',
    note: 'Possession counts include offense and defense.',
    source: 'nba-lineup-explorer README, “What the 2025-26 data shows”.',
    table: { head: ['Unit', 'Team', 'Possessions', 'Net rating'], rows: lineups.map(l => [l.players.join(', '), l.team, l.poss.toLocaleString('en-US'), signed(l.net, 1)]) },
  }, list);
}

/* backend/app/helpers/lineups.py (itertools.combinations of each five-player unit, sizes 1–5) and README.md
 * "Checking the result" (five players per team on every possession; 284,393 of 284,394 points; FGA match the shot log). */
function lineupSplit() {
  const sizes = [[5, 1], [4, 5], [3, 10], [2, 10], [1, 5]] as const;
  const body = el('div', 'tha-splitfig');
  const tree = el('div', 'tha-combos');
  for (const [size, count] of sizes) {
    const col = el('div', 'tha-combo');
    const stack = el('div', 'tha-combo-stack');
    for (let i = 0; i < count; i++) {
      const group = el('span', 'tha-combo-group');
      for (let k = 0; k < size; k++) group.append(el('i'));
      stack.append(group);
    }
    col.append(stack, el('b', '', String(count)), el('small', '', size === 1 ? 'players' : `${size}-player groups`));
    tree.append(tip(col, `A five-player unit counts toward ${count} group${count > 1 ? 's' : ''} of ${size}`));
  }
  const checks = el('ul', 'tha-checks');
  for (const [k, v] of [['Every possession', 'five players per team'], ['Points', '284,393 of 284,394 match official scores'], ['Field-goal attempts', 'match the separate shot log']]) {
    const li = el('li'); li.append(el('b', '', k), el('span', '', v)); checks.append(li);
  }
  body.append(tree, checks);
  return figure('combos', {
    title: 'One five-player unit, 31 smaller groups',
    sub: 'Possessions are totalled per five-player unit, then credited to every combination inside it.',
    summary: 'Each five-player unit feeds 1 five-player group, 5 four-player groups, 10 trios, 10 pairs and 5 single players: 31 groups. Checks: five players per team on every possession, 284,393 of 284,394 points match official scores, and field-goal attempts match the shot log.',
    source: 'nba-lineup-explorer backend/app/helpers/lineups.py and README, “Checking the result”.',
    table: { head: ['Group size', 'Groups per five-player unit'], rows: sizes.map(([s, c]) => [s, c]) },
  }, body);
}

function lineupScatter() {
  const xMax = 2200, yLo = 19, yHi = 29;
  const plot = el('div', 'tha-scatter');
  const area = el('div', 'tha-scatter-area');
  for (const t of [20, 22, 24, 26, 28]) { const g = el('span', 'tha-grid-y'); g.style.bottom = pct(t, yLo, yHi); g.dataset.label = `+${t}`; area.append(g); }
  for (const t of [0, 500, 1000, 1500, 2000]) { const g = el('span', 'tha-grid-x'); g.style.left = pct(t, 0, xMax); g.dataset.label = t.toLocaleString('en-US'); area.append(g); }
  lineups.forEach((l, index) => {
    const p = el('span', 'tha-pt' + (l.poss > 1500 ? ' is-wide' : ''));
    p.style.left = pct(l.poss, 0, xMax); p.style.bottom = pct(l.net, yLo, yHi);
    p.append(el('b', '', String(index + 1)), el('span', 'tha-pt-label', `${l.team} ${signed(l.net, 1)}`));
    area.append(tip(p, `${index + 1}. ${l.team}: ${signed(l.net, 1)} over ${l.poss.toLocaleString('en-US')} possessions`));
  });
  plot.append(el('span', 'tha-scatter-y', 'Net rating'), area, el('span', 'tha-scatter-x', 'Possessions'));
  return figure('scatter', {
    title: 'Rating against sample size',
    sub: 'The same five units: a strong rating over a short run sits top-left; the Hornets unit kept +22.0 over 2,098 possessions.',
    summary: 'Scatter of five units: Thunder +27.3 at 567 possessions, Pistons +26.5 at 764, Hornets +22.0 at 2,098, Heat +21.7 at 510, Thunder +20.9 at 703. The Hornets unit has nearly three times the possessions of the top Thunder unit.',
    note: 'Net rating is an on-court measure; it does not separate a player’s effect from teammates or opponents.',
    source: 'nba-lineup-explorer README, “What the 2025-26 data shows”.',
    table: { head: ['Rank', 'Team', 'Possessions', 'Net rating'], rows: lineups.map((l, i) => [i + 1, l.team, l.poss.toLocaleString('en-US'), signed(l.net, 1)]) },
  }, plot);
}

/* ================================================================================== Shot make model */

/* results/shot_makers_2025_26.csv (players with 500+ attempts), top 10 by points_over_expected. */
const makers: [string, number, number, number, number][] = [
  ['Kevin Durant', 0.52, 0.433, 266.105, 19.339], ['Nikola Jokić', 0.569, 0.465, 242.632, 21.434],
  ['Shai Gilgeous-Alexander', 0.553, 0.47, 230.69, 17.463], ['Luka Dončić', 0.476, 0.403, 227.484, 15.613],
  ['Jamal Murray', 0.483, 0.426, 201.837, 14.841], ['Kawhi Leonard', 0.505, 0.444, 165.389, 13.147],
  ['Kon Knueppel', 0.475, 0.425, 150.125, 13.849], ['Payton Pritchard', 0.464, 0.404, 147.013, 13.475],
  ['Anthony Edwards', 0.489, 0.447, 125.052, 10.159], ['Stephen Curry', 0.468, 0.408, 119.482, 14.954],
];

function shotMakers() {
  const lo = 38, hi = 60;
  const plot = el('div', 'tha-plot tha-makers');
  plot.append(axis([40, 45, 50, 55, 60], lo, hi, v => `${v}%`, '', 'Pts +'));
  for (const [name, fg, xfg, poe, per100] of makers) {
    const row = el('div', 'tha-row');
    const track = el('span', 'tha-track');
    const link = el('span', 'tha-link'); link.style.left = pct(xfg * 100, lo, hi); link.style.width = `${((fg - xfg) * 100 / (hi - lo)) * 100}%`;
    const exp = el('span', 'tha-mark is-exp'); exp.style.left = pct(xfg * 100, lo, hi);
    const act = el('span', 'tha-mark is-make'); act.style.left = pct(fg * 100, lo, hi);
    track.append(link, exp, act);
    tip(row, `${name}: FG ${(fg * 100).toFixed(1)}% vs expected ${(xfg * 100).toFixed(1)}% · +${poe.toFixed(1)} points · +${per100.toFixed(1)} per 100 shots`);
    const short = name === 'Shai Gilgeous-Alexander' ? 'S. Gilgeous-Alexander' : name;
    row.append(el('span', 'tha-label', short), track, el('span', 'tha-value', `+${Math.round(poe)}`));
    plot.append(row);
  }
  const body = el('div');
  body.append(plot, legend([['tha-key--exp', 'Expected FG% for those shots'], ['tha-key--make', 'Actual FG%']]));
  return figure('makers', {
    title: 'Who beat the model, 2025–26',
    sub: 'Top ten players (500+ attempts) by field-goal points above expectation. The gap between dots is shot making beyond shot difficulty.',
    summary: 'Kevin Durant shot 52.0% against 43.3% expected, +266 points; Nikola Jokić 56.9% vs 46.5%, +243; Shai Gilgeous-Alexander 55.3% vs 47.0%, +231; Luka Dončić 47.6% vs 40.3%, +227; Jamal Murray +202; Kawhi Leonard +165; Kon Knueppel +150; Payton Pritchard +147; Anthony Edwards +125; Stephen Curry +119.',
    note: 'Public shot logs lack defender distance, so some of what looks like shot making may be more open looks.',
    source: 'nba-shot-make-model results/shot_makers_2025_26.csv.',
    table: { head: ['Player', 'FG%', 'Expected FG%', 'Points above exp.', 'Per 100 shots'], rows: makers.map(([n, f, x, p, h]) => [n, (f * 100).toFixed(1), (x * 100).toFixed(1), p.toFixed(1), h.toFixed(1)]) },
  }, body);
}

/* results/metrics.json, test_log_loss (2025-26) and validation_log_loss; improvement = 1 − layer / constant. */
function shotLadder() {
  const layers: [string, number, number, number][] = [
    ['League-average baseline', 0.6919045, 0.6910147, 0.6914701],
    ['Logistic regression', 0.6448122, 0.6436420, 0.6441990],
    ['Gradient boosting: shot details', 0.6359344, 0.6360479, 0.6367460],
    ['+ game situation', 0.6353845, 0.6355256, 0.6362410],
    ['+ player and defense history', 0.6337549, 0.6331601, 0.6336637],
  ];
  const base = layers[0][3];
  const ladder = el('div', 'tha-ladder');
  layers.forEach(([name, , , test], index) => {
    const gain = (1 - test / base) * 100;
    const row = el('div', 'tha-step' + (index === layers.length - 1 ? ' is-final' : ''));
    const track = el('span', 'tha-step-track'); const fill = el('i'); fill.style.width = `${(gain / 9) * 100}%`; track.append(fill);
    row.append(el('span', 'tha-step-name', name), track, el('span', 'tha-step-val', index ? `${gain.toFixed(1)}%` : '—'), el('span', 'tha-step-ll', test.toFixed(4)));
    ladder.append(tip(row, `${name}: test log loss ${test.toFixed(4)}${index ? ` · ${gain.toFixed(2)}% better than the baseline` : ''}`));
  });
  const head = el('div', 'tha-step tha-step-head');
  head.append(el('span', '', 'Model layer'), el('span', '', 'Improvement over the baseline'), el('span', '', ''), el('span', '', 'Log loss'));
  ladder.prepend(head);
  return figure('ladder', {
    title: 'Each feature layer, on the held-out 2025–26 season',
    sub: 'Lower log loss is better. Bars show the improvement over always predicting the league-average make rate, from zero.',
    summary: 'Test log loss: baseline 0.6915; logistic regression 0.6442 (6.8% better); gradient boosting on shot details 0.6367 (7.9%); plus game situation 0.6362 (8.0%); plus player and defense history 0.6337 (8.4%).',
    note: 'Most of the gain comes from describing the shot itself. A layer was kept only if it helped in both validation seasons (2023–24 and 2024–25, in the table).',
    source: 'nba-shot-make-model results/metrics.json.',
    table: { head: ['Layer', '2023–24', '2024–25', '2025–26 test'], rows: layers.map(([n, a, b, c]) => [n, a.toFixed(4), b.toFixed(4), c.toFixed(4)]) },
  }, ladder);
}

/* results/metrics.json, shuffled_feature_importance (increase in log loss when a group is shuffled). */
function shotImportance() {
  const groups: [string, number][] = [
    ['Shot location', 0.06720861], ['Shot type', 0.06104322], ['Shooter history', 0.00426621],
    ['Game situation', 0.00146458], ['Opponent history', 0.00097472],
  ];
  const body = el('div', 'dive-bars tha-imp');
  for (const [name, v] of groups) {
    const row = el('div');
    const track = el('div', 'dive-track'); track.setAttribute('aria-hidden', 'true');
    const fill = el('span'); fill.style.width = `${(v / 0.07) * 100}%`; track.append(fill);
    row.append(el('span', '', name), el('strong', '', v.toFixed(4)), track);
    body.append(tip(row, `${name}: log loss rises by ${v.toFixed(4)} when shuffled`));
  }
  return figure('importance', {
    title: 'What the model leans on',
    sub: 'How much test log loss rises when each feature group is shuffled. Bigger means more relied on.',
    summary: 'Shuffling shot location raises log loss by 0.0672 and shot type by 0.0610; shooter history 0.0043, game situation 0.0015, opponent history 0.0010.',
    note: 'This shows what the model relies on, not what causes shots to go in.',
    source: 'nba-shot-make-model results/metrics.json.',
    table: { head: ['Feature group', 'Log-loss increase'], rows: groups.map(([n, v]) => [n, v.toFixed(5)]) },
  }, body);
}

export const figures: Record<string, Partial<Record<FigureSlot, () => HTMLElement>>> = {
  /* The ballot leads the Overview only; Results shows the scorecard instead of repeating it. */
  allstar: { evidence: allstarBallot, method: allstarScore, results: allstarScorecard },
  archetypes: { evidence: archetypePositions, results: archetypeCentroids },
  moneyball: { evidence: moneyballLedger, results: moneyballFit },
  nbawins: { evidence: winsCorrelation, scope: winsSeasons, results: winsRegression },
  lineup: { evidence: lineupCards, method: lineupSplit, results: lineupScatter },
  shotmake: { evidence: shotMakers, results: shotLadder, resultsAfter: shotImportance },
};
