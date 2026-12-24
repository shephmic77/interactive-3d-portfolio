/* Per-project visual themes for the project card (themes round 1, 2026-12-23).
 *
 * The card skeleton never changes: header layout, tab bar and order, the "At a glance" numbers row and the footer
 * buttons are the same on every card. A theme only supplies colour, a very faint background texture, a header motif,
 * a section-heading glyph and chart colours. project-dive.ts writes them to the dialog as CSS custom properties and
 * `data-theme`; style.css (`.theme-v1`) consumes them.
 *
 * Projects without an entry fall back to a default derived from their species colour, which looks exactly like the
 * card did before themes existed. `?theme=off` (and `?ui=classic`) switch the whole system off; see index.html.
 *
 * Contrast (checked against the card glass, #0a2d40): every `accent` is >= 4.5:1 as text, every `onFill` is >= 4.5:1
 * on its `fill`. Chart palettes were run through the dataviz validator (CVD separation passes; scales are always
 * direct-labelled, never colour alone).
 */
import futwarCrest from './assets/futwar-crest.webp';
import { themes as batchAThemes } from './themes/batchA';
import { themes as batchBThemes } from './themes/batchB';
import { themes as batchCThemes } from './themes/batchC';
import { themes as goldgamerThemes } from './themes/goldgamer';

export type ProjectTheme = {
  /** Text-safe accent on the glass: tab underline, headings, key numbers' rule, links. */
  accent: string;
  /** Fill for the primary button and solid chart marks. */
  fill: string;
  /** Text on `fill`. */
  onFill: string;
  /** Second voice: chart contrast series and small highlights. */
  secondary: string;
  /** Hue mixed (at low strength) into the header wash and chart wells. */
  tint: string;
  /** Ordered chart series (fixed order, never cycled). */
  series: string[];
  /** Background texture for the whole card: a CSS background-image list, kept under ~4% visible ink. */
  texture?: string;
  textureSize?: string;
  /** Decoration drawn behind the header's right side (never under the title's first ~60%). */
  motif?: string;
  motifSize?: string;
  motifPosition?: string;
  motifOpacity?: number;
  /** 16×16 SVG used as a mask for the small glyph before each section heading. */
  glyph?: string;
};

const svg = (markup: string) => `url("data:image/svg+xml,${encodeURIComponent(markup.replace(/\s+/g, ' ').trim())}")`;

/* ---------------------------------------------------------------- FutWAR: tactics board, warrior-gorilla crest */
const pitchLines = svg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 240" fill="none" stroke="#f3e3c3" stroke-width="1.6" stroke-opacity=".55">
  <path d="M200 0V240"/><circle cx="200" cy="120" r="46"/><circle cx="200" cy="120" r="2.2" fill="#f3e3c3" fill-opacity=".3"/>
  <path d="M400 52H338V188H400M400 88H378V152H400"/><path d="M338 98A30 30 0 0 0 338 142"/>
  <path d="M0 6H400" stroke-dasharray="2 7"/>
</svg>`);
/* Mown-pitch bands: two alternating stripes, about 2% apart in lightness. */
const mownStripes = 'repeating-linear-gradient(90deg, #ffffff04 0 64px, #ffffff00 64px 128px)';

/* ---------------------------------------------------------------- GAS: topographic contours, search-radius rings */
const contours = svg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 360" fill="none" stroke="#9fe8dc" stroke-opacity=".07" stroke-width="1">
  <path d="M60 180c0-62 48-112 118-116 64-4 128 38 124 108-4 66-58 120-126 120S60 242 60 180Z"/>
  <path d="M96 182c0-42 34-80 84-82 46-2 88 28 86 76-2 46-40 84-88 84s-82-34-82-78Z"/>
  <path d="M132 184c0-24 20-46 50-46 26 0 50 18 48 44-2 26-22 46-50 46s-48-20-48-44Z"/>
  <path d="M166 186c0-9 8-16 18-16 9 0 16 7 15 15-1 9-8 15-17 15s-16-6-16-14Z"/>
  <path d="M-20 40c60-30 120 10 180-8s120-50 230-14"/><path d="M-20 330c70-26 130 14 200-4s110-40 200-6"/>
  <path d="M-20 70c50-20 90 4 140-6"/><path d="M250 360c20-30 60-40 130-36"/>
</svg>`);
const radiusRings = svg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 220 220" fill="none">
  <g stroke="#9fe8dc" stroke-opacity=".2"><circle cx="110" cy="110" r="104" stroke-dasharray="3 6"/><circle cx="110" cy="110" r="70"/><circle cx="110" cy="110" r="36"/>
  <path d="M110 0V220M0 110H220" stroke-opacity=".1"/></g>
  <path d="M110 92c-7 0-12 5-12 12 0 9 12 20 12 20s12-11 12-20c0-7-5-12-12-12Z" fill="#f2b84b" fill-opacity=".62"/>
  <circle cx="110" cy="104" r="4" fill="#0a2d40" fill-opacity=".8"/>
  <g fill="#f2b84b" fill-opacity=".45"><circle cx="58" cy="64" r="3"/><circle cx="166" cy="150" r="3"/><circle cx="150" cy="44" r="3"/></g>
