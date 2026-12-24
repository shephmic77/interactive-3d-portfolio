/* Card themes, batch C (themes round 1, 2026-12-23): For the Realm, King of the Court, Pluto12 Macropad,
 * Engineering Portfolio and Skill Issue.
 *
 * Same system as project-themes.ts / project-figures.ts: a theme only sets colour, a faint texture, a header motif,
 * a heading glyph and figure colours. The card skeleton (header layout, tab bar and order, "At a glance" row, footer)
 * is untouched. Figure CSS lives in batchC.css.
 *
 * Every number in a figure is copied from the project's own repository (or, for the Engineering Portfolio, which has
 * no repository, from the card's own content); the comment above each figure and its Source line name the file.
 *
 * Contrast (against the card glass, #0a2d40): accents game 9.2, kotc 5.8 (court vermilion), macropad 5.0 (solder-mask
 * teal), engineering 10.8 (pale blueprint), skillissue 7.4 (neon pink on noir); every onFill on its fill is >= 5.7:1.
 * Accents were re-picked in the merge QA as one plan across all 21 cards (CIEDE2000 >= 13.7 between any two).
 * Chart palettes went through the dataviz validator
 * (skillissue #e0525e/#4a8fe8 passes all checks; macropad #0e7f8a/#c29040 passes CVD at ΔE 17 and is always backed
 * by text labels and a dashed outline; the game's ledger uses a one-hue gold ramp that passes the ordinal checks;
 * kotc uses one accent against a hatched grey, labelled on every bar).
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
const legendKey = (cls: string, text: string) => {
  const key = el('span', 'th-key'); key.append(el('i', `th-key-swatch ${cls}`), document.createTextNode(text)); return key;
};

/* ================================================================================================ textures & motifs */

/* For the Realm: parchment grain (fractal noise, tinted gold) and a heraldic crest: heater shield, chevron, crown. */
const parchment = svg(`<svg xmlns="http://www.w3.org/2000/svg" width="260" height="260">
  <filter id="p"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="7"/><feColorMatrix values="0 0 0 0 .95  0 0 0 0 .84  0 0 0 0 .55  0 0 0 .9 -.38"/></filter>
  <rect width="260" height="260" filter="url(#p)" opacity=".2"/>
  <path d="M0 64H260M0 128H260M0 192H260" stroke="#e8d6a8" stroke-opacity=".028"/>
</svg>`);
const crest = svg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 220" fill="none" stroke="#fcc848" stroke-linejoin="round">
  <path d="M88 26l10 14 12-18 10 18 12-18 10 18 10-14v22H88Z" fill="#fcc848" fill-opacity=".55" stroke-opacity=".8"/>
  <path d="M74 58h92v54c0 40-22 70-46 86-24-16-46-46-46-86Z" stroke-width="3" stroke-opacity=".75"/>
  <path d="M82 66h76v46c0 34-18 60-38 74-20-14-38-40-38-74Z" stroke-opacity=".35"/>
  <path d="M82 128l38-30 38 30v16l-38-30-38 30Z" fill="#fcc848" fill-opacity=".4" stroke-opacity=".5"/>
  <circle cx="120" cy="158" r="9" stroke-opacity=".5"/>
  <path d="M30 120c14-6 28-6 40 0M170 120c12-6 26-6 40 0" stroke-opacity=".3"/>
  <path d="M22 104c10 18 24 30 48 34M218 104c-10 18-24 30-48 34" stroke-opacity=".22"/>
</svg>`);

/* King of the Court: street-court asphalt speckle and the game's crown logo over a half-court arc. */
const asphalt = svg(`<svg xmlns="http://www.w3.org/2000/svg" width="220" height="220">
  <filter id="a"><feTurbulence type="fractalNoise" baseFrequency="1.6" numOctaves="1" seed="3"/><feColorMatrix values="0 0 0 0 1  0 0 0 0 .86  0 0 0 0 .72  0 0 0 1.6 -1.05"/></filter>
  <rect width="220" height="220" filter="url(#a)" opacity=".22"/>
</svg>`);
const courtCrown = svg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 200" fill="none">
  <g stroke="#f3e2c4" stroke-opacity=".22" stroke-width="2"><path d="M20 200V150a130 130 0 0 1 260 0v50"/><path d="M104 200V96h92v104"/><path d="M118 96a32 32 0 0 1 64 0"/></g>
  <path d="M112 72l-8-40 26 20 20-30 20 30 26-20-8 40Z" fill="#f9835c" fill-opacity=".72"/>
  <path d="M112 72h76v10h-76Z" fill="#f9835c" fill-opacity=".5"/>
</svg>`);

/* Pluto12 Macropad: PCB traces with vias, and the 4 × 3 keycap grid with the knob top left. */
const pcb = svg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 240" fill="none" stroke="#b0eef0" stroke-opacity=".055" stroke-width="2">
  <path d="M0 40h70l30 30h60l20-20h60M0 120h40l40-40h40M120 240v-60l30-30h90M60 240v-40l-30-30H0M180 0v30l20 20h40M200 240v-30l-20-20h-40"/>
  <g fill="#b0eef0" fill-opacity=".05"><circle cx="70" cy="40" r="4"/><circle cx="160" cy="70" r="4"/><circle cx="120" cy="80" r="4"/><circle cx="150" cy="150" r="4"/><circle cx="30" cy="170" r="4"/><circle cx="200" cy="50" r="4"/><circle cx="140" cy="190" r="4"/></g>
</svg>`);
const keycaps = svg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 232 176" fill="none" stroke="#e2f5f5" stroke-width="2">
  <circle cx="28" cy="28" r="20" stroke-opacity=".5"/><path d="M28 12v8" stroke-opacity=".5"/>
  <g stroke-opacity=".38"><rect x="64" y="8" width="44" height="40" rx="6"/><rect x="122" y="8" width="44" height="40" rx="6"/><rect x="180" y="8" width="44" height="40" rx="6"/>
  <rect x="6" y="66" width="44" height="40" rx="6" stroke="#e8b45a" stroke-opacity=".6"/><rect x="64" y="66" width="44" height="40" rx="6"/><rect x="122" y="66" width="44" height="40" rx="6"/><rect x="180" y="66" width="44" height="40" rx="6" stroke="#e8b45a" stroke-opacity=".6"/>
  <rect x="6" y="124" width="44" height="40" rx="6"/><rect x="64" y="124" width="44" height="40" rx="6"/><rect x="122" y="124" width="44" height="40" rx="6"/><rect x="180" y="124" width="44" height="40" rx="6" stroke="#e8b45a" stroke-opacity=".6"/></g>
</svg>`);

