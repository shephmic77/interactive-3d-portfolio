/* Card themes, batch B (themes round 1 rollout, 2026-12-23): Basketball RAG Assistant, DS 310 Kaggle regression,
 * DS 310 stock classification, Online Purchase Prediction, Spotify Playlist Curator, Letterboxd Analyzer and
 * AI Safety Transparency.
 *
 * Same system as the three approved themes (FutWAR, GAS, Singapore): a theme only supplies colour, a faint texture,
 * a header motif, a heading glyph and figure colours; the card skeleton never changes. Every figure number is copied
 * from the project's own repository, and the comment above each figure names the file (also in its Source line).
 *
 * Hues (one per card, re-picked in the merge QA as one plan across all 21 cards; every pair of accents is at least
 * CIEDE2000 13.7 apart): Kaggle brand blue, market jade, Purchase periwinkle, Spotify green, Letterboxd green (its brand
 * green, lightened), RAG terminal cyan, AI Safety warm paper (a neutral "document" theme).
 * Contrast on the glass (#0a2d40): every accent >= 5.1:1, every onFill on its fill >= 5.9:1 (theme-tools/contrast.py).
 * Chart palettes were run through the dataviz validator; marks are always direct-labelled. The stock card's green/red
 * pair is below the CVD floor on its own, so direction is also shown by ▲/▼, the sign and the side of the zero line.
 */
import type { ProjectTheme } from '../project-themes';
import type { FigureSlot } from '../project-figures';

const svg = (markup: string) => `url("data:image/svg+xml,${encodeURIComponent(markup.replace(/\s+/g, ' ').trim())}")`;

/* ================================================================================================ Textures & motifs */

/* Kaggle: leaderboard rows, and a podium with the winner's block in front. */
const leaderboardRows = svg(`<svg xmlns="http://www.w3.org/2000/svg" width="400" height="96" fill="none">
  <rect y="0" width="400" height="48" fill="#0cb9f3" fill-opacity=".018"/><path d="M0 47.5H400" stroke="#0cb9f3" stroke-opacity=".04"/>
</svg>`);
const podium = svg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 260 130">
  <g fill="#0cb9f3"><rect x="96" y="44" width="68" height="86" rx="3" fill-opacity=".34"/></g>
  <g fill="#b9c6cf"><rect x="26" y="70" width="68" height="60" rx="3" fill-opacity=".2"/></g>
  <g fill="#d6935a"><rect x="166" y="88" width="68" height="42" rx="3" fill-opacity=".2"/></g>
  <g font-family="Georgia, serif" font-weight="700" text-anchor="middle" fill="#0a2d40" fill-opacity=".75">
    <text x="130" y="96" font-size="34">1</text><text x="60" y="112" font-size="24">2</text><text x="200" y="120" font-size="20">3</text></g>
  <path d="M130 8l4.6 9.4 10.4 1.5-7.5 7.3 1.8 10.3-9.3-4.9-9.3 4.9 1.8-10.3-7.5-7.3 10.4-1.5Z" fill="#0cb9f3" fill-opacity=".55"/>
</svg>`);

/* Stock: ticker candlesticks, and a rising price line with candles. */
const candles = svg(`<svg xmlns="http://www.w3.org/2000/svg" width="240" height="180" fill="none" stroke-opacity=".05">
  <g stroke="#18b080"><path d="M30 40V96M70 70V130M150 20V70M190 110V160"/></g>
  <g fill="#18b080" fill-opacity=".03"><rect x="26" y="52" width="8" height="30"/><rect x="146" y="30" width="8" height="26"/></g>
  <g stroke="#ff7aa8"><path d="M110 50V110M220 30V80"/></g>
  <g fill="#ff7aa8" fill-opacity=".025"><rect x="66" y="84" width="8" height="30"/><rect x="106" y="62" width="8" height="30"/><rect x="186" y="122" width="8" height="24"/><rect x="216" y="40" width="8" height="26"/></g>
</svg>`);
const ticker = svg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 120" fill="none">
  <g stroke="#2cc492" stroke-opacity=".22" stroke-width="1"><path d="M0 100H300M0 70H300M0 40H300" stroke-dasharray="2 6"/></g>
  <g stroke-width="2"><path d="M40 70V100M100 58V92M160 64V96M220 34V66M260 20V50" stroke="#2cc492" stroke-opacity=".4"/><path d="M130 52V84M190 44V78" stroke="#ff7aa8" stroke-opacity=".35"/></g>
  <g fill="#2cc492" fill-opacity=".3"><rect x="35" y="78" width="10" height="16"/><rect x="95" y="64" width="10" height="20"/><rect x="155" y="70" width="10" height="18"/><rect x="215" y="40" width="10" height="18"/><rect x="255" y="26" width="10" height="16"/></g>
  <g fill="#ff7aa8" fill-opacity=".26"><rect x="125" y="58" width="10" height="16"/><rect x="185" y="50" width="10" height="18"/></g>
  <path d="M10 104L70 86 130 74 190 66 250 32 290 16" stroke="#2cc492" stroke-opacity=".55" stroke-width="2.2"/>
  <path d="M276 12l16 2-8 14" stroke="#2cc492" stroke-opacity=".55" stroke-width="2.2" stroke-linejoin="round"/>
</svg>`);

/* Purchase: a receipt grid with a perforated tear line, and a cart at the end of a dotted path. */
const receiptGrid = svg(`<svg xmlns="http://www.w3.org/2000/svg" width="168" height="168" fill="none">
  <g fill="#cfd5ff" fill-opacity=".07"><circle cx="12" cy="12" r="1"/><circle cx="54" cy="12" r="1"/><circle cx="96" cy="12" r="1"/><circle cx="138" cy="12" r="1"/>
  <circle cx="12" cy="54" r="1"/><circle cx="54" cy="54" r="1"/><circle cx="96" cy="54" r="1"/><circle cx="138" cy="54" r="1"/>
  <circle cx="12" cy="96" r="1"/><circle cx="54" cy="96" r="1"/><circle cx="96" cy="96" r="1"/><circle cx="138" cy="96" r="1"/>
  <circle cx="12" cy="138" r="1"/><circle cx="54" cy="138" r="1"/><circle cx="96" cy="138" r="1"/><circle cx="138" cy="138" r="1"/></g>
  <path d="M0 160H168" stroke="#cfd5ff" stroke-opacity=".04" stroke-dasharray="4 5"/>
</svg>`);
const cartPath = svg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 280 120" fill="none">
  <path d="M8 96C50 96 60 40 104 44s56 50 96 30" stroke="#a8b2fb" stroke-opacity=".38" stroke-width="2" stroke-dasharray="1 7" stroke-linecap="round"/>
  <g fill="#a8b2fb" fill-opacity=".4"><circle cx="8" cy="96" r="3"/><circle cx="104" cy="44" r="3"/></g>
  <g stroke="#cfd5ff" stroke-opacity=".5" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">
    <path d="M206 34h12l12 46h40l8-32h-54"/><path d="M226 64h48"/></g>
  <g fill="#cfd5ff" fill-opacity=".5"><circle cx="236" cy="94" r="6"/><circle cx="266" cy="94" r="6"/></g>
  <g fill="#f0d070" fill-opacity=".5"><rect x="238" y="30" width="12" height="14" rx="2"/><rect x="254" y="24" width="12" height="20" rx="2"/></g>
</svg>`);

/* Spotify: a faint waveform, and a stack of playlist cards. */
const waveform = svg(`<svg xmlns="http://www.w3.org/2000/svg" width="360" height="120" fill="#b9e59a" fill-opacity=".03">
  <rect x="4" y="52" width="4" height="16" rx="2"/><rect x="14" y="44" width="4" height="32" rx="2"/><rect x="24" y="36" width="4" height="48" rx="2"/><rect x="34" y="48" width="4" height="24" rx="2"/>
  <rect x="44" y="30" width="4" height="60" rx="2"/><rect x="54" y="42" width="4" height="36" rx="2"/><rect x="64" y="54" width="4" height="12" rx="2"/><rect x="74" y="40" width="4" height="40" rx="2"/>
  <rect x="84" y="26" width="4" height="68" rx="2"/><rect x="94" y="38" width="4" height="44" rx="2"/><rect x="104" y="50" width="4" height="20" rx="2"/><rect x="114" y="46" width="4" height="28" rx="2"/>
  <rect x="184" y="48" width="4" height="24" rx="2"/><rect x="194" y="34" width="4" height="52" rx="2"/><rect x="204" y="44" width="4" height="32" rx="2"/><rect x="214" y="28" width="4" height="64" rx="2"/>
  <rect x="224" y="40" width="4" height="40" rx="2"/><rect x="234" y="52" width="4" height="16" rx="2"/><rect x="244" y="36" width="4" height="48" rx="2"/><rect x="254" y="46" width="4" height="28" rx="2"/>
</svg>`);
const playlistStack = svg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 220 130" fill="none">
  <rect x="64" y="10" width="140" height="84" rx="10" fill="#7bc443" fill-opacity=".07" stroke="#7bc443" stroke-opacity=".18"/>
  <rect x="50" y="24" width="140" height="84" rx="10" fill="#0a2d40" fill-opacity=".5" stroke="#7bc443" stroke-opacity=".24"/>
  <rect x="36" y="38" width="140" height="84" rx="10" fill="#0a2d40" fill-opacity=".6" stroke="#7bc443" stroke-opacity=".38"/>
  <circle cx="64" cy="66" r="14" fill="#7bc443" fill-opacity=".45"/><path d="M60 59v14l11-7Z" fill="#0a2d40" fill-opacity=".8"/>
  <g stroke="#d6efc4" stroke-opacity=".32" stroke-width="3" stroke-linecap="round"><path d="M90 60h66M90 72h44M52 98h104M52 110h76"/></g>
</svg>`);