</svg>`);

/* ---------------------------------------------------------------- Singapore: street grid, skyline, orchid */
const streetGrid = svg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 240" fill="none" stroke="#f1c9ec" stroke-opacity=".05">
  <path d="M0 40H240M0 104H240M0 150H240M0 212H240M36 0V240M92 0V240M150 0V240M196 0V240"/>
  <path d="M92 70H150M36 126H92M150 182H196M120 104V150M64 150V212M218 40V104" stroke-opacity=".035"/>
</svg>`);
const skyline = svg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 90" fill="#f1c9ec" fill-opacity=".12">
  <path d="M0 90V70h14V58h10v32h8V44h12v46h6V62h10V36l6-8 6 8v54h8V54h14v36h6V30h4V18h4v12h4v60h8V66h10v24h6V50h12v40h4V70h10v20Z"/>
  <path d="M190 90V48h14v42h6V58h12v32h6V40l7-6 7 6v50h6V62h12v28h6V52h10v38Z"/>
  <path d="M272 90V56h8v-8h6v8h8v34h6V64h12v26Z"/>
</svg>`);

const glyphs = {
  pitch: svg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" fill="none" stroke="#000" stroke-width="1.6"><rect x="1.5" y="3" width="13" height="10" rx="1.2"/><path d="M8 3v10"/><circle cx="8" cy="8" r="2.2"/></svg>`),
  pin: svg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16"><path d="M8 1.2a5 5 0 0 0-5 5c0 3.6 5 8.6 5 8.6s5-5 5-8.6a5 5 0 0 0-5-5Zm0 3a2 2 0 1 1 0 4 2 2 0 0 1 0-4Z" fill="#000" fill-rule="evenodd"/></svg>`),
  blocks: svg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" fill="#000"><rect x="1" y="7" width="4" height="8" rx=".6"/><rect x="6" y="2" width="4" height="13" rx=".6"/><rect x="11" y="5" width="4" height="10" rx=".6"/></svg>`),
};

export const projectThemes: Record<string, ProjectTheme> = {
  ...batchAThemes,
  futwar: {
    accent: '#ff6b78', fill: '#c8283c', onFill: '#fff6e6', secondary: '#f3e3c3', tint: '#c8283c',
    series: ['#ff6b78', '#f3e3c3', '#8aa3ad'],
    texture: mownStripes,
    motif: `url("${futwarCrest}"), ${pitchLines}`,
    motifSize: 'auto 72%, auto 100%', motifPosition: 'right 1.5rem bottom 0, right -2.5rem center', motifOpacity: .2,
    glyph: glyphs.pitch,
  },
  gas: {
    accent: '#6fd6c8', fill: '#6fd6c8', onFill: '#062130', secondary: '#f2b84b', tint: '#2fb3a3',
    /* Ordinal hazard scale: Low, Medium, High, Critical (always labelled). */
    series: ['#6cc7a8', '#ecc94b', '#f0843a', '#d8344a'],
    texture: contours, textureSize: '360px 360px',
    motif: radiusRings, motifSize: 'auto 150%', motifPosition: 'right -1.5rem center',
    glyph: glyphs.pin,
  },
  singapore: {
    accent: '#e892e0', fill: '#e892e0', onFill: '#062130', secondary: '#86d3a6', tint: '#c45bbb',
    /* Diverging pair for "above / below the reference" (neutral grey midpoint). */
    series: ['#f07a74', '#5b9be0', '#8fa4ad'],
    texture: streetGrid, textureSize: '240px 240px',
    motif: skyline, motifSize: 'auto 72%', motifPosition: 'right 1rem bottom 0',
    glyph: glyphs.blocks,
  },
  ...batchBThemes,
  ...batchCThemes,
  ...goldgamerThemes,
};

export const themesEnabled = () => document.documentElement.classList.contains('theme-v1');

/** The theme for a project: its own entry, or the neutral default built from its species colour. */
export function themeFor(id: string, color: string): ProjectTheme & { custom: boolean } {
  const own = projectThemes[id];
  if (own) return { ...own, custom: true };
  return { accent: color, fill: color, onFill: '#062130', secondary: color, tint: color, series: [color], custom: false };
}

const props = ['--dive-accent', '--th-fill', '--th-on-fill', '--th-2', '--th-tint', '--th-texture', '--th-texture-size',
  '--th-motif', '--th-motif-size', '--th-motif-pos', '--th-motif-opacity', '--th-glyph', '--th-s1', '--th-s2', '--th-s3', '--th-s4'];

/** Write a theme onto the card. With themes off this only sets the species accent, exactly as before. */
export function applyTheme(dialog: HTMLElement, id: string, color: string) {
  for (const prop of props) dialog.style.removeProperty(prop);
  if (!themesEnabled()) { delete dialog.dataset.theme; dialog.style.setProperty('--dive-accent', color); return; }
  const theme = themeFor(id, color);
  dialog.dataset.theme = theme.custom ? id : 'default';
  const set = (prop: string, value?: string) => { if (value) dialog.style.setProperty(prop, value); };
  set('--dive-accent', theme.accent); set('--th-fill', theme.fill); set('--th-on-fill', theme.onFill);
  set('--th-2', theme.secondary); set('--th-tint', theme.tint);
  set('--th-texture', theme.texture); set('--th-texture-size', theme.textureSize);
  set('--th-motif', theme.motif); set('--th-motif-size', theme.motifSize); set('--th-motif-pos', theme.motifPosition);
  if (theme.motifOpacity !== undefined) set('--th-motif-opacity', String(theme.motifOpacity));
  set('--th-glyph', theme.glyph);
  theme.series.slice(0, 4).forEach((value, index) => set(`--th-s${index + 1}`, value));
}