/* Engineering Portfolio: blueprint grid and a dimensioned bearing outline (no measurements are given, so none drawn). */
const blueprint = svg(`<svg xmlns="http://www.w3.org/2000/svg" width="120" height="120" fill="none" stroke="#c9d8f2">
  <path d="M0 .5H120M.5 0V120" stroke-opacity=".07"/>
  <path d="M0 24.5H120M0 48.5H120M0 72.5H120M0 96.5H120M24.5 0V120M48.5 0V120M72.5 0V120M96.5 0V120" stroke-opacity=".03"/>
</svg>`);
const bearing = svg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 260 200" fill="none" stroke="#c9d8f2">
  <g stroke-opacity=".5" stroke-width="2"><circle cx="150" cy="100" r="70"/><circle cx="150" cy="100" r="30"/></g>
  <g stroke-opacity=".32"><circle cx="150" cy="100" r="58"/><circle cx="150" cy="100" r="42"/>
  <circle cx="150" cy="50" r="8"/><circle cx="150" cy="150" r="8"/><circle cx="100" cy="100" r="8"/><circle cx="200" cy="100" r="8"/><circle cx="115" cy="65" r="8"/><circle cx="185" cy="135" r="8"/><circle cx="185" cy="65" r="8"/><circle cx="115" cy="135" r="8"/></g>
  <path d="M150 14v172M64 100h172" stroke-opacity=".28" stroke-dasharray="14 4 3 4"/>
  <g stroke-opacity=".42"><path d="M80 186h140M80 180v12M220 180v12"/><path d="M80 186l8-3v6ZM220 186l-8-3v6Z" fill="#c9d8f2" fill-opacity=".42"/>
  <path d="M40 30v140M34 30h12M34 170h12"/><path d="M40 30l-3 8h6ZM40 170l-3-8h6Z" fill="#c9d8f2" fill-opacity=".42"/></g>
</svg>`);

/* Skill Issue: noir rain streaks over film grain, and two phones driving one fedora-wearing body. */
const noir = svg(`<svg xmlns="http://www.w3.org/2000/svg" width="200" height="200">
  <filter id="g"><feTurbulence type="fractalNoise" baseFrequency="1.2" numOctaves="1" seed="11"/><feColorMatrix values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 1.4 -.9"/></filter>
  <rect width="200" height="200" filter="url(#g)" opacity=".16"/>
  <g stroke="#e4e6ec" stroke-opacity=".05"><path d="M30 0l-14 44M96 40l-14 44M160 10l-14 44M60 120l-14 44M130 140l-14 44M190 100l-14 44"/></g>
</svg>`);
const duoPhones = svg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 200" fill="none" stroke="#e4e6ec" stroke-linecap="round">
  <g stroke-opacity=".45" stroke-width="2"><rect x="22" y="58" width="52" height="92" rx="9"/><rect x="226" y="58" width="52" height="92" rx="9"/></g>
  <g stroke-opacity=".5"><path d="M48 92v24M36 104h24"/><circle cx="252" cy="104" r="11"/><path d="M252 87v9M252 112v9M235 104h9M260 104h9"/></g>
  <path d="M78 104C104 104 112 128 132 136M222 104C196 104 188 80 168 72" stroke-opacity=".28" stroke-dasharray="3 5"/>
  <path d="M126 60h48l-6-18h-36Z M114 60h72" fill="#faa0b5" fill-opacity=".38" stroke-opacity=".4"/>
  <path d="M132 66h36l10 104h-56Z" fill="#e4e6ec" fill-opacity=".12" stroke-opacity=".36"/>
  <path d="M150 66v104M136 178v14M164 178v14" stroke-opacity=".32"/>
  <circle cx="252" cy="104" r="2.5" fill="#ff6470" fill-opacity=".8" stroke="none"/><circle cx="48" cy="104" r="2.5" fill="#5aa8ff" fill-opacity=".8" stroke="none"/>
</svg>`);

const glyphs = {
  shield: svg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16"><path d="M2.5 2h11v5.2c0 3.4-2.4 5.8-5.5 7.3C4.9 13 2.5 10.6 2.5 7.2Z M5 5v2.2c0 2 1.2 3.6 3 4.7 1.8-1.1 3-2.7 3-4.7V5Z" fill="#000" fill-rule="evenodd"/></svg>`),
  ball: svg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" fill="none" stroke="#000" stroke-width="1.5"><circle cx="8" cy="8" r="6.3"/><path d="M8 1.7v12.6M1.7 8h12.6M3.6 3.4c2.2 2.4 2.2 6.8 0 9.2M12.4 3.4c-2.2 2.4-2.2 6.8 0 9.2"/></svg>`),
  keycap: svg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16"><path d="M3 1.5h10A1.5 1.5 0 0 1 14.5 3v10a1.5 1.5 0 0 1-1.5 1.5H3A1.5 1.5 0 0 1 1.5 13V3A1.5 1.5 0 0 1 3 1.5Zm2 2.5v6.5h6V4Z" fill="#000" fill-rule="evenodd"/></svg>`),
  square: svg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16"><path d="M1.5 14.5V1.5L14.5 14.5Z M4 8.2v3.8h3.8Z" fill="#000" fill-rule="evenodd"/></svg>`),
  crosshair: svg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" fill="none" stroke="#000" stroke-width="1.6"><circle cx="8" cy="8" r="5"/><path d="M8 .8v4M8 11.2v4M.8 8h4M11.2 8h4"/></svg>`),
};

