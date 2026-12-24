import { projects, projectDetails, type Chart, type Project } from './project-content';
import { projectBriefs } from './project-briefs';
import { animalIcon, species } from './reef-species';
import { applyTheme, themesEnabled } from './project-themes';
import { bindFigureTooltips, extraCoveredByFigures, projectFigures, type FigureSlot } from './project-figures';
import './themes/batchA.css';
import './themes/batchB.css';
import './themes/batchC.css';
import './themes/goldgamer.css';

export { projects };

const dialog = document.querySelector<HTMLDialogElement>('#project-dive')!;
const navigation = document.querySelector<HTMLElement>('#dive-nav')!;
const content = document.querySelector<HTMLElement>('#dive-content')!;
const repository = document.querySelector<HTMLAnchorElement>('#dive-repo')!;
const grabber = dialog.querySelector<HTMLButtonElement>('.dive-grabber')!;
bindFigureTooltips(dialog);
/* Phone bottom sheet (round 4): it rests low enough to keep the framed animal in view and grows to nearly full
 * height once you scroll into the details (or tap the grabber); scrolling back to the top lets it settle again.
 * Desktop keeps the side card. Styles live in style.css (`data-sheet`). */
const sheetQuery = matchMedia('(max-width: 899.98px)');
let ignoreScroll = false;
let lastTop = 0;
function setSheet(full: boolean) {
  const value = full && sheetQuery.matches && document.documentElement.classList.contains('ui-v3');
  if (value) dialog.dataset.sheet = 'full'; else delete dialog.dataset.sheet;
  grabber.setAttribute('aria-expanded', String(value));
  grabber.setAttribute('aria-label', value ? 'Show the animal again' : 'Expand project details');
}
grabber.addEventListener('click', () => setSheet(dialog.dataset.sheet !== 'full'));
content.addEventListener('scroll', () => {
  const top = content.scrollTop;
  content.classList.toggle('is-scrolled', top > 4);
  if (ignoreScroll) { ignoreScroll = false; lastTop = top; return; }
  if (top > 24 && top > lastTop && dialog.dataset.sheet !== 'full') setSheet(true);
  else if (top <= 0 && lastTop > 0 && dialog.dataset.sheet === 'full') setSheet(false);
  lastTop = top;
}, { passive: true });
sheetQuery.addEventListener('change', () => { if (!sheetQuery.matches) setSheet(false); });
let returnFocus: HTMLElement | null = null;
let suppressClose = false;
let selectedProject = '';
let routeOwned = false;
let revealTimer = 0;

function writeRoute(project: string, section: string, push = false) {
  const url = new URL(location.href);
  url.searchParams.set('project', project);
  url.searchParams.set('section', section);
  const state = { ...history.state, reefProject: project };
  if (push) history.pushState(state, '', url); else history.replaceState(state, '', url);
}

function restoreFocus() {
  const target = returnFocus?.isConnected ? returnFocus : document.querySelector<HTMLElement>('#projects');
  target?.focus({ preventScroll: true });
}

export function closeProjectFromHistory() {
  if (dialog.open) { suppressClose = true; dialog.close(); }
}

dialog.addEventListener('close', () => {
  setSheet(false);
  if (suppressClose) { suppressClose = false; restoreFocus(); return; }
  if (routeOwned && history.state?.reefProject === selectedProject) history.back();
  else {
    const url = new URL(location.href); url.searchParams.delete('project'); url.searchParams.delete('section');
    history.replaceState(history.state, '', url);
  }
  restoreFocus();
});
dialog.addEventListener('click', event => {
  if (event.target !== dialog) return;
  const bounds = dialog.getBoundingClientRect();
  if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) dialog.close();
});

function element<K extends keyof HTMLElementTagNameMap>(tag: K, text?: string) {
  const node = document.createElement(tag);
  if (text) node.textContent = text;
  return node;
}

function section(title: string, entries: string[]) {
  const group = element('section');
  if (!entries.length) return group;
  const list = element('ul');
  for (const entry of entries) list.append(element('li', entry));
  if (title) group.append(element('h3', title));
  group.append(list);
  return group;
}