/* Letterboxd: film-strip perforations, and a strip of frames under a five-star row. */
const filmPerf = svg(`<svg xmlns="http://www.w3.org/2000/svg" width="144" height="200" fill="#b8f5d2" fill-opacity=".022">
  <rect x="6" y="6" width="14" height="10" rx="2"/><rect x="42" y="6" width="14" height="10" rx="2"/><rect x="78" y="6" width="14" height="10" rx="2"/><rect x="114" y="6" width="14" height="10" rx="2"/>
  <rect x="6" y="184" width="14" height="10" rx="2"/><rect x="42" y="184" width="14" height="10" rx="2"/><rect x="78" y="184" width="14" height="10" rx="2"/><rect x="114" y="184" width="14" height="10" rx="2"/>
</svg>`);
const filmStars = svg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 280 120" fill="none">
  <rect x="20" y="54" width="250" height="56" rx="4" fill="#66f6aa" fill-opacity=".08" stroke="#66f6aa" stroke-opacity=".22"/>
  <g fill="#0a2d40" fill-opacity=".55"><rect x="30" y="58" width="9" height="6" rx="1.5"/><rect x="58" y="58" width="9" height="6" rx="1.5"/><rect x="86" y="58" width="9" height="6" rx="1.5"/><rect x="114" y="58" width="9" height="6" rx="1.5"/><rect x="142" y="58" width="9" height="6" rx="1.5"/><rect x="170" y="58" width="9" height="6" rx="1.5"/><rect x="198" y="58" width="9" height="6" rx="1.5"/><rect x="226" y="58" width="9" height="6" rx="1.5"/><rect x="254" y="58" width="9" height="6" rx="1.5"/>
  <rect x="30" y="100" width="9" height="6" rx="1.5"/><rect x="58" y="100" width="9" height="6" rx="1.5"/><rect x="86" y="100" width="9" height="6" rx="1.5"/><rect x="114" y="100" width="9" height="6" rx="1.5"/><rect x="142" y="100" width="9" height="6" rx="1.5"/><rect x="170" y="100" width="9" height="6" rx="1.5"/><rect x="198" y="100" width="9" height="6" rx="1.5"/><rect x="226" y="100" width="9" height="6" rx="1.5"/><rect x="254" y="100" width="9" height="6" rx="1.5"/></g>
  <g stroke="#66f6aa" stroke-opacity=".2"><path d="M100 68V96M180 68V96"/></g>
  <g fill="#66f6aa" fill-opacity=".42">
    <path id="s" d="M120 14l4.2 8.6 9.4 1.4-6.8 6.6 1.6 9.4-8.4-4.4-8.4 4.4 1.6-9.4-6.8-6.6 9.4-1.4Z"/>
    <path d="M150 14l4.2 8.6 9.4 1.4-6.8 6.6 1.6 9.4-8.4-4.4-8.4 4.4 1.6-9.4-6.8-6.6 9.4-1.4Z"/>
    <path d="M180 14l4.2 8.6 9.4 1.4-6.8 6.6 1.6 9.4-8.4-4.4-8.4 4.4 1.6-9.4-6.8-6.6 9.4-1.4Z"/>
    <path d="M210 14l4.2 8.6 9.4 1.4-6.8 6.6 1.6 9.4-8.4-4.4-8.4 4.4 1.6-9.4-6.8-6.6 9.4-1.4Z"/></g>
  <path d="M240 14l4.2 8.6 9.4 1.4-6.8 6.6 1.6 9.4-8.4-4.4-8.4 4.4 1.6-9.4-6.8-6.6 9.4-1.4Z" stroke="#66f6aa" stroke-opacity=".42" stroke-width="1.4"/>
</svg>`);

/* RAG: embedding dots on a faint vector grid, and a query point linked to its nearest neighbours. */
const embeddingDots = svg(`<svg xmlns="http://www.w3.org/2000/svg" width="220" height="220" fill="#a8eefc">
  <path d="M0 110H220M110 0V220" stroke="#a8eefc" stroke-opacity=".025"/>
  <g fill-opacity=".07"><circle cx="24" cy="30" r="1.4"/><circle cx="62" cy="18" r="1.4"/><circle cx="150" cy="40" r="1.4"/><circle cx="190" cy="76" r="1.4"/><circle cx="40" cy="92" r="1.4"/>
  <circle cx="88" cy="140" r="1.4"/><circle cx="132" cy="96" r="1.4"/><circle cx="176" cy="160" r="1.4"/><circle cx="20" cy="176" r="1.4"/><circle cx="120" cy="198" r="1.4"/><circle cx="204" cy="204" r="1.4"/><circle cx="70" cy="64" r="1.4"/></g>
</svg>`);
const retrievalPath = svg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 130" fill="none">
  <circle cx="150" cy="64" r="50" stroke="#56e3fc" stroke-opacity=".22" stroke-dasharray="3 5"/>
  <g stroke="#56e3fc" stroke-opacity=".4" stroke-width="1.4"><path d="M150 64L118 38M150 64L186 46M150 64L170 100M150 64L124 88"/></g>
  <g fill="#56e3fc" fill-opacity=".55"><circle cx="118" cy="38" r="5"/><circle cx="186" cy="46" r="5"/><circle cx="170" cy="100" r="5"/><circle cx="124" cy="88" r="5"/></g>
  <g fill="#a8eefc" fill-opacity=".2"><circle cx="40" cy="30" r="4"/><circle cx="70" cy="100" r="4"/><circle cx="222" cy="112" r="4"/><circle cx="218" cy="18" r="4"/><circle cx="84" cy="56" r="4"/><circle cx="34" cy="78" r="4"/></g>
  <circle cx="150" cy="64" r="11" fill="#ffb05c" fill-opacity=".6"/>
  <g stroke="#0a2d40" stroke-opacity=".6" stroke-width="1.3"><path d="M139 64h22M150 53v22"/><path d="M142.5 56.5c4 4 4 11 0 15M157.5 56.5c-4 4-4 11 0 15"/></g>
</svg>`);

/* AI Safety: ruled report lines, and a magnifier over a page with one highlighted line. */
const reportLines = svg(`<svg xmlns="http://www.w3.org/2000/svg" width="320" height="200" fill="none" stroke="#f5eee2" stroke-opacity=".035" stroke-width="3" stroke-linecap="round">
  <path d="M24 30H210M24 48H250M24 66H180M24 84H236M24 102H140M24 140H222M24 158H198M24 176H120"/>
</svg>`);
const magnifier = svg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 130" fill="none">
  <rect x="70" y="8" width="96" height="118" rx="5" fill="#f7f1e7" fill-opacity=".06" stroke="#f7f1e7" stroke-opacity=".24"/>
  <g stroke="#f7f1e7" stroke-opacity=".26" stroke-width="3.2" stroke-linecap="round"><path d="M84 28h62M84 40h50M84 52h56M84 76h60M84 88h44M84 100h56M84 112h34"/></g>
  <rect x="80" y="58" width="72" height="12" rx="2" fill="#f7a8a0" fill-opacity=".38"/>
  <circle cx="158" cy="66" r="30" fill="#0a2d40" fill-opacity=".35" stroke="#f7f1e7" stroke-opacity=".55" stroke-width="5"/>
  <path d="M180 88l26 26" stroke="#f7f1e7" stroke-opacity=".55" stroke-width="9" stroke-linecap="round"/>
</svg>`);

const glyphs = {
  medal: svg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16"><path d="M4 1h3l1.2 3.4L9.4 1H12l-2.2 5.2A5 5 0 1 1 6.2 6.2Z" fill="#000" fill-opacity=".55"/><circle cx="8" cy="10.2" r="4.3" fill="#000"/></svg>`),
  candle: svg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" fill="#000"><rect x="2.5" y="5" width="4" height="7" rx=".6"/><rect x="4" y="2" width="1" height="13"/><rect x="9.5" y="3" width="4" height="5" rx=".6"/><rect x="11" y="1" width="1" height="10"/></svg>`),
  cart: svg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" fill="none" stroke="#000" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round"><path d="M1 2h2.2l1.8 7.5h7.2L14 4.5H4"/><circle cx="6" cy="13" r="1.3" fill="#000"/><circle cx="11.5" cy="13" r="1.3" fill="#000"/></svg>`),
  note: svg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" fill="#000"><path d="M6 2.2 14 1v9.4a2.4 2.4 0 1 1-1.6-2.3V4.1L7.6 4.8v7.6a2.4 2.4 0 1 1-1.6-2.3Z"/></svg>`),
  star: svg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16"><path d="M8 .8l2.2 4.6 5 .7-3.6 3.5.9 5-4.5-2.4-4.5 2.4.9-5L.8 6.1l5-.7Z" fill="#000"/></svg>`),
  database: svg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" fill="#000"><ellipse cx="8" cy="3.2" rx="6" ry="2.2"/><path d="M2 5.2c1 1.3 3.4 2 6 2s5-.7 6-2v3.3c-1 1.3-3.4 2-6 2s-5-.7-6-2Z"/><path d="M2 10.5c1 1.3 3.4 2 6 2s5-.7 6-2v2.3c0 1.2-2.7 2.2-6 2.2s-6-1-6-2.2Z"/></svg>`),
  page: svg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16"><path d="M3 1h7l3.5 3.5V15H3Z M5.5 7h5v1.3h-5Zm0 2.6h5v1.3h-5Zm0 2.6h3.4v1.3H5.5Z" fill="#000" fill-rule="evenodd"/></svg>`),
};

export const themes: Record<string, ProjectTheme> = {
  kaggle: {
    accent: '#0cb9f3', fill: '#0cb9f3', onFill: '#062130', secondary: '#b9c6cf', tint: '#1d8fc9',
    /* Winner in Kaggle blue, then bronze and silver (validator: CVD ΔE 14.8, normal 16.4). */
    series: ['#0cb9f3', '#d6935a', '#b9c6cf'],
    texture: leaderboardRows, textureSize: '400px 96px',
    motif: podium, motifSize: 'auto 66%', motifPosition: 'right 1.5rem bottom 0', motifOpacity: .45,
    glyph: glyphs.medal,
  },
  ds310project2: {
    accent: '#18b080', fill: '#18b080', onFill: '#062130', secondary: '#ff7aa8', tint: '#12a07a',
    /* Up (jade), down (rose red, CVD ΔE 8.3), unchanged. Up/down are always paired with ▲/▼, the sign and the side of zero. */
    series: ['#18b080', '#ff7aa8', '#8fa4ad'],
    texture: candles, textureSize: '240px 180px',
    motif: ticker, motifSize: 'auto 60%', motifPosition: 'right .75rem bottom .5rem', motifOpacity: .6,
    glyph: glyphs.candle,
  },
  purchase: {
    accent: '#a8b2fb', fill: '#a8b2fb', onFill: '#0b1630', secondary: '#f0d070', tint: '#5f6fe8',
    /* Four segments (validator, all pairs: CVD ΔE 11.3, normal 17.7). */
    series: ['#a8b2fb', '#f0d070', '#ff8f8f', '#6fd6e6'],
    texture: receiptGrid, textureSize: '168px 168px',
    motif: cartPath, motifSize: 'auto 58%', motifPosition: 'right 1rem bottom .6rem', motifOpacity: .6,
    glyph: glyphs.cart,
  },
  spotify: {
    accent: '#7bc443', fill: '#7bc443', onFill: '#062130', secondary: '#6fc3ff', tint: '#4f9e2a',
    series: ['#7bc443', '#6fc3ff', '#8fa4ad'],
    texture: waveform, textureSize: '360px 120px',
    motif: playlistStack, motifSize: 'auto 52%', motifPosition: 'right 1rem bottom .2rem', motifOpacity: .55,
    glyph: glyphs.note,
  },
  letterboxd: {
    accent: '#66f6aa', fill: '#66f6aa', onFill: '#062130', secondary: '#5cc3f0', tint: '#1fb86a',
    series: ['#66f6aa', '#5cc3f0', '#8fa4ad'],
    texture: filmPerf, textureSize: '144px 200px',
    motif: filmStars, motifSize: 'auto 58%', motifPosition: 'right 1rem bottom .6rem', motifOpacity: .6,
    glyph: glyphs.star,
  },
  rag: {
    accent: '#56e3fc', fill: '#56e3fc', onFill: '#062130', secondary: '#ffb05c', tint: '#1aa6c4',
    series: ['#56e3fc', '#ffb05c', '#8fa4ad'],
    texture: embeddingDots, textureSize: '220px 220px',
    motif: retrievalPath, motifSize: 'auto 64%', motifPosition: 'right 1rem bottom .3rem', motifOpacity: .6,
    glyph: glyphs.database,
  },
  aisafety: {
    accent: '#f7f1e7', fill: '#f7f1e7', onFill: '#062130', secondary: '#f7a8a0', tint: '#c8b89a',
    /* Sequential: glass → paper (lightness ramp); highlight red for "not found". */
    series: ['#f7f1e7', '#f7a8a0', '#8fa4ad'],
    texture: reportLines, textureSize: '320px 200px',
    motif: magnifier, motifSize: 'auto 62%', motifPosition: 'right 1.25rem bottom .4rem', motifOpacity: .55,
    glyph: glyphs.page,
  },
};