export const themes: Record<string, ProjectTheme> = {
  game: {
    accent: '#fcc848', fill: '#fcc848', onFill: '#1d1406', secondary: '#e8dcc0', tint: '#d9a520',
    /* One-hue gold ramp (ordinal; validated) for the Chapel ledger. */
    series: ['#e6bd52', '#bf9b42', '#9a7d36', '#7a6430'],
    texture: parchment, textureSize: '260px 260px',
    motif: crest, motifSize: 'auto 118%', motifPosition: 'right 3.4rem center', motifOpacity: .3,
    glyph: glyphs.shield,
  },
  kotc: {
    accent: '#f9835c', fill: '#f9835c', onFill: '#1a0d05', secondary: '#f3e2c4', tint: '#d9502e',
    series: ['#f9835c', '#8fa4ad'],
    texture: asphalt, textureSize: '220px 220px',
    motif: courtCrown, motifSize: 'auto 112%', motifPosition: 'right 3rem bottom -.4rem', motifOpacity: .34,
    glyph: glyphs.ball,
  },
  macropad: {
    accent: '#1fa8b2', fill: '#1fa8b2', onFill: '#062130', secondary: '#e8b45a', tint: '#1a7f88',
    /* Key roles: runs on the pad (solder-mask teal), needs the Windows script (copper). Labelled on every key. */
    series: ['#0e7f8a', '#c29040'],
    texture: pcb, textureSize: '240px 240px',
    motif: keycaps, motifSize: 'auto 74%', motifPosition: 'right 5.2rem center', motifOpacity: .3,
    glyph: glyphs.keycap,
  },
  engineering: {
    accent: '#d7e0f2', fill: '#d7e0f2', onFill: '#062130', secondary: '#8cbcff', tint: '#3a6fc4',
    series: ['#d7e0f2', '#5b8fe0'],
    texture: blueprint, textureSize: '120px 120px',
    motif: bearing, motifSize: 'auto 118%', motifPosition: 'right 3rem center', motifOpacity: .5,
    glyph: glyphs.square,
  },
  skillissue: {
    accent: '#faa0b5', fill: '#faa0b5', onFill: '#0b0b0f', secondary: '#c9ced8', tint: '#b0607a',
    /* The game's two team colours: the only saturated hues in its noir palette (validated pair). */
    series: ['#e0525e', '#4a8fe8', '#b9bfcb'],
    texture: noir, textureSize: '200px 200px',
    motif: duoPhones, motifSize: 'auto 112%', motifPosition: 'right 3rem center', motifOpacity: .42,
    glyph: glyphs.crosshair,
  },
};

/* ================================================================================================ For the Realm */

/* game/data/units.json (house traits per hero) and game/data/traits.json (house trait names). Counts agree with
 * docs/AutoBattler-Claude-Handoff.txt: "Elkwood 4, Ursell 4, Calmbrook 3, Leonhart 3, Vossmere 3, Rookwood 2".
 * Vossmere's wording follows the handoff's note on the current Godot implementation (stun, freeze, root). */
function realmHouses() {
  const houses = [
    { name: 'Elkwood', count: 4, trait: 'Many Talents', text: 'More damage for every different class on your board.', heroes: 'Aldric, Baldric, Brynn, Sabine' },
    { name: 'Ursell', count: 4, trait: 'Thick Fur', text: 'The first hits on each Ursell deal 75% less damage.', heroes: 'Bo, Bodhi, Hilda, Liora' },
    { name: 'Calmbrook', count: 3, trait: 'Workshop', text: 'Every few seconds a random Calmbrook gets free mana.', heroes: 'Juniper, Marigold, Wendell' },
    { name: 'Leonhart', count: 3, trait: 'The Crown', text: 'The highest-star Leonhart is crowned; the others guard it.', heroes: 'Laurence, Leopold, Lionel' },
    { name: 'Vossmere', count: 3, trait: 'Opportunist', text: 'Bonus damage to stunned, frozen, rooted or badly hurt targets.', heroes: 'Fry, Helena, Kit' },
    { name: 'Rookwood', count: 2, trait: 'Knowledge Is Power', text: 'Grows stronger each time anyone on the team uses an ability.', heroes: 'Jory, Rowan' },
  ];
  const row = el('div', 'th-banners');
  for (const h of houses) {
    const banner = el('div', 'th-banner');
    const flag = el('div', 'th-banner-flag');
    flag.append(el('span', 'th-banner-initial', h.name[0]));
    const pips = el('span', 'th-banner-pips');
    for (let i = 0; i < h.count; i++) pips.append(el('i'));
    flag.append(pips);
    const text = el('div', 'th-banner-text');
    text.append(el('strong', '', h.name), el('span', 'th-banner-count', `${h.count} heroes`), el('em', '', h.trait), el('span', 'th-banner-rule', h.text));
    banner.append(flag, text);
    tip(banner, `${h.name} · ${h.trait} · ${h.heroes}`);
    row.append(banner);
  }
  return figure('banners', {
    title: 'Six playable houses',
    sub: 'Each house has its own synergy. Pips count the heroes in the house; 19 of the 30 heroes belong to one.',
    summary: 'Six house banners. Elkwood 4 heroes, Many Talents; Ursell 4, Thick Fur; Calmbrook 3, Workshop; Leonhart 3, The Crown; Vossmere 3, Opportunist; Rookwood 2, Knowledge Is Power.',
    source: 'For-The-Realm game/data/units.json and game/data/traits.json; docs/AutoBattler-Claude-Handoff.txt.',
    table: { head: ['House', 'Heroes', 'Synergy', 'Members'], rows: houses.map(h => [h.name, h.count, h.trait, h.heroes]) },
  }, row);
}

/* game/data/units.json: 30 heroes by shop cost (8 / 6 / 7 / 6 / 3); the handoff quotes the same split. */
function realmRoster() {
  const costs = [[1, 8], [2, 6], [3, 7], [4, 6], [5, 3]] as const;
  const body = el('div', 'th-coins');
  for (const [cost, count] of costs) {
    const col = el('div', 'th-coin-col');
    const stack = el('div', 'th-coin-stack');
    for (let i = 0; i < count; i++) stack.append(el('i', 'th-coin'));
    col.append(el('span', 'th-coin-count', String(count)), stack, el('span', 'th-coin-label', `${cost} gold`));
    tip(col, `${count} heroes cost ${cost} gold`);
    body.append(col);
  }
  return figure('coins', {
    title: 'The roster by shop cost',
    sub: 'Thirty heroes, by the gold each costs in the shop.',
    summary: 'Thirty heroes by cost: 8 cost 1 gold, 6 cost 2, 7 cost 3, 6 cost 4 and 3 cost 5.',
    note: 'Adding heroes can dilute shop copies and change how quickly 3-star upgrades arrive, so the handoff adds characters only to fill a specific gap.',
    source: 'For-The-Realm game/data/units.json; docs/AutoBattler-Claude-Handoff.txt (“Roster”).',
    table: { head: ['Cost', 'Heroes'], rows: costs.map(([c, n]) => [`${c} gold`, n]) },
  }, body);
}

