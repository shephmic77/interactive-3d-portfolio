/* Restyled figures for the themed project cards (themes round 1, 2026-12-23).
 *
 * Every number below is copied from the project's own public repository; the comment above each figure names the file.
 * Figures are plain HTML + CSS (no images), so text stays crisp and readable on phones, and they pick up the card's
 * theme through CSS custom properties. Each figure carries a data table in a <details> for screen readers and anyone
 * who wants the exact values; the visual itself is an image with a text summary.
 *
 * Slots: `evidence` replaces the overview's lead chart, `scope` follows "Data and scope", `method` leads the Method tab,
 * `results` replaces the Results tab's main chart, `resultsAfter` follows it. Shown only while themes are on.
 */
import { figures as batchAFigures } from './themes/batchA';
import { figures as batchBFigures } from './themes/batchB';
import { figures as batchCFigures } from './themes/batchC';
import { figures as goldgamerFigures } from './themes/goldgamer';
export type FigureSlot = 'evidence' | 'scope' | 'method' | 'results' | 'resultsAfter';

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

const tip = (node: HTMLElement, text: string) => { node.dataset.tip = text; return node; };
const minus = (value: number, digits: number) => (value < 0 ? '−' : value > 0 ? '+' : '') + Math.abs(value).toFixed(digits);

/* =========================================================================================== FutWAR */

/* README.md (six comparison views) and docs/replacement_cost_source_screen_2026-11-05.md / README "Current status":
 * "the team-accessible comparison remains unavailable as a numeric baseline". */
function futwarViews() {
  const baselines = [
    { name: 'Same-position average, five leagues', ready: true },
    { name: 'A selected league’s average', ready: true },
    { name: 'A team-accessible option', ready: false },
  ];
  const board = el('div', 'th-board');
  const head = el('div', 'th-board-row th-board-head');
  head.append(el('span', 'th-board-label', 'Replacement baseline'), el('span', 'th-board-col', 'Position-locked'), el('span', 'th-board-col', 'Flexible position'));
  board.append(head);
  for (const baseline of baselines) {
    const row = el('div', 'th-board-row' + (baseline.ready ? '' : ' is-open'));
    row.append(el('span', 'th-board-label', baseline.name));
    for (const [index, view] of ['Position-locked', 'Flexible position'].entries()) {
      const cell = el('span', 'th-board-cell');
      const token = el('span', `th-token th-token--${index ? 'flex' : 'locked'}`);
      token.setAttribute('aria-hidden', 'true');
      cell.append(token, el('span', 'th-token-text', baseline.ready ? 'Comparable' : 'No numeric baseline yet'));
      tip(cell, `${baseline.name} · ${view}: ${baseline.ready ? 'a view to compare' : 'no numeric baseline yet'}`);
      row.append(cell);
    }
    board.append(row);
  }
  return figure('board', {
    title: 'Three replacement baselines × two position views',
    sub: 'Six views to compare, not six candidate formulas.',
    summary: 'A tactics board of six comparison views: three replacement baselines, each in a position-locked and a flexible-position view. The two team-accessible views have no numeric baseline yet.',
    note: 'A review of replacement-cost sources found no complete, reusable historical wage-and-availability panel for the Big Five, so the team-accessible option has no numeric baseline yet.',
    source: 'FutWAR README and docs/replacement_cost_source_screen_2026-11-05.md.',
    table: { head: ['Baseline', 'Position-locked', 'Flexible position'], rows: baselines.map(b => [b.name, b.ready ? 'Comparable' : 'No numeric baseline yet', b.ready ? 'Comparable' : 'No numeric baseline yet']) },
  }, board);
}

/* docs/openplay_release_audit_2026-11-04.md: 40 / 40 target cells have a pinned event file; 14,334 of 14,360 listed
 * fixtures have events (99.82%). COVID-era seasons per docs (sensitivity fit omits 2019–20 and 2020–21). */