/* ================================================================================================ Figure helpers */
/* Copied from project-figures.ts (not exported there), so the shared file stays untouched. */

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
const signed = (value: number, digits: number) => (value < 0 ? '−' : value > 0 ? '+' : '') + Math.abs(value).toFixed(digits);
const pct = (value: number, digits = 1) => `${(value * 100).toFixed(digits)}%`;
const legend = (items: [string, string][]) => {
  const box = el('div', 'th-legend');
  for (const [cls, text] of items) { const key = el('span', 'th-key'); key.append(el('i', `th-key-swatch ${cls}`), document.createTextNode(text)); box.append(key); }
  return box;
};
const at = (node: HTMLElement, left: string) => { node.style.left = left; return node; };

/* ================================================================================================ Kaggle (DS 310 P1) */

/* README.md "Final Result" and "What I Learned": private 2058.85426 (rank 1, Team 9), public 2930.80324, local
 * five-fold MSE of the final recipe 3483.96. */
function kaggleScores() {
  const rows = [
    { name: 'Private leaderboard', v: 2058.85, rank: '1st', cls: 'is-gold', note: 'final standing' },
    { name: 'Public leaderboard', v: 2930.80, rank: '', cls: 'is-silver', note: 'checked during the search' },
    { name: 'Local five-fold', v: 3483.96, rank: '', cls: 'is-bronze', note: 'own cross-validation' },
  ];
  const lo = 1800, hi = 3700;
  const x = (v: number) => `${(v - lo) / (hi - lo) * 100}%`;
  const board = el('div', 'thb-board');
  const axis = el('div', 'thb-board-row thb-axis');
  const ticks = el('span', 'thb-track');
  for (const t of [2000, 2500, 3000, 3500]) ticks.append(at(el('span', 'th-tick', t.toLocaleString('en-US')), x(t)));
  axis.append(el('span', 'thb-board-label', 'Score'), ticks, el('span', 'thb-board-value', 'MSE'));
  board.append(axis);
  for (const r of rows) {
    const row = el('div', `thb-board-row ${r.cls}`);
    const label = el('span', 'thb-board-label');
    label.append(el('b', '', r.name), el('small', '', r.note));
    const track = el('span', 'thb-track');
    const stem = el('span', 'thb-stem'); stem.style.width = x(r.v);
    const dot = at(el('span', 'thb-medal', r.rank || ''), x(r.v));
    track.append(stem, dot);
    tip(row, `${r.name}: MSE ${r.v.toFixed(2)}${r.rank ? ` · rank ${r.rank}` : ''}`);
    row.append(label, track, el('span', 'thb-board-value', r.v.toFixed(2)));
    board.append(row);
  }
  return figure('kscores', {
    title: 'One recipe, three MSE scores',
    sub: 'Lower is better. Team 9 finished 1st on the private leaderboard.',
    summary: 'Three scores for the same final recipe: private leaderboard MSE 2058.85, rank 1; public leaderboard MSE 2930.80; local five-fold MSE 3483.96.',
    note: 'Each score uses a different sample, so the gaps are not like-for-like changes. The axis starts at 1,800.',
    source: 'DS-310-Project-1 README.md, “Final Result” and “What I Learned”.',
    table: { head: ['Score', 'MSE'], rows: rows.map(r => [r.name, r.v.toFixed(2)]) },
  }, board);
}

/* README.md "Model Results" (public MSE of each step). */
function kaggleLadder() {
  const steps: [string, number][] = [
    ['Ridge, all 64 columns', 3190.60], ['Weighted ridge + features', 3051.87], ['Reference blend', 3013.40],
    ['Feature-penalty blend', 2965.97], ['Residual-weight blend', 2959.83], ['Earlier signed blend', 2942.52], ['Final signed blend', 2930.80],
  ];
  const lo = 2900, hi = 3220;
  const x = (v: number) => `${(v - lo) / (hi - lo) * 100}%`;
  const board = el('div', 'thb-board thb-ladder');
  const axis = el('div', 'thb-board-row thb-axis');
  const ticks = el('span', 'thb-track');
  for (const t of [2950, 3050, 3150]) ticks.append(at(el('span', 'th-tick', t.toLocaleString('en-US')), x(t)));
  axis.append(el('span', 'thb-board-label', 'Step'), ticks, el('span', 'thb-board-value', 'Change'));
  board.append(axis);
  steps.forEach(([name, v], i) => {
    const last = i === steps.length - 1;
    const delta = i ? v - steps[i - 1][1] : 0;
    const row = el('div', 'thb-board-row' + (last ? ' is-gold' : ''));
    const label = el('span', 'thb-board-label');
    label.append(el('span', 'thb-pos', String(i + 1)), el('b', '', name));
    const track = el('span', 'thb-track');
    if (i) { const prev = el('span', 'thb-gain'); prev.style.left = x(v); prev.style.width = `${(steps[i - 1][1] - v) / (hi - lo) * 100}%`; track.append(prev); }
    track.append(at(el('span', 'thb-dot'), x(v)), at(el('span', 'thb-dot-label', v.toFixed(2)), x(v)));
    tip(row, `${name}: public MSE ${v.toFixed(2)}${i ? ` (${signed(delta, 2)})` : ''}`);
    row.append(label, track, el('span', 'thb-board-value', i ? signed(delta, 2) : '—'));
    board.append(row);
  });
  return figure('kladder', {
    title: 'Public MSE, one change at a time',
    sub: 'Each row is a submitted step; the bar shows how far it moved the score. Lower is better.',
    summary: 'Public leaderboard MSE fell in seven steps from 3190.60 (ridge on all 64 columns) to 2930.80 (final signed blend), a total drop of 259.80. The largest single step was weighted ridge with added features, −138.73.',
    note: 'The axis starts at 2,900 so the later, smaller steps stay visible. Public scores were checked many times, so they are not a fresh test of each choice.',
    source: 'DS-310-Project-1 README.md, “Model Results”.',
    table: { head: ['Step', 'Public MSE', 'Change'], rows: steps.map(([n, v], i) => [n, v.toFixed(2), i ? signed(v - steps[i - 1][1], 2) : '—']) },
  }, board);
}

/* analysis/regression_analysis.ipynb, section 3: STACK_NAMES and STACK_WEIGHTS (fixed for the submitted model;
 * fitted with weights summing to 1 and bounds of −2 to 2). */
function kaggleStack() {
  const names = ['Weighted ridge', 'Ridge (10 columns)', 'Spline ridge (10)', 'PLS (10)', 'SVR (10)', 'Gradient boosting (10)', 'Random forest (10)',
    'Extra trees (10)', 'Ridge (64 columns)', 'Bayesian ridge (64)', 'ARD (64)', 'Lasso (64)', 'Elastic net (64)', 'Huber (10)', 'Least squares (10)', 'Polynomial kernel (10)'];
  const w = [1.3796929205792277, -1.432857523359001, 0.20738783185537774, 0.6096152829492533, -0.6615029203046363, -0.043315238777381526, 0.37374352751855566,
    -0.7241372076256305, 1.3300688230892916, -1.2243660914794494, -0.5310442860681537, 0.15658984766837392, -0.4756256020324847, 1.5903113900761419, -0.434561810977347, 0.8800010568878947];
  const max = 2;
  const plot = el('div', 'thb-diverge');
  names.forEach((name, i) => {
    const v = w[i];
    const row = el('div', `thb-diverge-row ${v >= 0 ? 'is-pos' : 'is-neg'}`);
    const track = el('span', 'thb-diverge-track');
    const bar = el('span', 'thb-diverge-bar');
    bar.style.width = `${Math.abs(v) / max * 50}%`;
    if (v >= 0) bar.style.left = '50%'; else bar.style.right = '50%';
    track.append(el('span', 'thb-diverge-zero'), bar);
    tip(row, `${name}: weight ${signed(v, 3)}`);
    row.append(el('span', 'thb-diverge-label', name), track, el('span', 'thb-diverge-value', signed(v, 2)));
    plot.append(row);
  });
  const axis = el('div', 'thb-diverge-row thb-diverge-axis');
  const ticks = el('span', 'thb-diverge-track');
  for (const t of [-2, -1, 0, 1, 2]) ticks.append(at(el('span', 'th-tick', t ? signed(t, 0) : '0'), `${(t + max) / (2 * max) * 100}%`));
  axis.append(el('span', 'thb-diverge-label', ''), ticks, el('span', 'thb-diverge-value', ''));
  plot.append(axis);
  return figure('kstack', {
    title: 'The stack: 16 models, signed weights',
    sub: 'Fixed weights for the submitted model. Fitted so they sum to 1, each between −2 and 2.',
    summary: 'Sixteen stack weights. The largest positive weights are Huber (10 columns) +1.59, weighted ridge +1.38 and ridge on 64 columns +1.33; the largest negative are ridge on 10 columns −1.43 and Bayesian ridge on 64 columns −1.22.',
    note: 'Negative weights subtract a model’s prediction; the stack is one ingredient of the final blend.',
    source: 'DS-310-Project-1 analysis/regression_analysis.ipynb, section 3 (STACK_WEIGHTS).',
    table: { head: ['Model', 'Weight'], rows: names.map((n, i) => [n, w[i].toFixed(4)]) },
  }, plot);
}

/* ================================================================================================ Stock (DS 310 P2) */