/* docs/AutoBattler-Claude-Handoff.txt, "FINAL MATCHUP READOUT": Chapel wins out of 40 per cell, two saved winning
 * runs (11:15 PM, seed 177576826; 9:02 PM, seed 562500358), original and counter formations. */
function realmLedger() {
  const fights = [
    { n: 1, house: 'Vossmere', cells: [40, 24, 37, 16], score: 66.25 },
    { n: 2, house: 'Calmbrook', cells: [34, 18, 33, 16], score: 61.25 },
    { n: 3, house: 'Ursell', cells: [30, 33, 21, 32], score: 66.25 },
    { n: 4, house: 'Elkwood', cells: [38, 21, 32, 20], score: 65.0 },
    { n: 5, house: 'Leonhart', cells: [36, 36, 27, 22], score: 61.25 },
  ];
  const cols = ['11:15 PM run', '9:02 PM run', '11:15 PM run', '9:02 PM run'];
  const grid = el('div', 'th-ledger');
  grid.append(el('span', 'th-ledger-corner'), el('span', 'th-ledger-group', 'Original formations'), el('span', 'th-ledger-group', 'Counter formations'), el('span', 'th-ledger-corner'));
  grid.append(el('span', 'th-ledger-head', 'Chapel fight'));
  for (const c of cols) grid.append(el('span', 'th-ledger-head is-col', c));
  grid.append(el('span', 'th-ledger-head is-col', 'Counter score'));
  for (const f of fights) {
    const label = el('span', 'th-ledger-fight');
    label.append(el('b', 'th-ledger-num', ['I', 'II', 'III', 'IV', 'V'][f.n - 1]), document.createTextNode(f.house));
    grid.append(label);
    f.cells.forEach((v, i) => {
      const cell = el('span', 'th-ledger-cell', `${v}`);
      cell.append(el('small', '', '/40'));
      cell.style.setProperty('--win', `${Math.round(12 + Math.max(0, v - 12) / 28 * 70)}%`);
      tip(cell, `Fight ${f.n} ${f.house} vs ${cols[i]}, ${i < 2 ? 'original' : 'counter'} formation: ${v} of 40 Chapel wins`);
      grid.append(cell);
    });
    grid.append(tip(el('span', 'th-ledger-score', `${+f.score.toFixed(2)}%`), `Fight ${f.n}: ${f.score}% Chapel wins against the counter formations`));
  }
  const total = el('div', 'th-ledger-total');
  total.append(el('span', '', 'All five fights'), el('b', '', '310 / 400 · 77.5%'), el('span', 'th-ledger-arrow', '→'), el('b', '', '256 / 400 · 64%'));
  const body = el('div'); body.append(grid, total);
  return figure('ledger', {
    title: 'Chapel wins, fight by fight',
    sub: 'Each cell counts Chapel wins in 40 fights against one saved winning run. Counter formations reposition those same boards.',
    summary: 'Ledger of five Chapel fights against two saved winning runs. Against original formations the Chapel won 310 of 400 fights (77.5%); against counter formations 256 of 400 (64%). Counter scores: Vossmere 66.25%, Calmbrook 61.25%, Ursell 66.25%, Elkwood 65%, Leonhart 61.25%.',
    note: 'Chapel wins, not player wins, and per fight rather than a chance of clearing a run. Two winning runs are a narrow benchmark; the draft goal is about two-thirds Chapel wins against repositioned strong boards.',
    source: 'For-The-Realm docs/AutoBattler-Claude-Handoff.txt (“Final matchup readout”, December 4, 2026).',
    table: { head: ['Fight', 'Original · 11:15 PM', 'Original · 9:02 PM', 'Counter · 11:15 PM', 'Counter · 9:02 PM', 'Counter score'],
      rows: [...fights.map(f => [`${f.n} ${f.house}`, ...f.cells.map(v => `${v}/40`), `${f.score}%`]), ['All five', '310/400 (77.5%)', '', '256/400 (64%)', '', '']] },
  }, body);
}

/* ================================================================================================ King of the Court */

/* HANDOFF.md, "Arcade half court · 2026-12-17" (the current rules; the card quotes the same 14-second clock). */
function kotcRules() {
  const tiles = [
    { big: '11', small: 'First to 11', tipText: 'Game to 11' },
    { big: '1 · 2', small: 'Ones and twos', tipText: 'Baskets count one or two' },
    { big: '14', small: 'Seconds per new possession', tipText: 'A new possession gets 14 seconds' },
    { big: '10', small: 'Seconds after an offensive board off the rim', tipText: 'Offensive rebounds after rim contact reset the clock to 10' },
  ];
  const board = el('div', 'th-score');
  const top = el('div', 'th-score-top');
  for (const t of tiles) {
    const tile = el('div', 'th-score-tile');
    tile.append(el('b', '', t.big), el('span', '', t.small));
    top.append(tip(tile, t.tipText));
  }
  const rules = el('ul', 'th-score-rules');
  for (const r of ['Clear the arc only after a defensive rebound off the rim', 'Airballs and steals can go straight back up', 'No fouls, three seconds, goaltending or out-of-bounds turnovers'])
    rules.append(el('li', '', r));
  board.append(top, rules);
  return figure('score', {
    title: 'Arcade half-court rules',
    sub: 'The current scrimmage rules, kept short so a possession stays quick.',
    summary: 'Rules scoreboard: first to 11 with ones and twos; 14 seconds per new possession; 10 seconds after an offensive rebound off the rim; clear the arc only after a defensive rebound off the rim; no fouls, three seconds, goaltending or out-of-bounds turnovers.',
    source: 'King-Of-The-Court development/HANDOFF.md (“Arcade half court · 2026-12-17”).',
    table: { head: ['Rule', 'Value'], rows: [['Game to', '11'], ['Scoring', 'Ones and twos'], ['New possession', '14 s'], ['After an offensive rebound off the rim', '10 s'], ['Clearing', 'Only after a defensive rebound off the rim'], ['Not called', 'Fouls, three seconds, goaltending, out of bounds']] },
  }, board);
}