function futwarCoverage() {
  const leagues = ['Premier League', 'La Liga', 'Bundesliga', 'Serie A', 'Ligue 1'];
  const seasons = ['17/18', '18/19', '19/20', '20/21', '21/22', '22/23', '23/24', '24/25'];
  const covid = new Set(['19/20', '20/21']);
  const grid = el('div', 'th-cover');
  grid.append(el('span', 'th-cover-corner'));
  for (const season of seasons) {
    const [start, end] = season.split('/');
    const label = el('span', 'th-cover-season' + (covid.has(season) ? ' is-covid' : ''), start);
    label.append(el('span', 'th-cover-tail', `/${end}`));
    grid.append(label);
  }
  for (const league of leagues) {
    grid.append(el('span', 'th-cover-league', league));
    for (const season of seasons) {
      const cell = el('span', 'th-cover-cell' + (covid.has(season) ? ' is-covid' : ''));
      tip(cell, `${league} 20${season.replace('/', '–')}: event file pinned${covid.has(season) ? ' · COVID-era season, treatment undecided' : ''}`);
      grid.append(cell);
    }
  }
  const legend = el('div', 'th-legend');
  const a = el('span', 'th-key'); a.append(el('i', 'th-key-swatch th-key--cell'), document.createTextNode('Event file pinned'));
  const b = el('span', 'th-key'); b.append(el('i', 'th-key-swatch th-key--covid'), document.createTextNode('COVID-era season: kept in scope, treatment undecided'));
  legend.append(a, b);
  const body = el('div'); body.append(grid, legend);
  return figure('cover', {
    title: 'Event-data coverage: all 40 league-seasons',
    sub: '14,334 of 14,360 listed fixtures have an event file (99.82%).',
    summary: 'A grid of five leagues by eight seasons, 2017–18 to 2024–25. All 40 league-seasons have a pinned event file. The 2019–20 and 2020–21 COVID-era seasons are marked as in scope with treatment undecided.',
    note: 'Broad event-file coverage, not complete event data or player attribution.',
    source: 'FutWAR docs/openplay_release_audit_2026-11-04.md (OpenPlay v0.1.0 audit).',
    table: { head: ['League', 'Seasons with an event file'], rows: leagues.map(l => [l, '8 of 8']) },
  }, body);
}