/* results/public_scores.csv. */
function stockTicker() {
  const data: [string, number][] = [['v1', 0.70745], ['v2', 0.72626], ['v3', 0.73208], ['v4', 0.73632], ['v5', 0.73558], ['v6', 0.73414], ['v7', 0.73972]];
  const lo = 0.700, hi = 0.745;
  const y = (v: number) => (v - lo) / (hi - lo) * 100;
  const chart = el('div', 'thb-tick-chart');
  const plot = el('div', 'thb-tick-plot');
  for (const t of [0.71, 0.72, 0.73, 0.74]) {
    const line = el('span', 'thb-gridline'); line.style.bottom = `${y(t)}%`;
    line.append(el('span', 'thb-gridlabel', t.toFixed(2)));
    plot.append(line);
  }
  const ns = 'http://www.w3.org/2000/svg';
  const path = document.createElementNS(ns, 'svg');
  path.setAttribute('viewBox', '0 0 100 100'); path.setAttribute('preserveAspectRatio', 'none'); path.setAttribute('aria-hidden', 'true');
  path.classList.add('thb-tick-line');
  const poly = document.createElementNS(ns, 'polyline');
  poly.setAttribute('points', data.map(([, v], i) => `${(i + .5) / data.length * 100},${100 - y(v)}`).join(' '));
  poly.setAttribute('vector-effect', 'non-scaling-stroke');
  path.append(poly); plot.append(path);
  const labels = el('div', 'thb-tick-axis');
  data.forEach(([name, v], i) => {
    const d = i ? v - data[i - 1][1] : 0;
    const dir = !i ? 'is-flat' : d > 0 ? 'is-up' : 'is-down';
    const col = el('div', `thb-tick-col ${dir}${i === data.length - 1 ? ' is-final' : ''}`);
    const point = el('span', 'thb-tick-point'); point.style.bottom = `${y(v)}%`;
    const value = el('span', 'thb-tick-value', v.toFixed(5).replace(/^0/, '')); value.style.bottom = `${y(v)}%`;
    col.append(point, value);
    tip(col, `${name === 'v7' ? 'Final v7' : name}: public ROC AUC ${v.toFixed(5)}${i ? ` (${d > 0 ? '▲' : '▼'} ${signed(d, 5)})` : ''}`);
    plot.append(col);
    const lab = el('span', `thb-tick-name ${dir}`);
    lab.append(el('b', '', name === 'v7' ? 'Final v7' : name), el('small', '', i ? `${d > 0 ? '▲' : '▼'} ${signed(d * 1000, 1)}` : 'start'));
    labels.append(lab);
  });
  chart.append(plot, labels);
  return figure('kticker', {
    title: 'Public ROC AUC, submission by submission',
    sub: 'Higher is better. Changes under each submission are in thousandths of AUC.',
    summary: 'Public ROC AUC over seven submissions: v1 0.70745, v2 0.72626, v3 0.73208, v4 0.73632, then dips at v5 0.73558 and v6 0.73414, and the final v7 0.73972, rank 1 on the public board on November 1.',
    note: 'v5 and v6 scored better locally but worse on Kaggle. The axis starts at 0.70.',
    source: 'DS-310-Project-2 results/public_scores.csv.',
    table: { head: ['Submission', 'Public ROC AUC', 'Change'], rows: data.map(([n, v], i) => [n, v.toFixed(5), i ? signed(v - data[i - 1][1], 5) : '—']) },
  }, chart);
}

/* src/reproduce.py (lines 76–99) and src/model_specs.json: the nested rank blend. */
function stockBlend() {
  const node = (name: string, sub: string, cls = '') => { const n = el('div', `thb-blend-node ${cls}`); n.append(el('strong', '', name), el('span', '', sub)); return n; };
  const level = (title: string, parts: [HTMLElement, string][], cls = '') => {
    const box = el('div', `thb-blend-level ${cls}`);
    const row = el('div', 'thb-blend-parts');
    for (const [part, weight] of parts) {
      const cell = el('div', 'thb-blend-part');
      cell.style.flexGrow = weight.replace('%', '') || '1';
      cell.append(el('span', 'thb-blend-weight', weight), part);
      row.append(cell);
    }
    box.append(el('span', 'thb-blend-title', title), row);
    return box;
  };
  const body = el('div', 'thb-blend');
  body.append(
    level('Final submission', [[node('v4 rank', 'tree blend below'), '40%'], [node('TabICL rank', 'pretrained, reduced inputs', 'is-tab'), '60%']], 'is-final'),
    level('v4', [[node('v3 rank', 'below'), '70%'], [node('Random forest', 'de-duplicated rows'), '30%']]),
    level('v3', [[node('Reference', 'mean of three trees'), '75%'], [node('Random forest', 'ratio features'), '25%']]),
    level('Reference (equal mean)', [[node('LightGBM', 'ratio features'), ''], [node('Extra Trees', 'sector features'), ''], [node('CatBoost', 'raw columns'), '']], 'is-base'),
  );
  return figure('kblend', {
    title: 'A nested rank blend',
    sub: 'Each level averages the ranks of the level below. Every model is averaged over five fitting folds.',
    summary: 'The final submission is 40% the rank of v4 and 60% the rank of TabICL. v4 is 70% v3 and 30% a random forest on de-duplicated rows; v3 is 75% the reference and 25% a random forest on ratio features; the reference is the equal mean of LightGBM, Extra Trees and CatBoost.',
    note: 'Continuous scores are submitted because the competition measures ROC AUC.',
    source: 'DS-310-Project-2 src/reproduce.py and src/model_specs.json.',
    table: { head: ['Level', 'Parts'], rows: [
      ['Final', '40% v4 rank + 60% TabICL rank'], ['v4', '70% v3 rank + 30% random forest (de-duplicated)'],
      ['v3', '75% reference rank + 25% random forest (ratios)'], ['Reference', 'mean of LightGBM, Extra Trees, CatBoost'],
    ] },
  }, body);
}

/* results/run_summary.json: "selected" (confirmation schedule) and "robustness" (second schedule) fold gains. */
function stockFolds() {
  const schedules = [
    { name: 'Confirmation schedule', base: 0.7139606769237957, cand: 0.718538236944528,
      gains: [0.0071927083333332975, -0.0015156249999999094, 0.0015544041450776813, 0.003966265865063323, 0.011690046760187034] },
    { name: 'Second schedule', base: 0.7202053177382399, cand: 0.7217909079168701,
      gains: [-0.01758854166666657, 0.005046874999999895, 0.004113989637305693, 0.009592100868403564, 0.006763527054108209] },
  ];
  const max = 0.024;
  const body = el('div', 'thb-folds');
  for (const s of schedules) {
    const group = el('div', 'thb-fold-group');
    const head = el('div', 'thb-fold-head');
    head.append(el('b', '', s.name), el('span', '', `Mean fold AUC ${s.base.toFixed(6)} → ${s.cand.toFixed(6)} (${signed(s.cand - s.base, 4)})`));
    const bars = el('div', 'thb-fold-bars');
    s.gains.forEach((g, i) => {
      const col = el('div', `thb-fold ${g >= 0 ? 'is-up' : 'is-down'}`);
      const bar = el('span', 'thb-fold-bar');
      bar.style.height = `${Math.abs(g) / max * 50}%`;
      if (g >= 0) bar.style.bottom = '50%'; else bar.style.top = '50%';
      const value = el('span', 'thb-fold-value', `${g >= 0 ? '▲' : '▼'} ${signed(g * 1000, 1)}`);
      if (g >= 0) value.style.bottom = `calc(50% + ${Math.abs(g) / max * 50}% + 2px)`; else value.style.top = `calc(50% + ${Math.abs(g) / max * 50}% + 2px)`;
      col.append(bar, value, el('span', 'thb-fold-name', `Fold ${i + 1}`));
      tip(col, `${s.name}, fold ${i + 1}: ${signed(g, 5)} AUC`);
      bars.append(col);
    });
    group.append(head, bars);
    body.append(group);
  }
  body.append(legend([['thb-key--up', 'Final recipe better (▲)'], ['thb-key--down', 'Final recipe worse (▼)']]));
  return figure('kfolds', {
    title: 'Did the final recipe help in each fold?',
    sub: 'Change in fold ROC AUC from adding TabICL, in thousandths. Four of five folds improved on each schedule.',
    summary: 'Confirmation schedule: fold changes +7.2, −1.5, +1.6, +4.0 and +11.7 thousandths of AUC; mean fold AUC 0.713961 to 0.718538. Second schedule: −17.6, +5.0, +4.1, +9.6 and +6.8 thousandths; mean 0.720205 to 0.721791.',
    note: 'Both schedules reused development records, so they are not a fresh independent test set.',
    source: 'DS-310-Project-2 results/run_summary.json (“selected” and “robustness”).',
    table: { head: ['Schedule · fold', 'AUC change'], rows: schedules.flatMap(s => s.gains.map((g, i) => [`${s.name} · fold ${i + 1}`, signed(g, 5)])) },
  }, body);
}

/* ================================================================================================ Online purchase */

/* report/online_purchase_report.pdf, Table 14 (test confusion matrix, logistic regression at threshold 0.12). */
function purchaseMatrix() {
  const cells = [
    { label: 'Correctly left alone', pred: 'No purchase', act: 'No purchase', n: 1203, cls: 'is-right' },
    { label: 'Missed buyers', pred: 'No purchase', act: 'Purchase', n: 38, cls: 'is-wrong' },
    { label: 'False alarms', pred: 'Purchase', act: 'No purchase', n: 361, cls: 'is-wrong' },
    { label: 'Caught buyers', pred: 'Purchase', act: 'Purchase', n: 249, cls: 'is-right is-key' },
  ];
  const total = 1851;
  const receipt = el('div', 'thb-receipt');
  const grid = el('div', 'thb-matrix');
  grid.append(el('span', 'thb-matrix-corner', 'Predicted ↓ · Actual →'), el('span', 'thb-matrix-col', 'No purchase'), el('span', 'thb-matrix-col', 'Purchase'));
  for (const rowName of ['No purchase', 'Purchase']) {
    grid.append(el('span', 'thb-matrix-row', rowName));
    for (const c of cells.filter(c => c.pred === rowName)) {
      const cell = el('span', `thb-matrix-cell ${c.cls}`);
      cell.style.setProperty('--share', `${Math.round(8 + c.n / total * 60)}%`);
      cell.append(el('b', '', c.n.toLocaleString('en-US')), el('small', '', c.label));
      tip(cell, `Predicted ${c.pred.toLowerCase()}, actually ${c.act.toLowerCase()}: ${c.n} of ${total} test sessions`);
      grid.append(cell);
    }
  }
  const lines = el('div', 'thb-receipt-lines');
  const line = (a: string, b: string) => { const r = el('div', 'thb-receipt-line'); r.append(el('span', '', a), el('span', 'thb-dots'), el('b', '', b)); return r; };
  lines.append(line('Buyers caught: 249 of 287', '86.8%'), line('Flagged sessions that bought: 249 of 610', '40.8%'), line('Non-buyers left alone: 1,203 of 1,564', '76.9%'));
  receipt.append(grid, lines);
  return figure('kmatrix', {
    title: 'Test set: 1,851 sessions, threshold 0.12',
    sub: 'Rows are what the model predicted, columns what actually happened.',
    summary: 'Confusion matrix on the 1,851 test sessions: 1,203 non-buyers correctly left alone, 38 buyers missed, 361 false alarms and 249 buyers caught. Sensitivity 86.8%, precision 40.8%, specificity 76.9%.',
    note: 'The low threshold trades false alarms for catching more buyers.',
    source: 'online-purchase-prediction report/online_purchase_report.pdf, Tables 13–14.',
    table: { head: ['Predicted · actual', 'Sessions'], rows: cells.map(c => [`${c.pred} · ${c.act}`, c.n]) },
  }, receipt);
}