/* HANDOFF.md: the automated Godot checks named for the scrimmage builds, each with the latest number recorded for it.
 * "Spacing and continuous movement" (full_games.gd scores), "Continuous comic rig and flexible jersey" (river_test),
 * "Pivot and pickup drawings" (pace_drill, pickup.gd), "Contact, braking and landing pass" (dunk clearance) and
 * "Arcade half court · 2026-12-17" (scrimmage_test and half_rules coverage) and "2026-12-17 · Half-court rules and harder
 * defense" (both passed, rendered). */
function kotcChecks() {
  const checks = [
    { script: 'full_games.gd', what: 'Three scripted full games against the AI', result: '6–11 · 9–11 · 3–11', section: 'Spacing and continuous movement' },
    { script: 'scrimmage_test · half_rules', what: 'Open shot, teammate contest, rim clears, late blocks, steal recovery, soft boundaries', result: 'Passed, rendered', section: 'Arcade half court · 2026-12-17; 2026-12-17 · Half-court rules and harder defense' },
    { script: 'pace_drill.gd', what: '300-tick ball-movement drill', result: '68 poses · RMS 0.0660', section: 'Pivot and pickup drawings' },
    { script: 'river_test.gd', what: 'Support targets, shoulder axis and collar height', result: '0 drift in 90 locked samples', section: 'Continuous comic rig and flexible jersey' },
    { script: 'dunk_clearance', what: '15 approach and rate combinations at the rim', result: 'Min. clearance 0.0824', section: 'Contact, braking and landing pass' },
    { script: 'pickup.gd', what: 'Six pickup paths, both sides of the body', result: 'Gather step ≤ 0.35 units', section: 'Pivot and pickup drawings' },
  ];
  const log = el('div', 'th-testlog');
  for (const c of checks) {
    const row = el('div', 'th-testlog-row');
    row.append(el('code', 'th-testlog-script', c.script), el('span', 'th-testlog-what', c.what), el('b', 'th-testlog-result', c.result));
    log.append(tip(row, `${c.script}: ${c.result} (HANDOFF.md, “${c.section}”)`));
  }
  return figure('testlog', {
    title: 'What the automated checks measure',
    sub: 'Headless Godot scripts with scripted or synthetic input; each row shows the latest number the development log records.',
    summary: 'Six automated Godot checks: three scripted full games ended 6–11, 9–11 and 3–11; scrimmage_test and half_rules passed; the 300-tick pace drill used 68 poses with ball velocity change RMS 0.0660; river_test found zero anchor drift in 90 locked samples; the dunk test found minimum clearance 0.0824 over 15 combinations; pickup.gd caps the gather step at 0.35 units.',
    note: 'These checks measure movement and rules, not how the game feels: physical controller feel and human difficulty are still untested.',
    source: 'King-Of-The-Court development/HANDOFF.md (sections named in “Show the numbers”).',
    table: { head: ['Check', 'What it covers', 'Latest recorded result', 'HANDOFF.md section'], rows: checks.map(c => [c.script, c.what, c.result, c.section]) },
  }, log);
}

/* HANDOFF.md, "Spacing and continuous movement": ATTACK and DEFEND ticks with at least three other bodies within
 * 2.5 units of the ball handler, previous build f3e57b0 vs the spacing build, three scripted games each. */
function kotcSpacing() {
  const rows = [
    { team: 'Blue', before: [3458, 13954], after: [1345, 15305] },
    { team: 'Red', before: [1555, 11212], after: [1126, 16309] },
  ];
  const pct = (p: number[]) => p[0] / p[1] * 100;
  const max = 40;
  const plot = el('div', 'th-crowd');
  const axis = el('div', 'th-crowd-axis');
  for (const t of [0, 10, 20, 30, 40]) { const tick = el('span', 'th-tick', `${t}%`); tick.style.left = `${t / max * 100}%`; axis.append(tick); }
  plot.append(el('span'), axis);
  for (const r of rows) {
    plot.append(el('span', 'th-crowd-team', r.team));
    const bars = el('div', 'th-crowd-bars');
    for (const [key, label] of [['before', 'Before'], ['after', 'After']] as const) {
      const value = pct(r[key]);
      const bar = el('div', `th-crowd-bar is-${key}`);
      const fill = el('span', 'th-crowd-fill'); fill.style.width = `${value / max * 100}%`;
      bar.append(fill, el('span', 'th-crowd-label', `${label} · ${value.toFixed(1)}%`));
      tip(bar, `${r.team}, ${label.toLowerCase()}: ${r[key][0].toLocaleString('en-US')} of ${r[key][1].toLocaleString('en-US')} ticks (${value.toFixed(1)}%)`);
      bars.append(bar);
    }
    plot.append(bars);
  }
  return figure('crowd', {
    title: 'Less crowding around the ball handler',
    sub: 'Share of attack and defense ticks with at least three other players within 2.5 units of the ball handler, three scripted games per build.',
    summary: 'Before and after the spacing pass. Blue: 24.8% of ticks crowded before, 8.8% after. Red: 13.9% before, 6.9% after.',
    note: 'Measured in scripted games against the previous build. It counts spacing, not sprite quality, difficulty or win rates.',
    source: 'King-Of-The-Court development/HANDOFF.md (“Spacing and continuous movement”).',
    table: { head: ['Team', 'Before (crowded / ticks)', 'After (crowded / ticks)'], rows: rows.map(r => [r.team, `${r.before[0]} / ${r.before[1]} (${pct(r.before).toFixed(1)}%)`, `${r.after[0]} / ${r.after[1]} (${pct(r.after).toFixed(1)}%)`]) },
  }, plot);
}

/* ================================================================================================ Pluto12 Macropad */