function pairs(title: string, entries: { label: string; value: string }[], className = '') {
  const group = element('section');
  if (!entries.length) return group;
  const list = element('dl');
  list.className = className;
  for (const { label, value } of entries) {
    const pair = element('div');
    pair.append(element('dt', label), element('dd', value));
    list.append(pair);
  }
  if (title) group.append(element('h3', title));
  group.append(list);
  return group;
}

function bars(items: { label: string; value: number; text: string }[], max: number) {
  const group = element('div');
  group.className = 'dive-bars';
  for (const item of items) {
    const row = element('div');
    const fill = element('span');
    fill.style.width = `${Math.max(0, Math.min(1, item.value / max)) * 100}%`;
    const track = element('div');
    track.className = 'dive-track';
    track.setAttribute('aria-hidden', 'true');
    track.append(fill);
    row.append(element('span', item.label), element('strong', item.text), track);
    group.append(row);
  }
  return group;
}

function workflow(steps: string[]) {
  const list = element('ol');
  list.className = 'dive-workflow';
  for (const [index, step] of steps.entries()) {
    const item = element('li');
    const number = element('span', String(index + 1).padStart(2, '0'));
    number.setAttribute('aria-hidden', 'true');
    item.append(number, element('strong', step));
    list.append(item);
  }
  return list;
}

function chartView(chart: Chart, prominent = false) {
  const figure = element('figure');
  figure.className = 'dive-chart';
  // Themed cards: a kind hook for the figure shell, and no generic inner heading ("Details", "Examples",
  // "Collection") under the figure's own title. With `?theme=off` or `?ui=classic` the markup is as before.
  const themed = themesEnabled();
  if (themed) figure.classList.add(`dive-chart--${chart.kind}`);
  figure.append(element('figcaption', chart.title));
  switch (chart.kind) {
    case 'gallery': {
      const gallery = element('div');
      gallery.className = 'dive-art-gallery';
      for (const item of chart.images) {
        const card = element('div');
        const image = element('img');
        image.src = item.src;
        image.alt = item.alt;
        image.loading = prominent ? 'eager' : 'lazy';
        image.decoding = 'async';
        image.width = 320; image.height = 380;
        card.append(image, element('p', item.caption));
        gallery.append(card);
      }
      figure.append(gallery);
      break;
    }
    case 'image': {
      const image = element('img');
      image.src = chart.src;
      image.alt = chart.alt;
      image.loading = prominent ? 'eager' : 'lazy';
      image.decoding = 'async';
      image.width = 1152; image.height = 747;
      image.className = 'dive-project-image';
      figure.append(image);
      break;
    }
    case 'board': {
      const board = element('div');
      board.className = 'dive-board';
      for (let row = 0; row < 8; row++) {
        for (let col = 0; col < 8; col++) {
          const unit = chart.pieces.find(piece => piece.row === row && piece.col === col);
          const cell = element('div', unit?.label);
          cell.className = 'dive-board-cell' + (unit ? ' ' + unit.side : '');
          if (row === 4) cell.classList.add('front-row');
          board.append(cell);
        }
      }
      figure.append(board);
      break;
    }
    case 'bars':
      figure.append(bars(chart.items, chart.max));
      break;
    case 'prob':
      for (const group of chart.groups) {
        const max = group.items.some(item => item.value > 1) ? 100 : 1;
        figure.append(element('h4', group.heading), bars(group.items.map(item => ({
          ...item, text: `${+(item.value / max * 100).toFixed(1)}%`,
        })), max));
      }
      break;
    case 'gauge':
      figure.append(bars([{ label: chart.label, text: chart.text, value: chart.value }], chart.max),
        element('p', chart.sub));
      break;
    case 'stack': {
      const total = chart.segments.reduce((sum, segment) => sum + segment.value, 0);
      figure.append(bars(chart.segments.map(segment => ({ ...segment, text: String(segment.value) })), total),
        pairs('Breakdown', chart.chips, 'dive-stats'));
      break;
    }
    case 'steps':
      figure.append(workflow(chart.steps));
      break;
    case 'matrix': {
      const table = element('table');
      const caption = element('caption', 'Each marked cell is a comparison in the project.');
      const header = table.createTHead().insertRow();
      header.append(element('th', 'Baseline'));
      for (const col of chart.cols) header.append(element('th', col));
      const body = table.createTBody();
      for (const row of chart.rows) {
        const tr = body.insertRow();
        const label = element('th', row);
        label.scope = 'row';
        tr.append(label);
        for (const _ of chart.cols) tr.append(element('td', 'Included'));
      }
      table.prepend(caption);
      figure.append(table);
      break;
    }
    case 'keys':
      figure.append(section(chart.knob, chart.keys));
      break;
    case 'contrast': {
      const compare = element('div');
      compare.className = 'dive-compare';
      compare.append(section(chart.from.heading, chart.from.items), section(chart.to.heading, chart.to.items));
      figure.append(compare);
      break;
    }
    case 'cards':
      figure.append(pairs(themed ? '' : 'Details', chart.items.map(item => ({ label: item.title, value: item.text }))));
      break;
    case 'shelf':
    case 'chat':
      figure.append(section(themed ? '' : chart.kind === 'shelf' ? 'Collection' : 'Examples', chart.items));
      break;
  }
  if ('note' in chart && chart.note) figure.append(element('p', chart.note));
  return figure;
}