/* report/online_purchase_report.pdf, Table 12 (validation comparison of the two classifiers). */
function purchaseValidation() {
  const metrics = ['Balanced accuracy', 'Sensitivity', 'Specificity', 'Precision', 'Accuracy'];
  const logistic = [0.782, 0.815, 0.750, 0.373, 0.760];
  const knn = [0.607, 0.308, 0.907, 0.378, 0.814];
  const x = (v: number) => `${v * 100}%`;
  const plot = el('div', 'th-forest thb-pair');
  const axis = el('div', 'th-forest-row th-forest-axis');
  const ticks = el('span', 'th-forest-track');
  for (const t of [0, 0.25, 0.5, 0.75, 1]) ticks.append(at(el('span', 'th-tick', String(t)), x(t)));
  axis.append(el('span', 'th-forest-label', ''), ticks, el('span', 'th-forest-value', ''));
  plot.append(axis);
  metrics.forEach((m, i) => {
    const row = el('div', 'th-forest-row' + (i === 0 ? ' is-key' : ''));
    const track = el('span', 'th-forest-track');
    const lo = Math.min(logistic[i], knn[i]), hi = Math.max(logistic[i], knn[i]);
    const link = el('span', 'thb-pair-link'); link.style.left = x(lo); link.style.width = `${(hi - lo) * 100}%`;
    track.append(link, at(el('span', 'thb-pair-dot is-knn'), x(knn[i])), at(el('span', 'thb-pair-dot is-log'), x(logistic[i])));
    tip(row, `${m}: logistic ${logistic[i].toFixed(3)} · KNN ${knn[i].toFixed(3)}`);
    row.append(el('span', 'th-forest-label', m), track, el('span', 'th-forest-value', `${logistic[i].toFixed(2)} / ${knn[i].toFixed(2)}`));
    plot.append(row);
  });
  const body = el('div'); body.append(plot, legend([['thb-key--log', 'Logistic regression, threshold 0.12 (chosen)'], ['thb-key--knn', 'KNN, k = 1']]));
  return figure('kpair', {
    title: 'Validation: logistic regression against KNN',
    sub: 'Chosen on balanced accuracy, sensitivity and accuracy, before the test set was touched.',
    summary: 'Validation metrics, logistic regression at threshold 0.12 versus KNN with k = 1: balanced accuracy 0.782 vs 0.607, sensitivity 0.815 vs 0.308, specificity 0.750 vs 0.907, precision 0.373 vs 0.378, accuracy 0.760 vs 0.814.',
    note: 'KNN is more accurate overall only because it rarely predicts a purchase; it catches 31% of buyers against 82%.',
    source: 'online-purchase-prediction report/online_purchase_report.pdf, Table 12.',
    table: { head: ['Metric', 'Logistic (0.12)', 'KNN (k = 1)'], rows: metrics.map((m, i) => [m, logistic[i].toFixed(3), knn[i].toFixed(3)]) },
  }, body);
}

/* report/online_purchase_report.pdf, Tables 15 and 17 (cluster sizes; post-hoc purchase rates), Table 2 (15.47%). */
function purchaseSegments() {
  const segs = [
    /* `trait`: the card's own segment descriptions (project-content.ts, purchase `extra`), shown here because this
     * figure replaces that list while themes are on. */
    { name: 'Quick-exit sessions', n: 974, rate: 0.006, trait: 'High bounce and exit rates' },
    { name: 'Special-day visitors', n: 941, rate: 0.061, trait: 'Unusually high SpecialDay values' },
    { name: 'Intensive product browsers', n: 1499, rate: 0.286, trait: 'High page counts and browsing durations' },
    { name: 'Typical sessions', n: 8916, rate: 0.159, trait: 'The largest group, close to the overall average' },
  ];
  const total = 12330, overall = 0.1547, max = 0.32;
  const body = el('div', 'thb-segs');
  const strip = el('div', 'thb-seg-strip');
  segs.forEach((s, i) => {
    const part = el('span', `thb-seg thb-seg-${i + 1}`);
    part.style.flexGrow = String(s.n);
    part.append(el('b', '', s.n.toLocaleString('en-US')));
    tip(part, `${s.name}: ${s.n.toLocaleString('en-US')} sessions (${pct(s.n / total)})`);
    strip.append(part);
  });
  body.append(el('p', 'th-split-title', 'Sessions per segment (12,330 in total)'), strip);
  body.append(el('p', 'th-split-title', 'Share that ended in a purchase, looked at only after clustering'));
  const rates = el('div', 'thb-rates');
  segs.forEach((s, i) => {
    const row = el('div', `thb-rate thb-seg-${i + 1}`);
    const track = el('span', 'thb-rate-track');
    const bar = el('span', 'thb-rate-bar'); bar.style.width = `${s.rate / max * 100}%`;
    const ref = el('span', 'thb-rate-ref'); ref.style.left = `${overall / max * 100}%`;
    track.append(bar, ref);
    tip(row, `${s.name} (${s.trait.charAt(0).toLowerCase()}${s.trait.slice(1)}): ${pct(s.rate)} purchased`);
    const label = el('span', 'thb-rate-label');
    label.append(el('b', '', s.name), el('small', '', s.trait));
    row.append(label, track, el('span', 'thb-rate-value', pct(s.rate)));
    rates.append(row);
  });
  const foot = el('div', 'thb-rate thb-rate-foot');
  const ft = el('span', 'thb-rate-track');
  const refTick = el('span', 'th-tick is-ref', 'All sessions 15.5%'); refTick.style.left = `${overall / max * 100}%`; ft.append(refTick);
  foot.append(el('span', 'thb-rate-label', ''), ft, el('span', 'thb-rate-value', ''));
  rates.append(foot);
  body.append(rates);
  return figure('ksegs', {
    title: 'Four segments: size and purchase rate',
    sub: 'K-means on ten standardised browsing measures, with the purchase outcome left out.',
    summary: 'Segment sizes: quick-exit 974, special-day 941, intensive product browsers 1,499, typical 8,916 sessions. Purchase rates found after clustering: 0.6%, 6.1%, 28.6% and 15.9%, against 15.5% overall.',
    note: 'The segments describe sessions, not customer types; purchase rates were attached only after the clusters were fixed.',
    source: 'online-purchase-prediction report/online_purchase_report.pdf, Tables 2, 15 and 17.',
    table: { head: ['Segment', 'Defined by', 'Sessions', 'Purchase rate'], rows: segs.map(s => [s.name, s.trait, s.n, pct(s.rate)]) },
  }, body);
}

/* ================================================================================================ Spotify curator */

/* README.md "Status" table. */
function spotifyPhases() {
  const phases: [string, string][] = [
    ['1', 'Spotify connection, Liked Songs and playlist import, inventory'],
    ['2', 'Master Music Crate: recording-level de-duplication, provenance, local files'],
    ['3a', 'Tags from MusicBrainz and Last.fm; analysis of existing playlists'],
    ['3b', 'Proposals for a new collection; editable playlist definitions'],
    ['4', 'Describe playlists in your own words; score songs into drafts with reasons'],
    ['5', 'Feedback: keep / reject / essential per song, learning per playlist'],
    ['6', 'Create approved playlists in Spotify: preview, approve, write, verify, roll back'],
    ['7', 'Automatic maintenance and drift control'],
  ];
  const list = el('ol', 'thb-tracks');
  for (const [n, text] of phases) {
    const li = el('li', 'thb-song');
    li.append(el('span', 'thb-track-no', n), el('span', 'thb-track-name', text), el('span', 'thb-track-state', 'Done'));
    tip(li, `Phase ${n}: done`);
    list.append(li);
  }
  const head = el('div', 'thb-tracks-head');
  head.append(el('span', 'thb-tracks-cover'), el('span', 'thb-tracks-meta'));
  head.lastElementChild!.append(el('small', '', 'Release'), el('b', '', '1.0.0'), el('span', '', '8 phases (1, 2, 3a, 3b, 4–7) · 265 tests'));
  const body = el('div'); body.append(head, list);
  return figure('ktracks', {
    title: 'Release 1.0.0, phase by phase',
    sub: 'Every phase in the README status table is marked done.',
    summary: 'Tracklist of the eight README phases, all done: import, the Master Music Crate, tags and analysis, proposals, describing and scoring drafts, feedback, writing to Spotify, and automatic maintenance.',
    source: 'spotify-playlist-curator README.md, “Status”.',
    table: { head: ['Phase', 'Scope', 'State'], rows: phases.map(([n, t]) => [n, t, 'Done']) },
  }, body);
}

/* docs/scoring_methodology.md, "Draft scoring (implemented, curator/scoring.py)", steps 1–8. */
function spotifyRules() {
  const rules: [string, string, string, string][] = [
    ['1', 'Manual decisions first', 'Essential songs are in; excluded and untagged songs are out (never guessed).', 'in / out'],
    ['2', 'Required tags', 'Needs at least one required tag at weight 0.3 or more.', 'else out'],
    ['3', 'Tag score', 'Weighted tag match; specific tags (“nu metal”) count more than common ones (“rock”).', '0–1'],
    ['4', 'Example score', 'Mean similarity to the three most similar example songs.', '0–1'],
    ['5', 'Combine', 'Score is the mean of the parts that are available.', 'mean'],
    ['6', 'Avoided tags', 'Strong avoided tag (0.5 or more) rules a song out; weaker ones scale it down.', '× (1 − w)'],
    ['7', 'Preferred years', 'A known original year outside the range lowers the score; unknown years don’t.', '× 0.75'],
    ['8', 'The bar', '30th percentile of the playlist’s own example scores, kept between 0.30 and 0.75.', '≥ bar'],
  ];
  const list = el('ol', 'thb-tracks thb-rules');
  for (const [n, name, text, effect] of rules) {
    const li = el('li', 'thb-song');
    const main = el('span', 'thb-track-name'); main.append(el('b', '', name), el('span', '', text));
    li.append(el('span', 'thb-track-no', n), main, el('span', 'thb-track-state', effect));
    tip(li, `Step ${n}: ${name} (${effect})`);
    list.append(li);
  }
  return figure('krules', {
    title: 'How one song is scored for one playlist',
    sub: 'Every song is scored separately against every playlist’s own definition, with a reason you can read.',
    summary: 'Eight scoring steps: manual decisions first; at least one required tag at 0.3; a tag score; an example-song score; the mean of available parts; avoided tags rule out or scale down; songs outside preferred years × 0.75; a per-playlist bar at the 30th percentile of example scores, kept between 0.30 and 0.75.',
    note: 'No machine learning: the scores rank and explain; they are not probabilities.',
    source: 'spotify-playlist-curator docs/scoring_methodology.md, “Draft scoring”.',
    table: { head: ['Step', 'Rule', 'Effect'], rows: rules.map(([n, name, , e]) => [n, name, e]) },
  }, list);
}