/* docs/openplay_action_value_walkforward_2026-11-05.md, table "Held-out season … Difference (event minus state) …". */
function futwarForest() {
  const rows = [
    { season: '2018–19', d: 0.00011, lo: 0.00003, hi: 0.00020 },
    { season: '2019–20', d: -0.00003, lo: -0.00011, hi: 0.00005 },
    { season: '2020–21', d: -0.00009, lo: -0.00015, hi: -0.00001 },
    { season: '2021–22', d: -0.00012, lo: -0.00019, hi: -0.00005 },
    { season: '2022–23', d: -0.00006, lo: -0.00014, hi: 0.00002 },
    { season: '2023–24', d: -0.00008, lo: -0.00016, hi: -0.00001 },
    { season: '2024–25', d: -0.00007, lo: -0.00014, hi: -0.000003 },
  ];
  const max = 0.00025;
  const x = (v: number) => `${(v + max) / (2 * max) * 100}%`;
  const plot = el('div', 'th-forest');
  const axis = el('div', 'th-forest-row th-forest-axis');
  const ticks = el('span', 'th-forest-track');
  for (const t of [-0.0002, -0.0001, 0, 0.0001, 0.0002]) {
    const tick = el('span', 'th-tick' + (t === 0 ? ' is-zero' : ''), t === 0 ? '0' : minus(t * 10000, 0));
    tick.style.left = x(t); ticks.append(tick);
  }
  axis.append(el('span', 'th-forest-label', 'Season'), ticks, el('span', 'th-forest-value', '× 10⁻⁴'));
  plot.append(axis);
  for (const r of rows) {
    const verdict = r.hi < 0 ? 'better' : r.lo > 0 ? 'worse' : 'even';
    const row = el('div', `th-forest-row is-${verdict}`);
    const track = el('span', 'th-forest-track');
    const zero = el('span', 'th-zero'); zero.style.left = x(0);
    const ci = el('span', 'th-ci'); ci.style.left = x(r.lo); ci.style.width = `${(r.hi - r.lo) / (2 * max) * 100}%`;
    const dot = el('span', 'th-dot'); dot.style.left = x(r.d);
    track.append(zero, ci, dot);
    tip(row, `${r.season}: ${minus(r.d * 10000, 1)} × 10⁻⁴ [${minus(r.lo * 10000, 2)}, ${minus(r.hi * 10000, 2)}]`);
    row.append(el('span', 'th-forest-label', r.season), track, el('span', 'th-forest-value', minus(r.d * 10000, 1)));
    plot.append(row);
  }
  const legend = el('div', 'th-legend');
  for (const [cls, text] of [['better', 'Event context forecast better'], ['even', 'Interval includes zero'], ['worse', 'State-only forecast better']]) {
    const key = el('span', 'th-key'); key.append(el('i', `th-key-swatch th-key--${cls}`), document.createTextNode(text)); legend.append(key);
  }
  const body = el('div'); body.append(plot, legend);
  return figure('forest', {
    title: 'Does event context improve match forecasts?',
    sub: 'Brier score difference, event context minus state only, by held-out season, with 95% match-bootstrap intervals. Below zero favours event context.',
    summary: 'Forest plot over seven held-out seasons. Four seasons favour event context, two intervals include zero, and 2018–19 favours the state-only model. Every difference is smaller than 0.0002.',
    note: 'Four of seven seasons favour event context, two are inconclusive and one favours the state-only model; every difference is below 0.0002. This is a team-level forecasting check, not player value.',
    source: 'FutWAR docs/openplay_action_value_walkforward_2026-11-05.md.',
    table: { head: ['Held-out season', 'Difference', '95% interval'], rows: rows.map(r => [r.season, r.d.toFixed(5), `[${r.lo.toFixed(5)}, ${r.hi.toFixed(5)}]`]) },
  }, body);
}

/* =========================================================================================== GAS */

/* README.md "Final Workflow" diagram: which agents are this work and which were existing GAS components. */
function gasPipeline() {
  const node = (name: string, role: string, mine: boolean, extra = '') => {
    const box = el('div', `th-node ${mine ? 'is-mine' : 'is-existing'} ${extra}`);
    box.append(el('strong', '', name), el('span', '', role));
    return box;
  };
  const flow = el('div', 'th-pipe');
  const request = el('div', 'th-pipe-request');
  request.append(el('span', 'th-pipe-kicker', 'Request'), el('q', '', 'Show all travel hazards within 300 km of Houston from the last week.'));
  const fork = el('div', 'th-pipe-fork');
  fork.append(node('USGS Earthquake Agent', 'Earthquakes · existing GAS', false), node('NOAA Flood Alert Agent', 'NWS flood alerts · this work', true));
  const stage = (child: HTMLElement, extra = '') => { const s = el('div', `th-pipe-stage ${extra}`); s.append(child); return s; };
  const join = stage(node('Travel Hazard Assessment Agent', 'Standardise, rate risk, deduplicate · this work', true, 'is-hub'), 'is-join');
  const artifact = stage(el('span', 'th-pipe-artifact', 'Combined GeoJSON'));
  const mapper = stage(node('Web Mapping App Agent', 'Interactive hazard map · existing GAS', false));
  request.classList.add('th-pipe-stage'); fork.classList.add('th-pipe-stage');
  flow.append(request, fork, join, artifact, mapper);
  const legend = el('div', 'th-legend');
  const a = el('span', 'th-key'); a.append(el('i', 'th-key-swatch th-key--mine'), document.createTextNode('Written in this internship'));
  const b = el('span', 'th-key'); b.append(el('i', 'th-key-swatch th-key--existing'), document.createTextNode('Existing GAS component'));
  legend.append(a, b);
  const body = el('div'); body.append(flow, legend);
  return figure('pipe', {
    title: 'One request, four agents',
    sub: 'Agents pass GeoJSON artifacts, so new hazard sources can plug into the same flow.',
    summary: 'Pipeline: a plain request goes to the USGS Earthquake Agent (existing) and the NOAA Flood Alert Agent (this work) in parallel; both feed the Travel Hazard Assessment Agent (this work), whose combined GeoJSON goes to the Web Mapping App Agent (existing) for an interactive map.',
    source: 'GIBD-GAS-Contributions README, “Final Workflow”.',
    table: { head: ['Step', 'Agent', 'Written by'], rows: [
      ['1', 'USGS Earthquake Agent', 'Existing GAS'], ['1', 'NOAA Flood Alert Agent', 'This internship'],
      ['2', 'Travel Hazard Assessment Agent', 'This internship'], ['3', 'Web Mapping App Agent', 'Existing GAS'],
    ] },
  }, body);
}