export function openProject(project: Project, options: { fromHistory?: boolean; section?: string; trigger?: HTMLElement } = {}) {
  const alreadyOpen = dialog.open;
  if (!alreadyOpen) returnFocus = options.trigger ?? (document.activeElement instanceof HTMLElement ? document.activeElement : null);
  if (!options.fromHistory) routeOwned = !alreadyOpen;
  else if (!alreadyOpen) routeOwned = false;
  selectedProject = project.id;
  const details = projectDetails[project.id];
  const brief = projectBriefs[project.id];
  // Theme (themes round 1): accent, texture, motif and chart colours. The card's structure is identical for every
  // project; with `?theme=off` or `?ui=classic` this sets only the species accent, as before.
  applyTheme(dialog, project.id, project.color);
  const themed = themesEnabled();
  const figures = themed ? projectFigures[project.id] ?? {} : {};
  // With themes on, skip the plain `extra` chart when a themed figure already shows the same content.
  const extra = details.extra && !(themed && extraCoveredByFigures.has(project.id)) ? details.extra : undefined;
  const figure = (slot: FigureSlot) => figures[slot] ? [figures[slot]!()] : [];
  dialog.querySelector('#dive-index')!.textContent =
    `Dive log ${String(projects.indexOf(project) + 1).padStart(2, '0')} · ${project.category}`;
  const speciesLine = dialog.querySelector('#dive-species')!;
  speciesLine.replaceChildren(animalIcon(project.id), document.createTextNode(species[project.id]));
  dialog.querySelector('#dive-title')!.textContent = project.name;
  dialog.querySelector('#dive-tagline')!.textContent = details.tagline;
  dialog.querySelector('#dive-status')!.textContent = project.status || details.kicker || '';
  dialog.querySelector('#dive-credit')!.textContent = details.credit || details.repoNote || '';
  repository.hidden = !project.link;
  if (project.link) repository.href = project.link;
  else repository.removeAttribute('href');

  const labels = details.labels;
  const quickRead = element('section');
  quickRead.className = 'dive-brief';
  quickRead.append(element('h3', 'Project summary'), element('p', brief.summary));
  const mediaEvidence = (details.graphics?.overview ?? []).find(chart => ['image', 'gallery'].includes(chart.kind));
  const evidence = mediaEvidence ?? details.chart;
  const overviewExtras = () => (details.graphics?.overview ?? []).filter(chart => chart !== mediaEvidence).map(chart => chartView(chart));
  const tools = () => {
    const group = section('Tools', details.tools ?? project.tools);
    if (themed) group.classList.add('dive-tools');
    return group;
  };
  const panels = [
    { key: 'overview', title: details.tabs?.overview || 'Overview', available: true, render: () => [
      quickRead,
      ...(figures.evidence ? figure('evidence') : [chartView(evidence, true)]),
      pairs('At a glance', details.stats ?? [], 'dive-stats'),
      ...(brief.flow.length ? [element('h3', 'How it works'), workflow(brief.flow)] : []),
      element('h3', 'Project background'),
      ...details.overview.map(text => element('p', text)),
      section(labels?.question || 'Research question', details.question ? [details.question] : []),
      section(labels?.data || 'Data and scope', details.data),
      ...figure('scope'),
      // Themed cards keep figures with the story: extra Overview charts come before the closing Tools list.
      ...(themed ? overviewExtras() : []),
      tools(),
      ...(themed ? [] : overviewExtras()),
    ] },
    { key: 'method', title: details.tabs?.method || 'Method', available: !!(details.method?.length || details.details?.length), render: () => [
      ...figure('method'),
      pairs(labels?.method || 'Approach', (details.method ?? []).map(step => ({ label: step.title, value: step.text }))),
      pairs(labels?.details || 'Design choices', (details.details ?? []).map(item => ({ label: item.term, value: item.text }))),
      ...(details.graphics?.method ?? []).map(chart => chartView(chart)),
    ] },
    { key: 'results', title: details.tabs?.results || 'Results', available: true, render: () => [
      section(labels?.findings || details.titles?.results || 'Findings', details.findings),
      ...(figures.results ? figure('results') : [chartView(details.chart)]),
      ...figure('resultsAfter'),
      ...(extra ? [chartView(extra)] : []),
      ...(details.graphics?.results ?? []).map(chart => chartView(chart)),
    ] },
    { key: 'limits', title: details.tabs?.limits || 'Limits & files', available: !!(details.limits?.length || details.learned?.length || details.next?.length || details.files?.length),
      render: () => [
        section(labels?.limits || 'Limitations', details.limits ?? []),
        section(labels?.learned || 'Lessons', details.learned ?? []),
        section(labels?.next || 'Next steps', details.next ?? []),
        pairs(labels?.files || 'Files to explore', (details.files ?? []).map(file => ({ label: file.path, value: file.text }))),
      ] },
  ];
  navigation.replaceChildren();
  const available = panels.filter(item => item.available);
  const buttons: HTMLButtonElement[] = [];
  function activate(index: number, updateRoute = true) {
    const panel = available[index];
    for (const [i, button] of buttons.entries()) { button.setAttribute('aria-selected', String(i === index)); button.tabIndex = i === index ? 0 : -1; }
    content.setAttribute('aria-labelledby', `dive-tab-${panel.key}`);
    const credit = details.credit || details.repoNote;
    const creditNote = credit ? element('p', credit) : null;
    // Phones show the credit line at the end of each section instead of in the short footer (style.css).
    if (creditNote) creditNote.className = 'dive-credit-inline';
    if (content.scrollTop) ignoreScroll = true;
    content.replaceChildren(...panel.render(), ...(creditNote ? [creditNote] : [])); content.scrollTop = 0;
    content.classList.remove('is-scrolled'); lastTop = 0;
    content.dataset.section = panel.key;
    // Keep the selected tab in view when a phone's tab row scrolls sideways.
    const tab = buttons[index], row = navigation;
    const left = tab.offsetLeft - row.offsetLeft;
    if (left < row.scrollLeft || left + tab.offsetWidth > row.scrollLeft + row.clientWidth - 24) row.scrollLeft = left - 16;
    if (updateRoute) writeRoute(project.id, panel.key);
  }
  for (const [index, panel] of available.entries()) {
    const button = element('button', panel.title);
    button.type = 'button';
    button.id = `dive-tab-${panel.key}`; button.setAttribute('role', 'tab');
    button.setAttribute('aria-controls', 'dive-content');
    button.addEventListener('click', () => activate(index));
    button.addEventListener('keydown', event => {
      if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
      event.preventDefault();
      const next = event.key === 'Home' ? 0 : event.key === 'End' ? available.length - 1 : (index + (event.key === 'ArrowRight' ? 1 : -1) + available.length) % available.length;
      activate(next); buttons[next].focus();
    });
    buttons.push(button); navigation.append(button);
  }
  const initial = Math.max(0, available.findIndex(panel => panel.key === options.section));
  activate(initial, false);
  writeRoute(project.id, available[initial].key, !options.fromHistory && !alreadyOpen);
  if (!alreadyOpen) {
    // Open/close motion lives in style.css (respects reduced motion and Calm water).
    // `data-reveal` stages the card's contents in once per opening (style.css); tab switches stay quick.
    dialog.dataset.reveal = 'open';
    dialog.showModal();
    clearTimeout(revealTimer);
    revealTimer = setTimeout(() => { delete dialog.dataset.reveal; }, 700);
  }
}