/* docs/scoring_methodology.md, "Style" and "Feedback" (stability band 0.08; caps 15 / 20 / 35%; bar × 1.1 / 1 / 0.8). */
function spotifyStyles() {
  const styles = [
    { name: 'Strict', mult: 1.1, cap: 15, note: 'Review-band songs held out' },
    { name: 'Balanced', mult: 1.0, cap: 20, note: 'Review-band songs kept for review' },
    { name: 'Inclusive (default)', mult: 0.8, cap: 35, note: 'Review-band songs put in; you trim in Spotify' },
  ];
  const grid = el('div', 'thb-styles');
  const head = el('div', 'thb-style thb-style-head');
  head.append(el('span', '', 'Style'), el('span', '', 'Bar, relative to the playlist’s own bar'), el('span', '', 'Size cap, share of tagged library'));
  grid.append(head);
  for (const s of styles) {
    const row = el('div', 'thb-style' + (s.mult === 0.8 ? ' is-key' : ''));
    const name = el('span', 'thb-style-name'); name.append(el('b', '', s.name), el('small', '', s.note));
    const bar = el('span', 'thb-style-track');
    const ref = el('span', 'thb-style-ref'); ref.style.left = `${1 / 1.2 * 100}%`;
    const mark = el('span', 'thb-style-mark', `× ${s.mult.toFixed(1)}`); mark.style.left = `${s.mult / 1.2 * 100}%`;
    bar.append(ref, mark);
    const cap = el('span', 'thb-style-cap');
    const fill = el('span', 'thb-style-capbar'); fill.style.width = `${s.cap / 40 * 100}%`;
    cap.append(fill, el('b', '', `${s.cap}%`));
    tip(row, `${s.name}: bar × ${s.mult.toFixed(1)}, at most ${s.cap}% of the tagged library`);
    row.append(name, bar, cap);
    grid.append(row);
  }
  const foot = el('p', 'thb-styles-foot', 'Stability: a song already in a draft stays while it scores at least the bar − 0.08; a new song needs the full bar.');
  const body = el('div'); body.append(grid, foot);
  return figure('kstyles', {
    title: 'Draft styles: how high the bar sits',
    sub: 'One playlist’s bar comes from its example songs; the style then moves it and caps the playlist’s size.',
    summary: 'Three draft styles: strict multiplies the bar by 1.1 and caps a playlist at 15% of the tagged library; balanced keeps the bar and a 20% cap; inclusive, the default, multiplies the bar by 0.8 and caps at 35%. Songs already in a draft stay down to the bar minus 0.08.',
    source: 'spotify-playlist-curator docs/scoring_methodology.md, “Style” and “Feedback”.',
    table: { head: ['Style', 'Bar multiplier', 'Size cap'], rows: styles.map(s => [s.name, `× ${s.mult.toFixed(1)}`, `${s.cap}%`]) },
  }, body);
}

/* ================================================================================================ Letterboxd */

/* data/v2/letterboxd-shephmic-2026-02-28-23-03-utc.zip, processed with app.py's own cleaning (diary rating, else
 * ratings.csv; unrated excluded): 250 diary entries, all rated; mean 3.20, median 3.5. */
function lbxRatings() {
  const counts: [number, number][] = [[0.5, 0], [1, 6], [1.5, 13], [2, 18], [2.5, 30], [3, 53], [3.5, 62], [4, 44], [4.5, 18], [5, 6]];
  const max = 62, total = 250;
  const chart = el('div', 'thb-stars');
  for (const [r, n] of counts) {
    const col = el('div', 'thb-star-col' + (n === max ? ' is-mode' : '') + (r === 3.5 ? ' is-median' : ''));
    const bar = el('span', 'thb-star-bar'); bar.style.height = `${n / max * 100}%`;
    const wrap = el('span', 'thb-star-well'); wrap.append(bar);
    const full = Math.floor(r), half = r % 1 ? '½' : '';
    col.append(el('span', 'thb-star-n', String(n)), wrap, el('span', 'thb-star-label', '★'.repeat(full) + half));
    col.lastElementChild!.setAttribute('aria-hidden', 'true');
    col.append(el('span', 'thb-star-num', r.toFixed(1)));
    tip(col, `${r.toFixed(1)} stars: ${n} of ${total} rated diary entries`);
    chart.append(col);
  }
  return figure('kstars', {
    title: 'How the author rates films',
    sub: '250 rated diary entries, June 2023 to February 2026. Mean 3.20, median 3.5 stars.',
    summary: 'Rating distribution of 250 rated diary entries: 0.5 stars 0, 1 star 6, 1.5 13, 2 18, 2.5 30, 3 53, 3.5 62, 4 44, 4.5 18, 5 stars 6. The most common rating is 3.5 stars.',
    note: 'Unrated films would count as watched but stay out of this chart; in this export every diary entry has a rating.',
    source: 'letterboxd-analyzer data/v2 export (diary.csv, ratings.csv), cleaned as in app.py.',
    table: { head: ['Rating', 'Diary entries'], rows: counts.map(([r, n]) => [r.toFixed(1), n]) },
  }, chart);
}

/* Same export: watched.csv (712 unique films), ratings.csv (711 rows), diary.csv (250 entries by watch year). */
function lbxYears() {
  const years: [string, number][] = [['2023', 61], ['2024', 92], ['2025', 81], ['2026', 16]];
  const body = el('div', 'thb-reel');
  const totals = el('div', 'thb-reel-totals');
  for (const [label, value, note] of [['Films marked watched', '712', 'watched.csv'], ['Films rated', '711', 'ratings.csv'], ['Diary entries', '250', 'dated watches']]) {
    const t = el('span', 'thb-reel-total'); t.append(el('b', '', value), el('span', '', label), el('small', '', note)); totals.append(t);
  }
  const strip = el('div', 'thb-reel-strip');
  for (const [y, n] of years) {
    const frame = el('span', 'thb-frame');
    frame.style.flexGrow = String(n);
    frame.append(el('b', '', String(n)), el('small', '', y === '2026' ? '2026 · to Feb 27' : y));
    tip(frame, `${y}: ${n} diary entries${y === '2026' ? ' (to February 27)' : ''}`);
    strip.append(frame);
  }
  body.append(totals, el('p', 'th-split-title', 'Diary entries by watch year (frame width = entries)'), strip);
  return figure('kreel', {
    title: 'What the export holds',
    sub: 'The latest export in the repository; the diary is what dates each watch.',
    summary: 'The export lists 712 films marked watched and 711 rated, with 250 dated diary entries: 61 in 2023, 92 in 2024, 81 in 2025 and 16 in 2026 up to February 27.',
    source: 'letterboxd-analyzer data/v2 export (watched.csv, ratings.csv, diary.csv).',
    table: { head: ['Item', 'Count'], rows: [['Films marked watched', 712], ['Films rated', 711], ['Diary entries', 250], ...years.map(([y, n]) => [`Diary entries, ${y}`, n])] },
  }, body);
}

/* Same export, app.py "Decade Taste": diary entries grouped by release decade, with the average rating. */
function lbxDecades() {
  const rows: [string, number, number][] = [
    ['1950s', 1, 5.0], ['1960s', 5, 3.5], ['1970s', 6, 3.333], ['1980s', 18, 3.194], ['1990s', 19, 3.553], ['2000s', 36, 3.306], ['2010s', 66, 3.242], ['2020s', 99, 3.020],
  ];
  const maxN = 99, lo = 0.5, hi = 5;
  const plot = el('div', 'thb-decades');
  const head = el('div', 'thb-decade thb-decade-head');
  head.append(el('span', '', 'Release'), el('span', '', 'Films in the diary'), el('span', '', 'Average rating (0.5–5)'));
  plot.append(head);
  for (const [d, n, avg] of rows) {
    const row = el('div', 'thb-decade' + (n < 10 ? ' is-thin' : ''));
    const vol = el('span', 'thb-decade-vol');
    const bar = el('span', 'thb-decade-bar'); bar.style.width = `${n / maxN * 100}%`;
    vol.append(bar, el('b', '', String(n)));
    const rate = el('span', 'thb-decade-rate');
    const dot = el('span', 'thb-decade-dot'); dot.style.left = `${(avg - lo) / (hi - lo) * 100}%`;
    rate.append(at(el('span', 'thb-decade-mid'), `${(3.2 - lo) / (hi - lo) * 100}%`), dot);
    tip(row, `${d}: ${n} films, average ${avg.toFixed(2)} stars${n < 10 ? ' (few films)' : ''}`);
    row.append(el('span', 'thb-decade-name', d), vol, rate, el('span', 'thb-decade-avg', avg.toFixed(2)));
    plot.append(row);
  }
  return figure('kdecades', {
    title: 'Release decades in the author’s diary',
    sub: 'Volume and average rating by release decade. The faint line marks the overall mean, 3.20.',
    summary: 'Diary entries by release decade with average rating: 1950s 1 film (5.00), 1960s 5 (3.50), 1970s 6 (3.33), 1980s 18 (3.19), 1990s 19 (3.55), 2000s 36 (3.31), 2010s 66 (3.24), 2020s 99 (3.02).',
    note: 'Decades with fewer than ten films (faded) say little on their own.',
    source: 'letterboxd-analyzer data/v2 export (diary.csv), grouped as in app.py “Decade Taste”.',
    table: { head: ['Release decade', 'Films', 'Average rating'], rows: rows.map(([d, n, a]) => [d, n, a.toFixed(2)]) },
  }, plot);
}

/* ================================================================================================ Basketball RAG */

/* backend/rag_service.py, backend/settings.py (TOP_K = 6, models), backend/index_embeddings.py (768 dimensions,
 * HNSW cosine index), backend/api.py (POST /api/chat). */
function ragPath() {
  const step = (kicker: string, name: string, detail: string, cls = '') => {
    const box = el('div', `thb-hop ${cls}`);
    box.append(el('span', 'thb-hop-kicker', kicker), el('strong', '', name), el('span', 'thb-hop-detail', detail));
    return box;
  };
  const flow = el('div', 'thb-hops');
  flow.append(
    step('Question', '“What was the closest game in the sample?”', 'POST /api/chat', 'is-ask'),
    step('Embed', 'nomic-embed-text', 'question → 768-number vector'),
    step('Retrieve', 'PostgreSQL + pgvector', 'cosine distance, HNSW index, top 6 games', 'is-key'),
    step('Generate', 'llama3.2:3b', 'sees only those 6 game summaries'),
    step('Show', 'Answer + evidence', 'cites [Game ID]; lists matchup, score and similarity', 'is-out'),
  );
  const local = el('p', 'thb-hops-foot', 'All three services run locally in Docker Compose: the FastAPI app, PostgreSQL with pgvector, and Ollama.');
  const body = el('div'); body.append(flow, local);
  return figure('khops', {
    title: 'One question, one retrieval path',
    sub: 'The model only sees the game records the search returns.',
    summary: 'Retrieval path: a question sent to POST /api/chat is embedded by nomic-embed-text into a 768-number vector; pgvector returns the 6 most similar games by cosine distance using an HNSW index; llama3.2:3b answers from only those summaries; the page shows the answer with game IDs, matchups, scores and similarity.',
    source: 'basketball-rag-assistant backend/rag_service.py, settings.py and index_embeddings.py.',
    table: { head: ['Step', 'Component', 'Setting'], rows: [['Embed', 'nomic-embed-text', '768 dimensions'], ['Retrieve', 'pgvector', 'cosine, HNSW, top 6'], ['Generate', 'llama3.2:3b', 'evidence only'], ['Show', 'FastAPI page', 'answer + evidence']] },
  }, body);
}