/* travel_risk_agent/travel_risk_agent.py `_risk_from_earthquake_magnitude` (≥7 Critical, ≥6 High, ≥5 Medium, else Low;
 * the higher of magnitude and USGS alert wins) and noaa_flood_agent/noaa_flood_agent.py risk terms. */
function gasScale() {
  const levels = [
    { level: 'Low', quake: 'Below 5.0', flood: 'Any other flood alert' },
    { level: 'Medium', quake: '5.0 to 5.9', flood: 'Moderate, expected; flood watch or advisory' },
    { level: 'High', quake: '6.0 to 6.9', flood: 'Severe, immediate; flood or flash flood warning' },
    { level: 'Critical', quake: '7.0 or more', flood: 'Extreme; flash flood emergency' },
  ];
  const scale = el('div', 'th-scale');
  const head = el('div', 'th-scale-row th-scale-head');
  head.append(el('span', '', 'Risk level'), el('span', '', 'Earthquake magnitude'), el('span', '', 'NOAA alert wording'));
  scale.append(head);
  levels.forEach((l, index) => {
    const row = el('div', `th-scale-row th-level-${index + 1}`);
    const chip = el('span', 'th-level'); chip.append(el('i', 'th-level-bar'), document.createTextNode(l.level));
    const quake = el('span', '', l.quake); quake.dataset.label = 'Earthquake';
    const flood = el('span', '', l.flood); flood.dataset.label = 'NOAA alert';
    row.append(chip, quake, flood);
    scale.append(row);
  });
  return figure('scale', {
    title: 'How a record gets its risk level',
    sub: 'For earthquakes, the higher of the magnitude rule and the USGS alert level wins.',
    summary: 'Hazard scale with four levels. Earthquakes: below 5.0 Low, 5.0–5.9 Medium, 6.0–6.9 High, 7.0 or more Critical. NOAA alerts: watches and advisories Medium, warnings High, extreme alerts and flash flood emergencies Critical.',
    note: 'Simplified screening levels, not official emergency or travel guidance.',
    source: 'GIBD-GAS-Contributions travel_risk_agent.py and noaa_flood_agent.py.',
    table: { head: ['Risk level', 'Earthquake magnitude', 'NOAA alert wording'], rows: levels.map(l => [l.level, l.quake, l.flood]) },
  }, scale);
}