/* firmware/keymap.c (LAYOUT row by row) and README.md "Intended layout". */
const padKeys = [
  { n: 0, action: 'Volume', code: 'Encoder', script: false, knob: true },
  { n: 1, action: 'Play / pause', code: 'KC_MPLY', script: false },
  { n: 2, action: 'Next track', code: 'KC_MNXT', script: false },
  { n: 3, action: 'Mute', code: 'KC_MUTE', script: false },
  { n: 4, action: 'Spotify', code: 'F13', script: true },
  { n: 5, action: 'Run notebook cell', code: 'Ctrl+Enter', script: false },
  { n: 6, action: 'Alt + Tab', code: 'Alt+Tab', script: false },
  { n: 7, action: 'Discord', code: 'F14', script: true },
  { n: 8, action: 'Copy', code: 'Ctrl+C', script: false },
  { n: 9, action: 'Paste', code: 'Ctrl+V', script: false },
  { n: 10, action: 'Select all', code: 'Ctrl+A', script: false },
  { n: 11, action: 'Krillion', code: 'F15', script: true },
];
function padKeymap() {
  const plate = el('div', 'th-pad');
  for (const k of padKeys) {
    const key = el('div', `th-cap${k.knob ? ' is-knob' : ''}${k.script ? ' is-script' : ''}`);
    if (!k.knob) key.append(el('span', 'th-cap-num', String(k.n)));
    key.append(el('strong', 'th-cap-action', k.action), el('code', 'th-cap-code', k.code));
    tip(key, k.knob ? 'Knob: turn right to raise the volume; the press is unused' : `Button ${k.n}: ${k.action} (${k.code})${k.script ? ', opened by the Windows script' : ''}`);
    plate.append(key);
  }
  const legend = el('div', 'th-legend');
  legend.append(legendKey('th-key--pad', 'Programmed into the pad'), legendKey('th-key--script', 'Sends F13–F15 for the Windows script'));
  const body = el('div'); body.append(plate, legend);
  return figure('pad', {
    title: 'The key map',
    sub: 'Four columns by three rows, numbered left to right and top to bottom. The knob takes the first top-row position.',
    summary: 'Keycap grid. Top row: volume knob, 1 play/pause, 2 next track, 3 mute. Middle: 4 Spotify (F13), 5 run notebook cell (Ctrl+Enter), 6 Alt+Tab, 7 Discord (F14). Bottom: 8 copy, 9 paste, 10 select all, 11 Krillion (F15). Buttons 4, 7 and 11 need the Windows script.',
    note: 'This is the intended layout. The physical button order has not been confirmed on the pad yet.',
    source: 'pluto12-macropad firmware/keymap.c and README.md (“Intended layout”).',
    table: { head: ['Button', 'Action', 'Sends', 'Needs the script'], rows: padKeys.map(k => [k.knob ? 'Knob' : k.n, k.action, k.code, k.script ? 'Yes' : 'No']) },
  }, body);
}

/* README.md "Windows launch buttons" and windows/macropad.ahk (OpenApp: Start Menu shortcut first, else the web app). */
function padPaths() {
  const lane = (title: string, steps: string[], cls: string) => {
    const row = el('div', `th-trace ${cls}`);
    row.append(el('span', 'th-trace-title', title));
    const path = el('ol', 'th-trace-steps');
    for (const s of steps) path.append(el('li', '', s));
    row.append(path);
    return row;
  };
  const body = el('div', 'th-traces');
  body.append(
    lane('Media, editing and the knob', ['Key press', 'QMK keymap on the pad', 'Windows receives the shortcut'], 'is-pad'),
    lane('Buttons 4 and 7', ['F13 or F14', 'macropad.ahk', 'Start Menu shortcut for Spotify or Discord', 'Web version if none is found'], 'is-script'),
    lane('Button 11', ['F15', 'macropad.ahk', 'Opens krillion.io'], 'is-script'),
  );
  return figure('traces', {
    title: 'Where each action runs',
    sub: 'Media and editing keys work on any computer. The launchers need the AutoHotkey script running on Windows.',
    summary: 'Three signal paths. Media, editing and the knob go straight from the QMK keymap to the computer. Buttons 4 and 7 send F13 and F14 to macropad.ahk, which opens a Start Menu shortcut for Spotify or Discord, or the web version. Button 11 sends F15, which opens Krillion.',
    source: 'pluto12-macropad README.md (“Windows launch buttons”) and windows/macropad.ahk.',
    table: { head: ['Keys', 'Path'], rows: [['Media, editing, knob', 'QMK keymap → shortcut'], ['4, 7', 'F13 / F14 → macropad.ahk → Start Menu shortcut, else web'], ['11', 'F15 → macropad.ahk → krillion.io']] },
  }, body);
}

/* README.md "Verification checklist": five items, none ticked. */
function padChecklist() {
  const items = [
    'Right turn raises the volume; left turn lowers it.',
    'Buttons 1–3 control playback, next track and mute.',
    'Buttons 5, 6 and 8–10 work in their intended apps.',
    'With the script running, 4 opens Spotify, 7 Discord and 11 Krillion.',
    'If actions land on other buttons, update LAYOUT(...) from the physical matrix order.',
  ];
  const list = el('ul', 'th-checks');
  for (const item of items) { const li = el('li', '', item); li.prepend(el('i', 'th-check-box')); list.append(li); }
  return figure('checks', {
    title: 'Verification checklist: 0 of 5 ticked',
    sub: 'The keymap compiles; these hardware checks are still open.',
    summary: 'A five-item hardware verification checklist with no items ticked: volume direction, buttons 1–3, buttons 5, 6 and 8–10, the launcher keys, and the physical matrix order.',
    source: 'pluto12-macropad README.md (“Verification checklist”).',
    table: { head: ['Check', 'Status'], rows: items.map(i => [i, 'Not ticked']) },
  }, list);
}

/* ================================================================================================ Engineering Portfolio */