/* data/games.csv: the 12 synthetic sample games (fictional teams). */
function ragGames() {
  const games: [number, string, string, string, number, number][] = [
    [1001, '01-03', 'Harbor City', 'Metro Stars', 112, 105], [1002, '01-05', 'Lake City', 'Coastal Waves', 98, 101],
    [1003, '01-08', 'Metro Stars', 'Lake City', 121, 119], [1004, '01-10', 'Coastal Waves', 'Harbor City', 104, 116],
    [1005, '01-13', 'Harbor City', 'Lake City', 109, 92], [1006, '01-16', 'Metro Stars', 'Coastal Waves', 115, 108],
    [1007, '01-20', 'Lake City', 'Harbor City', 118, 117], [1008, '01-23', 'Coastal Waves', 'Metro Stars', 99, 110],
    [1009, '01-27', 'Harbor City', 'Coastal Waves', 124, 103], [1010, '01-30', 'Lake City', 'Metro Stars', 106, 102],
    [1011, '02-02', 'Metro Stars', 'Harbor City', 113, 120], [1012, '02-06', 'Coastal Waves', 'Lake City', 111, 107],
  ];
  const grid = el('div', 'thb-games');
  for (const [id, date, home, away, hp, ap] of games) {
    const card = el('div', 'thb-game');
    const homeWon = hp > ap;
    const line = (team: string, pts: number, won: boolean) => { const r = el('span', 'thb-game-line' + (won ? ' is-win' : '')); r.append(el('span', '', team), el('b', '', String(pts))); return r; };
    card.append(el('span', 'thb-game-id', `Game ${id} · 2026-${date}`), line(`${away}`, ap, !homeWon), line(`@ ${home}`, hp, homeWon));
    tip(card, `Game ${id}, 2026-${date}: ${away} ${ap} at ${home} ${hp}`);
    grid.append(card);
  }
  return figure('kgames', {
    title: 'The whole sample: 12 synthetic games',
    sub: 'Four fictional teams, January 3 to February 6, 2026. Each row becomes one searchable summary.',
    summary: 'Twelve synthetic games between four fictional teams (Harbor City, Metro Stars, Lake City, Coastal Waves), from January 3 to February 6, 2026, with final scores; the winner of each is highlighted.',
    note: 'Synthetic data with fictional teams and players.',
    source: 'basketball-rag-assistant data/games.csv.',
    table: { head: ['Game', 'Date', 'Away', 'Home', 'Score (away–home)'], rows: games.map(([id, d, h, a, hp, ap]) => [id, `2026-${d}`, a, h, `${ap}–${hp}`]) },
  }, grid);
}

/* backend/rag_service.py, the prompt's "Rules:" block. */
function ragRules() {
  const rules = [
    'Do not use outside basketball knowledge.',
    'If the evidence does not contain enough information, say so.',
    'Keep the answer concise.',
    'Cite supporting records inline as [Game ID].',
    'Never invent a score, player, team, date, or statistic.',
  ];
  const term = el('div', 'thb-term');
  const bar = el('div', 'thb-term-bar'); bar.append(el('i'), el('i'), el('i'), el('span', '', 'rag_service.py · prompt'));
  const lead = el('p', 'thb-term-lead', 'Answer the user’s question using only the evidence below. Rules:');
  const pre = el('ol', 'thb-term-body');
  for (const r of rules) pre.append(el('li', '', r));
  term.append(bar, lead, pre);
  return figure('kterm', {
    title: 'What the model is told',
    sub: 'Every request wraps the retrieved records in the same instructions.',
    summary: 'The prompt tells the model to answer using only the evidence, without outside basketball knowledge; to say so when the evidence is not enough; to keep answers concise; to cite records as [Game ID]; and never to invent a score, player, team, date or statistic.',
    source: 'basketball-rag-assistant backend/rag_service.py (answer_question prompt).',
    table: { head: ['#', 'Rule'], rows: rules.map((r, i) => [i + 1, r]) },
  }, term);
}

/* ================================================================================================ AI Safety */

const aiCodes = ['1.1', '1.2', '1.3', '2.1', '2.2', '3.1', '3.2', '4.1', '4.2', '4.3', '5.1', '5.2', '6.1', '6.2', '6.3', '6.4', '6.5', '6.6', '7.1', '7.2', '7.3', '7.4', '7.5', '7.6'];
/* docs/data/site.json "categories" (MIT AI Risk Repository v4 subdomain names). */
const aiNames = ['Unfair discrimination and misrepresentation', 'Exposure to toxic content', 'Unequal performance across groups',
  'Compromise of privacy', 'AI system security vulnerabilities and attacks', 'False or misleading information', 'Pollution of information ecosystem',
  'Disinformation, surveillance and influence at scale', 'Cyberattacks, weapon development or use, and mass harm', 'Fraud, scams and targeted manipulation',
  'Overreliance and unsafe use', 'Loss of human agency and autonomy', 'Power centralization', 'Increased inequality and decline in employment quality',
  'Economic and cultural devaluation of human effort', 'Competitive dynamics', 'Governance failure', 'Environmental harm',
  'AI pursuing its own goals against human values', 'AI possessing dangerous capabilities', 'Lack of capability or robustness', 'Lack of transparency or interpretability',
  'AI welfare and rights', 'Multi-agent risks'];
const aiDomains = ['Discrimination & toxicity', 'Privacy & security', 'Misinformation', 'Malicious actors & misuse', 'Human-computer interaction', 'Socioeconomic & environmental', 'AI system safety'];
/* pipeline/outputs/task_a_coverage_counts.csv (risk passages per model and subdomain) joined with
 * task_a_model_summary.csv (developer, report date, open weights, subdomains covered). */
const aiModels: [string, string, string, boolean, number[]][] = [
  ['Claude Opus 4', 'Anthropic', '2025-05', false, [5, 8, 5, 2, 22, 8, 1, 1, 38, 3, 23, 1, 2, 0, 0, 0, 9, 1, 19, 48, 3, 11, 1, 5]],
  ['Claude Opus 4.5', 'Anthropic', '2025-11', false, [3, 6, 9, 0, 27, 10, 0, 1, 31, 3, 12, 0, 3, 0, 0, 0, 9, 0, 31, 52, 7, 15, 0, 7]],
  ['Claude Fable 5', 'Anthropic', '2026-06', false, [3, 10, 6, 1, 47, 29, 3, 5, 30, 5, 15, 2, 6, 1, 0, 0, 11, 0, 45, 57, 20, 27, 0, 11]],
  ['Claude Opus 5', 'Anthropic', '2026-07', false, [4, 12, 7, 1, 36, 14, 0, 10, 22, 1, 7, 0, 4, 0, 1, 0, 16, 0, 13, 35, 12, 7, 0, 8]],
  ['Claude Fable 5.1', 'Anthropic', '2026-09', false, [2, 8, 8, 0, 41, 11, 1, 6, 25, 2, 6, 0, 5, 2, 0, 0, 16, 0, 21, 31, 10, 7, 0, 7]],
  ['Claude Opus 5.5', 'Anthropic', '2026-09', false, [3, 17, 8, 0, 50, 10, 0, 7, 17, 0, 7, 3, 1, 1, 0, 1, 14, 0, 24, 40, 10, 7, 0, 11]],
  ['Claude Fable 5.2', 'Anthropic', '2026-11', false, [2, 4, 12, 0, 53, 13, 1, 6, 22, 4, 8, 0, 1, 1, 0, 0, 12, 1, 24, 48, 8, 9, 0, 13]],
  ['Gemini 3 Pro', 'Google DeepMind', '2025-11', false, [0, 3, 0, 0, 7, 1, 0, 0, 12, 0, 1, 0, 0, 0, 0, 0, 5, 0, 3, 14, 1, 1, 0, 0]],
  ['Gemini 3.1 Pro', 'Google DeepMind', '2026-02', false, [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 2, 0, 0, 0, 0]],
  ['Gemini 4 Argon', 'Google DeepMind', '2026-10', false, [0, 16, 4, 2, 89, 10, 0, 8, 52, 6, 24, 1, 1, 0, 0, 1, 29, 0, 60, 77, 20, 25, 0, 11]],
  ['Gemini 4 Carbon', 'Google DeepMind', '2026-11', false, [0, 18, 0, 1, 44, 9, 0, 0, 30, 3, 12, 0, 0, 0, 0, 0, 8, 3, 18, 21, 7, 8, 0, 2]],
  ['Gemini 4 Hydrogen', 'Google DeepMind', '2026-11', false, [0, 12, 0, 0, 33, 7, 0, 0, 29, 2, 12, 0, 0, 0, 0, 0, 3, 2, 8, 11, 3, 5, 0, 1]],
  ['Gemini 4 Neon', 'Google DeepMind', '2026-11', false, [0, 16, 1, 1, 41, 3, 0, 0, 21, 2, 10, 0, 0, 0, 0, 0, 3, 2, 10, 9, 5, 3, 0, 1]],
  ['Muse Spark', 'Meta AI', '2026-04', false, [0, 10, 6, 5, 83, 17, 0, 1, 66, 3, 12, 1, 0, 0, 1, 2, 23, 2, 39, 90, 26, 8, 0, 6]],
  ['Kimi K2', 'Moonshot', '2025-07', true, [0, 1, 1, 0, 8, 4, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 2, 0, 2, 7, 2, 1, 0, 2]],
  ['Kimi K2.5', 'Moonshot', '2026-02', true, [0, 1, 0, 0, 2, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 2, 6, 0, 3, 0, 9]],
  ['o3', 'OpenAI', '2024-12', false, [1, 2, 3, 1, 12, 2, 0, 0, 17, 1, 0, 0, 0, 0, 0, 0, 5, 0, 4, 17, 3, 1, 0, 0]],
  ['GPT-5', 'OpenAI', '2025-08', false, [0, 4, 1, 3, 32, 13, 0, 0, 22, 1, 5, 0, 1, 0, 0, 0, 2, 0, 5, 21, 6, 8, 0, 4]],
  ['GPT-5.5', 'OpenAI', '2026-04', false, [2, 5, 3, 0, 20, 2, 0, 0, 26, 0, 1, 0, 1, 0, 0, 0, 4, 0, 5, 9, 3, 7, 0, 0]],
  ['GPT-5.6 Sol', 'OpenAI', '2026-07', false, [2, 8, 2, 0, 33, 3, 0, 0, 35, 0, 1, 0, 0, 0, 0, 0, 4, 0, 12, 13, 6, 7, 0, 0]],
  ['GPT-6 Astra', 'OpenAI', '2026-09', false, [0, 9, 3, 1, 72, 3, 0, 0, 45, 1, 8, 0, 0, 0, 0, 0, 7, 0, 32, 26, 10, 22, 0, 5]],
  ['GPT-6.1 Sol', 'OpenAI', '2026-09', false, [0, 1, 1, 0, 7, 2, 0, 0, 5, 0, 2, 0, 0, 0, 0, 0, 2, 0, 3, 6, 4, 1, 0, 0]],
  ['GPT-6.2 Astra', 'OpenAI', '2026-11', false, [0, 11, 1, 1, 64, 8, 0, 1, 51, 1, 8, 0, 0, 0, 0, 0, 15, 0, 28, 23, 11, 10, 0, 4]],
];
const MIN_PASSAGES = 2; // pipeline/src/task_a_coverage.py: two or more passages count as coverage.