/* README.md "Example Demonstration": 3 USGS + 9 NOAA/NWS = 12; Low 3, Medium 6, High 3, Critical 0. */
function gasDemo() {
  const levels = [['Low', 3], ['Medium', 6], ['High', 3], ['Critical', 0]] as const;
  const body = el('div', 'th-demo');
  const pins = el('div', 'th-pins');
  levels.forEach(([level, count], index) => {
    const group = el('div', `th-pin-group th-level-${index + 1}` + (count ? '' : ' is-empty'));
    const row = el('div', 'th-pin-row');
    for (let i = 0; i < count; i++) row.append(el('i', 'th-pin'));
    if (!count) row.append(el('i', 'th-pin is-none'));
    group.append(row, el('span', 'th-pin-label', `${level} · ${count}`));
    tip(group, `${level}: ${count} of 12 hazards`);
    pins.append(group);
  });
  const sources = el('div', 'th-split');
  const noaa = el('span', 'th-split-part is-noaa'); noaa.style.flexGrow = '9'; noaa.textContent = 'NOAA / NWS · 9';
  const usgs = el('span', 'th-split-part is-usgs'); usgs.style.flexGrow = '3'; usgs.textContent = 'USGS · 3';
  tip(noaa, 'NOAA / NWS flood and weather alerts: 9'); tip(usgs, 'USGS earthquakes: 3');
  sources.append(noaa, usgs);
  body.append(pins, el('p', 'th-split-title', 'By source'), sources);
  return figure('demo', {
    title: 'Demo run: 12 hazards near Houston',
    sub: 'Every hazard returned by the request, by risk level. All 12 appeared on the final map.',
    summary: 'Twelve hazard pins grouped by risk level: 3 Low, 6 Medium, 3 High, 0 Critical. By source: 9 from NOAA / NWS and 3 USGS earthquakes.',
    source: 'GIBD-GAS-Contributions README, “Example Demonstration”.',
    table: { head: ['Group', 'Records'], rows: [...levels.map(([l, c]) => [l, c]), ['NOAA / NWS', 9], ['USGS earthquakes', 3], ['Combined', 12]] },
  }, body);
}

/* =========================================================================================== Singapore */

const cases = ['Singapore', 'Malaysia', 'Philippines', 'Thailand', 'Indonesia', 'South Korea', 'Hong Kong', 'Ghana', 'Zambia', 'Argentina', 'El Salvador'];