/* No repository: from the card itself (src/project-content.ts, `engineering.data`). */
function engTimeline() {
  const start = 2023, end = 2025.5;
  const x = (y: number, m: number) => ((y + (m - 1) / 12) - start) / (end - start) * 100;
  const roles = [
    { name: 'ASME Design Team', role: 'Team Lead for Chassis', from: [2023, 1], to: [2025, 5], label: 'Jan 2023 – May 2025' },
    { name: 'Made By Design Lab', role: 'Multi-material 3D printing', from: [2023, 8], to: [2025, 5], label: 'Aug 2023 – May 2025' },
  ];
  const plot = el('div', 'th-dims');
  const axis = el('div', 'th-dims-axis');
  for (const y of [2023, 2024, 2025]) { const t = el('span', 'th-tick', String(y)); t.style.left = `${x(y, 1)}%`; axis.append(t); }
  for (const r of roles) {
    const row = el('div', 'th-dims-row');
    const label = el('div', 'th-dims-label'); label.append(el('strong', '', r.name), el('span', '', r.role));
    const track = el('div', 'th-dims-track');
    const line = el('span', 'th-dims-line');
    line.style.left = `${x(r.from[0], r.from[1])}%`; line.style.width = `${x(r.to[0], r.to[1]) - x(r.from[0], r.from[1])}%`;
    line.append(el('span', 'th-dims-text', r.label));
    track.append(line);
    tip(row, `${r.name} · ${r.role} · ${r.label}`);
    row.append(label, track);
    plot.append(row);
  }
  const shell = el('div'); shell.append(plot, axis);
  return figure('dims', {
    title: 'Related experience, dimensioned',
    summary: 'Timeline: ASME Design Team, Team Lead for Chassis, January 2023 to May 2025; Made By Design Lab, multi-material 3D printing, August 2023 to May 2025.',
    source: 'Engineering Portfolio card (no public repository).',
    table: { head: ['Group', 'Role', 'Dates'], rows: roles.map(r => [r.name, r.role, r.label]) },
  }, shell);
}

/* No repository: the card's own list of works (src/project-content.ts, `engineeringWorks`). */
function engSheets() {
  const works: [string, string][] = [
    ['Project TARMO', 'RC car chassis'], ['Formula SAE nose cone', ''], ['Ball bearing', 'CAD model'], ['Carabiner', '3D printed'],
    ['Zen Garden table', ''], ['Functional geared clock', ''], ['Tolerance-testing mechanism', ''], ['Multi-material 3D printing', 'Experiments'],
  ];
  const grid = el('div', 'th-sheets');
  works.forEach(([title, sub], i) => {
    const sheet = el('div', 'th-sheet');
    const block = el('div', 'th-sheet-block');
    block.append(el('span', 'th-sheet-no', `No. ${String(i + 1).padStart(2, '0')}`), el('strong', '', title));
    if (sub) block.append(el('span', 'th-sheet-sub', sub));
    sheet.append(block);
    grid.append(sheet);
  });
  return figure('sheets', {
    title: 'Eight works, one drawing set',
    sub: 'CAD and fabrication projects from the collection.',
    summary: 'Eight title blocks: Project TARMO RC car chassis, Formula SAE nose cone, ball bearing CAD model, 3D-printed carabiner, Zen Garden table, functional geared clock, tolerance-testing mechanism, and multi-material 3D-printing experiments.',
    source: 'Engineering Portfolio card (no public repository).',
    table: { head: ['No.', 'Work'], rows: works.map(([t, s], i) => [String(i + 1).padStart(2, '0'), s ? `${t} · ${s}` : t]) },
  }, grid);
}

/* ================================================================================================ Skill Issue */

/* CONTRIBUTIONS.md §1 "The Duo: one body, two players" and README.md control table. */
function skillDuo() {
  const phone = (role: string, does: string, controls: string, cls: string) => {
    const card = el('div', `th-duo-phone ${cls}`);
    card.append(el('span', 'th-duo-kicker', 'Phone'), el('strong', '', role), el('span', 'th-duo-does', does), el('span', 'th-duo-controls', controls));
    return card;
  };
  const body = el('div', 'th-duo');
  const phones = el('div', 'th-duo-phones');
  phones.append(
    phone('Runner', 'Drives the legs', 'Tilt to move · twist to sprint · flick to jump or crouch', 'is-runner'),
    phone('Gunner', 'Turns the torso and head; the camera follows the head', 'Turn to aim · fire, aim, reload, switch', 'is-gunner'),
  );
  const relay = el('div', 'th-duo-relay', 'Motion streams through the relay (teammates’ work)');
  const core = el('div', 'th-duo-body');
  core.append(el('strong', '', 'One Duo body'), el('span', '', 'Movement · Aim · Weapons · Health · Team · Hitboxes'), el('span', 'th-duo-shared', 'One health bar · one score'));
  const ctrl = el('div', 'th-duo-ctrl', 'Swappable controllers: two phones, a keyboard or a test bot produce the same input');
  body.append(phones, relay, core, ctrl);
  return figure('duo', {
    title: 'Two phones, one body',
    sub: 'Components plus swappable controllers, so the body never knows who is driving it.',
    summary: 'Diagram: the Runner phone drives the legs and the Gunner phone turns the torso and head. Motion goes through the relay, built by teammates, into one Duo body made of movement, aim, weapons, health, team and hitbox components, with one shared health bar and score. Phones, a keyboard or a test bot can drive it through the same input.',
    source: 'SkillIssue CONTRIBUTIONS.md (“The Duo: one body, two players”) and README.md (controls).',
    table: { head: ['Part', 'Role'], rows: [['Runner phone', 'Legs: tilt, twist, flick'], ['Gunner phone', 'Torso and head: turn to aim; fire, aim, reload, switch'], ['Relay', 'Teammates’ work'], ['Duo body', 'Movement, aim, weapons, health, team, hitboxes'], ['Controllers', 'Phone, keyboard or test bot']] },
  }, body);
}

/* apps/game/data/weapons/{pistol,shotgun,sniper}.tres (spread_degrees, scoped_spread_degrees, moving_spread_add,
 * airborne_spread_add); unset values use the defaults in weapon_data.gd. */