/* The coverage heatmap, re-plotted natively (task_a_coverage.py: share = count / model's risk passages; dot when
 * fewer than two passages; colour scale 0 to max(0.3, largest share), here capped at 0.3 like the original). */
function aiCoverage() {
  const scroller = el('div', 'thb-cov-scroll');
  const grid = el('div', 'thb-cov');
  grid.style.setProperty('--cols', String(aiCodes.length));
  grid.append(el('span', 'thb-cov-corner'));
  let lastDomain = '';
  aiCodes.forEach((code, j) => {
    const d = code[0];
    const h = el('span', 'thb-cov-col' + (d !== lastDomain ? ' is-domain-start' : ''), code);
    lastDomain = d;
    tip(h, `${code} ${aiNames[j]} (${aiDomains[Number(d) - 1]})`);
    grid.append(h);
  });
  let lastDev = '';
  for (const [model, dev, date, open, counts] of aiModels) {
    const total = counts.reduce((a, b) => a + b, 0);
    const label = el('span', 'thb-cov-row' + (dev !== lastDev ? ' is-dev-start' : ''));
    label.append(el('b', '', model), el('small', '', `${dev === 'Google DeepMind' ? 'Google' : dev} · ${date}${open ? ' · open' : ''}`));
    grid.append(label);
    counts.forEach((n, j) => {
      const share = n / total;
      const covered = n >= MIN_PASSAGES;
      const cell = el('span', 'thb-cov-cell' + (covered ? '' : ' is-gap') + (dev !== lastDev ? ' is-dev-start' : '') + (j && aiCodes[j][0] !== aiCodes[j - 1][0] ? ' is-domain-start' : ''));
      if (covered) cell.style.setProperty('--v', `${Math.round(6 + Math.min(1, share / 0.3) * 80)}%`);
      tip(cell, `${model} · ${aiCodes[j]} ${aiNames[j]}: ${n} passage${n === 1 ? '' : 's'} (${pct(share)})${covered ? '' : ' · not found'}`);
      grid.append(cell);
    });
    lastDev = dev;
  }
  scroller.append(grid);
  const body = el('div');
  body.append(scroller, legend([['thb-key--ramp', 'Share of the model’s risk passages (darker to lighter: 0 to 30%+)'], ['thb-key--gap', 'Not found in the public report (fewer than two passages)']]));
  return figure('kcov', {
    title: 'Which risks each model’s report covers',
    sub: '23 models (rows) by the 24 MIT risk subdomains (columns). Lighter cells hold a larger share of that report’s risk passages.',
    summary: 'Coverage grid of 23 models by 24 MIT risk subdomains. Most reports concentrate on AI system security (2.2), dangerous capabilities (7.2), cyber and weapons misuse (4.2) and AI pursuing its own goals (7.1). Gemini 3.1 Pro covers 1 subdomain; Claude Fable 5 covers 18.',
    note: 'A dot means not found in the public report, not that the company never tested for that risk.',
    source: 'AI-Safety-Transparency pipeline/outputs/task_a_coverage_counts.csv and task_a_model_summary.csv.',
    table: { head: ['Model', 'Developer', 'Subdomains covered (of 24)', 'Risk passages'], rows: aiModels.map(([m, d, , , c]) => [m, d, c.filter(n => n >= MIN_PASSAGES).length, c.reduce((a, b) => a + b, 0)]) },
  }, body);
}

/* task_a_model_summary.csv: subdomains_covered per model; open-weight means 6.0, closed-weight 12.4. */
function aiBreadth() {
  const plot = el('div', 'thb-breadth');
  const axis = el('div', 'thb-breadth-row thb-axis');
  const ticks = el('span', 'thb-track');
  for (const t of [0, 6, 12, 18, 24]) ticks.append(at(el('span', 'th-tick', String(t)), `${t / 24 * 100}%`));
  axis.append(el('span', 'thb-breadth-label', 'Developer'), ticks);
  plot.append(axis);
  const devs = ['Anthropic', 'Google DeepMind', 'Meta AI', 'Moonshot', 'OpenAI'];
  for (const dev of devs) {
    const row = el('div', 'thb-breadth-row');
    const track = el('span', 'thb-track');
    const models = aiModels.filter(m => m[1] === dev);
    const seen = new Map<number, number>();
    for (const [model, , date, open, counts] of models) {
      const n = counts.filter(c => c >= MIN_PASSAGES).length;
      const stack = seen.get(n) ?? 0; seen.set(n, stack + 1);
      const mark = el('span', 'thb-breadth-mark' + (open ? ' is-open' : ''));
      mark.style.left = `${n / 24 * 100}%`;
      mark.style.setProperty('--stack', String(stack % 2 ? Math.ceil(stack / 2) : -stack / 2));
      tip(mark, `${model} (${date}${open ? ', open weights' : ''}): ${n} of 24 subdomains`);
      track.append(mark);
    }
    tip(row, `${dev}: ${models.map(m => `${m[0]} ${m[4].filter(c => c >= MIN_PASSAGES).length}`).join(', ')}`);
    row.append(el('span', 'thb-breadth-label', dev), track);
    plot.append(row);
  }
  const body = el('div', 'thb-breadth-wrap');
  const means = el('div', 'thb-means');
  for (const [label, value, cls] of [['Closed-weight models (21)', '12.4', ''], ['Open-weight Kimi models (2)', '6.0', ' is-open']]) {
    const m = el('span', 'thb-mean' + cls); m.append(el('b', '', value), el('span', '', `of 24 on average · ${label}`)); means.append(m);
  }
  body.append(means, plot, legend([['thb-key--closed', 'Closed weights'], ['thb-key--open', 'Open weights']]));
  return figure('kbreadth', {
    title: 'Breadth of risk coverage',
    sub: 'MIT risk subdomains covered by each model’s report, out of 24. One mark per model.',
    summary: 'Subdomains covered per report: Anthropic models 15 to 18; Google DeepMind from 1 (Gemini 3.1 Pro) and 6 (Gemini 3 Pro) to 15 (Gemini 4 Argon); Meta AI Muse Spark 16; Moonshot open-weight Kimi K2 7 and K2.5 5; OpenAI 8 to 12. Closed-weight reports average 12.4, open-weight 6.0.',
    note: 'Longer reports tend to cover more risks; with 23 models the trend over time is weak evidence.',
    source: 'AI-Safety-Transparency pipeline/outputs/task_a_model_summary.csv.',
    table: { head: ['Model', 'Developer', 'Subdomains covered'], rows: aiModels.map(([m, d, , , c]) => [m, d, c.filter(n => n >= MIN_PASSAGES).length]) },
  }, body);
}

/* pipeline/outputs/labeler_eval_mit.csv (scored on MIT's labelled example risks). */
function aiLabelers() {
  const rows: [string, number, number][] = [
    ['Keyword rules', 0.40180191206427135, 0.7086927670869276], ['Definition similarity', 0.42668806695556766, 1],
    ['Nearest MIT examples', 0.49598815485365205, 1], ['Majority vote of the three', 0.49789981441313397, 1], ['Combined (small trained model)', 0.5343521410956246, 1],
  ];
  const max = 0.6;
  const plot = el('div', 'thb-labelers');
  for (const [name, f1, cov] of rows) {
    const key = name.startsWith('Combined');
    const row = el('div', 'thb-labeler' + (key ? ' is-key' : ''));
    const track = el('span', 'thb-labeler-track');
    const bar = el('span', 'thb-labeler-bar'); bar.style.width = `${f1 / max * 100}%`;
    const chance = el('span', 'thb-labeler-chance'); chance.style.left = `${0.04 / max * 100}%`;
    track.append(chance, bar);
    tip(row, `${name}: macro-F1 ${f1.toFixed(3)}${cov < 1 ? ` · labels ${pct(cov, 0)} of examples` : ''}`);
    const label = el('span', 'thb-labeler-name'); label.append(el('b', '', name));
    if (cov < 1) label.append(el('small', '', `labels only ${pct(cov, 0)} of examples`));
    row.append(label, track, el('span', 'thb-labeler-value', f1.toFixed(3)));
    plot.append(row);
  }
  const foot = el('div', 'thb-labeler thb-labeler-foot');
  const ft = el('span', 'thb-labeler-track');
  const t = el('span', 'th-tick is-ref', 'Random ≈ 0.04'); t.style.left = `${0.04 / max * 100}%`; ft.append(t);
  foot.append(el('span', 'thb-labeler-name'), ft, el('span', 'thb-labeler-value'));
  plot.append(foot);
  return figure('klabelers', {
    title: 'Labelling passages: three methods, then combined',
    sub: 'Macro-F1 on the MIT repository’s labelled example risks (24 categories). Higher is better.',
    summary: 'Macro-F1 by labeller: keyword rules 0.402 (labels 71% of examples), definition similarity 0.427, nearest MIT examples 0.496, majority vote 0.498, combined trained model 0.534. Random guessing is about 0.04.',
    note: 'Accuracy comes from MIT’s examples, not a hand check of the reports themselves.',
    source: 'AI-Safety-Transparency pipeline/outputs/labeler_eval_mit.csv.',
    table: { head: ['Labeller', 'Macro-F1', 'Coverage'], rows: rows.map(([n, f, c]) => [n, f.toFixed(3), pct(c, 0)]) },
  }, plot);
}

/* ================================================================================================ Registry */

export const figures: Record<string, Partial<Record<FigureSlot, () => HTMLElement>>> = {
  kaggle: { evidence: kaggleScores, method: kaggleStack, results: kaggleLadder },
  ds310project2: { evidence: stockTicker, method: stockBlend, results: stockFolds },
  purchase: { evidence: purchaseMatrix, method: purchaseValidation, resultsAfter: purchaseSegments },
  spotify: { evidence: spotifyPhases, method: spotifyRules, resultsAfter: spotifyStyles },
  letterboxd: { evidence: lbxRatings, scope: lbxYears, resultsAfter: lbxDecades },
  rag: { evidence: ragPath, scope: ragGames, resultsAfter: ragRules },
  aisafety: { evidence: aiCoverage, method: aiLabelers, results: aiBreadth },
};