/* 02 - Results/Statistical Results/five_area_comparison.csv (provisional relative scores; null = not scored). */
function singaporeAreas() {
  const cols = [['Economy', '2024'], ['Living standards', '2024'], ['Life evaluation', '2022–24'], ['Freedom', '2024'], ['Social outcomes', 'Not scored']];
  const short = ['Econ.', 'Living', 'Life eval.', 'Freedom', 'Social'];
  const values: (number | null)[][] = [
    [1.28465525856126, 1.15130661023897, 0.85811441470646, -0.272951918596831],
    [0.592387358287964, 0.472145560697166, 0.331664578835212, 0.277669613437898],
    [0.228491773017557, -0.296718603630015, 0.462845521544113, 0.0362450896134448],
    [0.67909333729085, 0.429369492959125, 0.562094261093611, -0.199806637489463],
    [0.272071754512786, -0.0388884770601925, 0.0399595878114713, 0.268629158321114],
    [0.895234738885451, 1.15024983070893, 0.403296277814415, 0.619177714847069],
    [0.955986672841532, null, -0.0687825094340654, -0.932108280532913],
    [0.00707486736758361, -0.618032994220054, -1.06213293744686, 0.859173442582388],
    [-0.550705218549265, -1.25472891347768, -1.43151085507456, 0.589420453243032],
    [0.18799265624971, 0.437833566787091, 0.713124951712412, 0.697937213643042],
    [0.182108079945228, 0.165987135555663, 0.795113040905475, -0.416748344903184],
  ];
  const grid = el('div', 'th-heat');
  grid.append(el('span', 'th-heat-corner'));
  cols.forEach(([name, year], index) => {
    const h = el('span', 'th-heat-col');
    h.append(el('b', 'th-heat-long', name), el('b', 'th-heat-short', short[index]), el('small', '', year));
    grid.append(h);
  });
  cases.forEach((name, r) => {
    grid.append(el('span', 'th-heat-row' + (r === 0 ? ' is-focus' : ''), name));
    for (let c = 0; c < cols.length; c++) {
      const v = values[r][c] ?? null;
      const cell = el('span', 'th-heat-cell' + (v === null ? ' is-null' : ''), v === null ? '—' : minus(v, 2).replace('+', ''));
      if (v !== null) {
        const strength = Math.min(1, Math.abs(v) / 1.4);
        cell.style.setProperty('--heat', `${Math.round(10 + strength * 68)}%`);
        cell.classList.add(v >= 0 ? 'is-above' : 'is-below');
      }
      tip(cell, `${name} · ${cols[c][0]} (${cols[c][1]}): ${v === null ? 'not scored' : minus(v, 2)}`);
      grid.append(cell);
    }
  });
  const legend = el('div', 'th-legend');
  for (const [cls, text] of [['above', 'Above the reference'], ['below', 'Below the reference'], ['null', 'No defensible score']]) {
    const key = el('span', 'th-key'); key.append(el('i', `th-key-swatch th-key--${cls}`), document.createTextNode(text)); legend.append(key);
  }
  const body = el('div'); body.append(grid, legend);
  return figure('heat', {
    title: 'Strengths and tradeoffs across five areas',
    sub: 'Relative scores against each area’s own international reference. Read across a row, not down to a ranking.',
    summary: 'Heatmap of eleven cases across five areas. Singapore is above the reference in economy (1.28), living standards (1.15) and life evaluation (0.86), and below it in freedom (−0.27). Social outcomes are not scored for any case.',
    note: 'Provisional means of indicator z-scores; life evaluation is one standardised multi-year measure. No overall ranking is calculated.',
    source: 'singapore-development-model, 02 - Results/Statistical Results/five_area_comparison.csv (World Bank, V-Dem v16, WHR 2026).',
    table: { head: ['Case', ...cols.map(c => `${c[0]} (${c[1]})`)], rows: cases.map((n, r) => [n, ...cols.map((_, c) => { const v = values[r][c]; return v == null ? 'Not scored' : v.toFixed(2); })]) },
  }, body);
}

/* 06 - Archive/Research Workspace/data/clean/happiness_period_scores.csv, period 2023–2025 (score, lower_95, upper_95,
 * reference_mean 5.64256849315068). Same values the repo's happiness_latest_period.png plots. */