function skillSpread() {
  const guns = [
    { name: 'Pistol', still: 0.6, move: 1.5, air: 4.0, stats: '22 damage · 12 rounds' },
    { name: 'Shotgun', still: 6.0, move: 1.0, air: 2.0, stats: '9 pellets × 11 · 6 rounds' },
    { name: 'Sniper, scoped', still: 0.0, move: 6.0, air: 10.0, stats: '90 damage · 5 rounds · ×2 headshot' },
    { name: 'Sniper, unscoped', still: 3.0, move: 6.0, air: 10.0, stats: '' },
  ];
  const max = 14;
  const x = (v: number) => `${v / max * 100}%`;
  const plot = el('div', 'th-forest th-spread');
  const axis = el('div', 'th-forest-row th-forest-axis');
  const ticks = el('span', 'th-forest-track');
  for (const t of [0, 4, 8, 12]) { const tick = el('span', 'th-tick', `${t}°`); tick.style.left = x(t); ticks.append(tick); }
  axis.append(el('span', 'th-forest-label', ''), ticks, el('span', 'th-forest-value', ''));
  plot.append(axis);
  for (const g of guns) {
    const row = el('div', 'th-forest-row');
    const track = el('span', 'th-forest-track');
    const span = el('span', 'th-ci'); span.style.left = x(g.still); span.style.width = `${(g.still + g.air - g.still) / max * 100}%`;
    track.append(span);
    for (const [cls, v] of [['still', g.still], ['move', g.still + g.move], ['air', g.still + g.air]] as const) {
      const mark = el('span', `th-mark is-${cls}`); mark.style.left = x(v); track.append(mark);
    }
    tip(row, `${g.name}: ${g.still.toFixed(1)}° standing still, ${(g.still + g.move).toFixed(1)}° at full walking speed, ${(g.still + g.air).toFixed(1)}° airborne`);
    const label = el('span', 'th-forest-label', g.name);
    row.append(label, track, el('span', 'th-forest-value', `${+g.still.toFixed(1)}–${+(g.still + g.air).toFixed(1)}°`));
    plot.append(row);
  }
  const legend = el('div', 'th-legend');
  legend.append(legendKey('th-key--still', 'Standing still'), legendKey('th-key--move', 'Walking at full speed'), legendKey('th-key--air', 'Airborne'));
  const body = el('div'); body.append(plot, legend);
  return figure('spread', {
    title: 'Why the Gunner tells the Runner to stop',
    sub: 'Spread cone half-angle in degrees for each gun. Only a scoped sniper standing still is perfectly accurate.',
    summary: 'Dot plot of spread by gun. Pistol 0.6° still, 2.1° walking, 4.6° airborne. Shotgun 6°, 7°, 8°. Scoped sniper 0°, 6°, 10°. Unscoped sniper 3°, 9°, 13°.',
    note: 'Movement and air add to the base spread; shot bloom and crouching also change it in play. The scope replaces the base spread but movement still adds.',
    source: 'SkillIssue apps/game/data/weapons/*.tres and weapon_data.gd defaults.',
    table: { head: ['Gun', 'Still', 'Walking (full speed)', 'Airborne', 'Other stats'], rows: guns.map(g => [g.name, `${g.still.toFixed(1)}°`, `${(g.still + g.move).toFixed(1)}°`, `${(g.still + g.air).toFixed(1)}°`, g.stats || '—']) },
  }, body);
}

/* CONTRIBUTIONS.md "Pull requests" (merge times, October 2026). */
function skillTimeline() {
  const events = [
    { t: [24, 19, 1], id: '#1', what: 'Duo player, components, controllers, split-screen test scene' },
    { t: [25, 0, 58], id: '#6', what: 'Hitboxes, spread, gun trails, F3 debug view' },
    { t: [25, 3, 29], id: '#7', what: 'Pickups, gun models, scope; low-poly raccoon (with commit 5541944 at 03:06)' },
    { t: [25, 5, 5], id: '9fae05f', what: 'The Pit, spawn protection, hat pop and death split' },
    { t: [25, 9, 16], id: '#8', what: 'Noir theme for the game' },
    { t: [25, 10, 0], id: '#9', what: 'Noir theme for the phone app' },
    { t: [25, 11, 5], id: '#10', what: 'Homepage serves the poster design' },
    { t: [25, 11, 18], id: '#11', what: 'Standings section removed' },
  ];
  const t0 = 18, span = 18; // Saturday 18:00 to Sunday 12:00
  const hours = (d: number, h: number, m: number) => (d - 24) * 24 + h + m / 60 - t0;
  const strip = el('div', 'th-reel');
  const track = el('div', 'th-reel-track');
  for (const [label, hh] of [['Sat 18:00', 0], ['00:00', 6], ['06:00', 12], ['Sun 12:00', 18]] as const) {
    const tick = el('span', 'th-tick', label); tick.style.left = `${hh / span * 100}%`; track.append(tick);
  }
  events.forEach((e, i) => {
    const pos = hours(e.t[0], e.t[1], e.t[2]) / span * 100;
    const tier = [0, 1, 0, 1, 0, 1, 2, 0][i]; // staggered so the Sunday-morning cluster never overlaps
    const mark = el('span', `th-reel-mark is-tier${tier}`, e.id);
    mark.style.left = `${pos}%`;
    const time = `${e.t[0] === 24 ? 'Sat' : 'Sun'} ${String(e.t[1]).padStart(2, '0')}:${String(e.t[2]).padStart(2, '0')}`;
    tip(mark, `${e.id} · ${time} · ${e.what}`);
    track.append(mark);
  });
  strip.append(track);
  return figure('reel', {
    title: 'My merges over the weekend',
    sub: 'Seven merged pull requests and two direct commits, Saturday evening to Sunday noon.',
    summary: 'Timeline of merges: #1 Saturday 19:01; #6 Sunday 00:58; #7 03:29; commit 9fae05f 05:05; #8 09:16; #9 10:00; #10 11:05; #11 11:18.',
    source: 'SkillIssue CONTRIBUTIONS.md (“Pull requests”).',
    table: { head: ['Merge', 'Time (Oct 2026)', 'What'], rows: events.map(e => [e.id, `${e.t[0] === 24 ? 'Sat 24' : 'Sun 25'}, ${String(e.t[1]).padStart(2, '0')}:${String(e.t[2]).padStart(2, '0')}`, e.what]) },
  }, strip);
}

export const figures: Record<string, Partial<Record<FigureSlot, () => HTMLElement>>> = {
  /* For the Realm keeps Gawain's sprite gallery as its Overview lead (no `evidence` override). */
  game: { scope: realmHouses, method: realmRoster, resultsAfter: realmLedger },
  /* King of the Court keeps its in-game screenshots as the lead and Results images. */
  kotc: { scope: kotcRules, method: kotcChecks, resultsAfter: kotcSpacing },
  /* The key map leads the Overview (it replaces the README key list there); Results gets the open checklist. */
  macropad: { evidence: padKeymap, method: padPaths, results: padChecklist },
  /* The title blocks replace the plain list of works in both places it appeared. */
  engineering: { evidence: engSheets, scope: engTimeline, results: engSheets },
  /* The Duo diagram leads the Overview (the plain phone-to-screen steps repeated "How it works" there and on Results). */
  skillissue: { evidence: skillDuo, scope: skillTimeline, results: skillSpread },
};