function singaporeHappiness() {
  const data: [string, number, number, number][] = [
    ['Singapore', 6.585, 6.497, 6.674], ['Malaysia', 6.005, 5.901, 6.11], ['Philippines', 6.206, 6.097, 6.315],
    ['Thailand', 6.296, 6.187, 6.405], ['Indonesia', 5.617, 5.517, 5.718], ['South Korea', 6.04, 5.945, 6.134],
    ['Hong Kong', 5.569, 5.49, 5.648], ['Ghana', 4.554, 4.457, 4.65], ['Zambia', 4.106, 3.954, 4.259],
    ['Argentina', 6.43, 6.337, 6.522], ['El Salvador', 6.578, 6.461, 6.694],
  ];
  const ref = 5.64256849315068, lo = 3.5, hi = 7.5;
  const x = (v: number) => `${(v - lo) / (hi - lo) * 100}%`;
  const plot = el('div', 'th-forest th-dots');
  const axis = el('div', 'th-forest-row th-forest-axis');
  const ticks = el('span', 'th-forest-track');
  for (const t of [4, 5, 6, 7]) { const tick = el('span', 'th-tick', String(t)); tick.style.left = x(t); ticks.append(tick); }
  axis.append(el('span', 'th-forest-label', ''), ticks, el('span', 'th-forest-value', '0–10'));
  plot.append(axis);
  for (const [name, score, l, h] of data) {
    const row = el('div', 'th-forest-row' + (name === 'Singapore' ? ' is-focus' : ''));
    const track = el('span', 'th-forest-track');
    const refLine = el('span', 'th-zero is-ref'); refLine.style.left = x(ref);
    const ci = el('span', 'th-ci'); ci.style.left = x(l); ci.style.width = `${(h - l) / (hi - lo) * 100}%`;
    const dot = el('span', 'th-dot'); dot.style.left = x(score);
    track.append(refLine, ci, dot);
    tip(row, `${name}: ${score.toFixed(3)} [${l.toFixed(3)}, ${h.toFixed(3)}]`);
    row.append(el('span', 'th-forest-label', name), track, el('span', 'th-forest-value', score.toFixed(2)));
    plot.append(row);
  }
  const foot = el('div', 'th-forest-row th-forest-foot');
  const footTrack = el('span', 'th-forest-track');
  const refTick = el('span', 'th-tick is-ref', 'Matched mean 5.64'); refTick.style.left = x(ref); footTrack.append(refTick);
  foot.append(el('span', 'th-forest-label', ''), footTrack, el('span', 'th-forest-value', ''));
  plot.append(foot);
  return figure('dots', {
    title: 'Life evaluation, 2023–2025 (0–10 scale)',
    sub: 'Published scores with the provider’s 95% intervals. The dashed line is the matched international mean, 5.643.',
    summary: 'Dot plot of eleven cases. Singapore scores 6.585, above the matched international mean of 5.643; El Salvador 6.578, Argentina 6.43, Thailand 6.296, Philippines 6.206, South Korea 6.04, Malaysia 6.005, Indonesia 5.617, Hong Kong 5.569, Ghana 4.554, Zambia 4.106.',
    note: 'A survey-based multi-year life evaluation, not an annual reading or a causal policy effect. Dots are scores, not ranks.',
    source: 'singapore-development-model, data/clean/happiness_period_scores.csv (World Happiness Report 2026 / Gallup).',
    table: { head: ['Case', 'Score', '95% interval'], rows: data.map(([n, s, l, h]) => [n, s.toFixed(3), `[${l.toFixed(3)}, ${h.toFixed(3)}]`]) },
  }, plot);
}

/* 02 - Results/Statistical Results/main_ownership_associations.csv. */
function singaporeOwnership() {
  const models = [
    { outcome: 'Real GDP per capita growth', unit: 'percentage points', b: 0.577854434108405, lo: -0.724913739930093, hi: 1.8806226081469, n: '3,485 rows · 161 economies' },
    { outcome: 'Living standards basket', unit: 'provisional score units', b: 0.011967188485177, lo: -0.0478108400514703, hi: 0.0717452170218243, n: '3,454 rows · 160 economies' },
    { outcome: 'Gender Inequality Index', unit: 'index 0–1', b: -0.00110162352678363, lo: -0.0358253270623491, hi: 0.0336220800087819, n: '2,980 rows · 153 economies' },
  ];
  const fmt = (v: number) => (Math.abs(v) < 0.1 ? v.toFixed(3) : v.toFixed(2)).replace('-', '−');
  const plot = el('div', 'th-assoc');
  for (const m of models) {
    const span = Math.max(Math.abs(m.lo), Math.abs(m.hi)) * 1.15;
    const x = (v: number) => `${(v + span) / (2 * span) * 100}%`;
    const row = el('div', 'th-assoc-row');
    const label = el('span', 'th-assoc-label'); label.append(el('b', '', m.outcome), el('small', '', `${m.unit} · ${m.n}`));
    const track = el('span', 'th-forest-track');
    const zero = el('span', 'th-zero'); zero.style.left = x(0);
    const ci = el('span', 'th-ci'); ci.style.left = x(m.lo); ci.style.width = `${(m.hi - m.lo) / (2 * span) * 100}%`;
    const dot = el('span', 'th-dot'); dot.style.left = x(m.b);
    const zeroLabel = el('span', 'th-tick is-zero', '0'); zeroLabel.style.left = x(0);
    track.append(zero, ci, dot, zeroLabel);
    tip(row, `${m.outcome}: ${fmt(m.b)} [${fmt(m.lo)}, ${fmt(m.hi)}] ${m.unit}`);
    row.append(label, track, el('span', 'th-assoc-value', `${fmt(m.b)} [${fmt(m.lo)}, ${fmt(m.hi)}]`));
    plot.append(row);
  }
  return figure('assoc', {
    title: 'State ownership associations: every interval crosses zero',
    sub: 'Association per one index point of state ownership and direct control (0–4), with country-clustered 95% intervals. Each row has its own scale.',
    summary: 'Three exploratory model estimates, each with a 95% interval that includes zero: GDP per capita growth 0.58 [−0.72, 1.88]; living standards basket 0.012 [−0.048, 0.072]; Gender Inequality Index −0.001 [−0.036, 0.034].',
    note: 'Exploratory models with country and year effects, not causal effects.',
    source: 'singapore-development-model, 02 - Results/Statistical Results/main_ownership_associations.csv.',
    table: { head: ['Outcome', 'Estimate', '95% interval', 'Sample'], rows: models.map(m => [m.outcome, m.b.toFixed(4), `[${m.lo.toFixed(4)}, ${m.hi.toFixed(4)}]`, m.n]) },
  }, plot);
}

export const projectFigures: Record<string, Partial<Record<FigureSlot, () => HTMLElement>>> = {
  ...batchAFigures,
  futwar: { evidence: futwarViews, scope: futwarCoverage, results: futwarForest },
  gas: { evidence: gasPipeline, method: gasScale, results: gasDemo },
  singapore: { evidence: singaporeAreas, results: singaporeHappiness, resultsAfter: singaporeOwnership },
  ...batchBFigures,
  ...batchCFigures,
  ...goldgamerFigures,
};

/* Cards whose themed figures already show everything in the card's plain `extra` chart. With themes on, that chart is
 * left out so the same numbers don't appear twice; `?theme=off` and `?ui=classic` render it exactly as before.
 *   kaggle      kaggleScores (Overview) shows the three MSE scores of "Same recipe, three different scores".
 *   game        realmLedger (Results) ends with the 310/400 and 256/400 totals of "Recorded Chapel draft win rates".
 *   skillissue  skillDuo (Method) carries the Runner and Gunner controls of "Two phones, one raccoon coat".
 *   purchase    purchaseSegments (Results) names the four segments of "Four shopper segments", with their defining
 *               traits in its tooltips and table. */
export const extraCoveredByFigures: ReadonlySet<string> = new Set(['kaggle', 'game', 'skillissue', 'purchase']);

/* One shared tooltip for figure marks (hover / pen). Keyboard and screen-reader users get the same values from each
 * figure's text summary and its "Show the numbers" table. */
export function bindFigureTooltips(root: HTMLElement) {
  const bubble = el('div', 'th-tooltip');
  bubble.setAttribute('aria-hidden', 'true');
  bubble.hidden = true;
  root.append(bubble);
  let current: HTMLElement | null = null;
  root.addEventListener('pointermove', event => {
    if (event.pointerType === 'touch') return;
    const target = (event.target as HTMLElement).closest<HTMLElement>('.th-fig [data-tip]');
    if (!target) { bubble.hidden = true; current = null; return; }
    if (target !== current) { bubble.textContent = target.dataset.tip!; current = target; }
    bubble.hidden = false;
    const box = root.getBoundingClientRect();
    const w = bubble.offsetWidth, h = bubble.offsetHeight;
    const left = Math.min(Math.max(8, event.clientX - box.left - w / 2), box.width - w - 8);
    const top = event.clientY - box.top - h - 14;
    bubble.style.transform = `translate(${Math.round(left)}px, ${Math.round(top < 8 ? event.clientY - box.top + 18 : top)}px)`;
  });
  root.addEventListener('pointerleave', () => { bubble.hidden = true; current = null; });
}
