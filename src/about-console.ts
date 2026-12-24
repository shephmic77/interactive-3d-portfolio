/* About me as the submarine's captain's log (round 5, 2026-12-24).
 *
 * The About panel keeps its content exactly (name, text, the résumé, the links). This module only rearranges it into
 * a cockpit console (a logbook header with a sonar porthole, gauge-style section markers, a faint sonar grid) and adds:
 *  - "View Resume": the bundled PDF in an in-site viewer (a modal dialog with Download and Close) where the browser can
 *    show PDFs inline; elsewhere (phones, tablets, browsers without a PDF viewer) it opens the PDF in a new tab;
 *  - a contact row: LinkedIn, GitHub and "Copy email" (with a small "Email copied" toast in an aria-live region).
 *
 * The email address is the one printed in the header of output/pdf/Michael_Shepherd_Resume.pdf (pdftotext).
 * Only with `.ui-v3`; `?ui=classic` and `?about=classic` leave the previous panel untouched.
 */
import './about-console.css';

/** From the résumé PDF header ("mrs7065@psu.edu | … | linkedin.com/in/michael-shepherd7/ | … | github.com/shephmic77"). */
const EMAIL = 'mrs7065@psu.edu';

const el = <K extends keyof HTMLElementTagNameMap>(tag: K, props: Partial<HTMLElementTagNameMap[K]> & { className?: string } = {}, ...children: (Node | string)[]) => {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children);
  return node;
};
const icon = (paths: string, size = 16) => {
  const span = document.createElement('span');
  span.className = 'log-icon'; span.setAttribute('aria-hidden', 'true');
  span.innerHTML = `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${paths}</svg>`;
  return span;
};
const ICON_VIEW = '<path d="M2.5 12s3.5-6.5 9.5-6.5 9.5 6.5 9.5 6.5-3.5 6.5-9.5 6.5S2.5 12 2.5 12Z"/><circle cx="12" cy="12" r="2.6"/>';
const ICON_COPY = '<rect x="8.5" y="8.5" width="11" height="11" rx="2"/><path d="M15.5 8.5V6a1.5 1.5 0 0 0-1.5-1.5H6A1.5 1.5 0 0 0 4.5 6v8A1.5 1.5 0 0 0 6 15.5h2.5"/>';
const ICON_DOWNLOAD = '<path d="M12 4v11m-5-5 5 5 5-5M5 20h14"/>';
const ICON_EXTERNAL = '<path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/>';

/** True where an inline PDF viewer is likely to work: a browser that reports one (navigator.pdfViewerEnabled),
 *  driven by a fine pointer, with room for a document. Phones and tablets (coarse pointer) and narrow windows get the
 *  PDF in a new tab instead, where the system viewer handles zoom and paging properly. */
export function canShowPdfInline() {
  const nav = navigator as Navigator & { pdfViewerEnabled?: boolean };
  return nav.pdfViewerEnabled === true && matchMedia('(pointer: fine)').matches && !matchMedia('(any-pointer: coarse) and (hover: none)').matches && innerWidth >= 720 && innerHeight >= 480;
}

export function enhanceAbout(resumeUrl: string) {
  const root = document.documentElement;
  if (!root.classList.contains('ui-v3') || new URL(location.href).searchParams.get('about') === 'classic') return;
  const bio = document.querySelector<HTMLDialogElement>('#bio');
  if (!bio || bio.classList.contains('about-v2')) return;
  const title = bio.querySelector<HTMLHeadingElement>('#bio-title')!;
  const [aboutHeading, resumeHeading, contactHeading] = [...bio.querySelectorAll<HTMLHeadingElement>('h3')];
  const aboutText = aboutHeading.nextElementSibling as HTMLParagraphElement;
  const download = bio.querySelector<HTMLAnchorElement>('#resume-download')!;
  const downloadRow = download.parentElement as HTMLParagraphElement;
  const contact = bio.querySelector<HTMLUListElement>('.bio-contact')!;
  bio.classList.add('about-v2');
  bio.dataset.theme = 'captain';

  // ---- Logbook header: sonar porthole + "Captain's log" + the name.
  const porthole = el('span', { className: 'log-porthole' }, el('span', { className: 'log-sweep' }), el('span', { className: 'log-blip' }));
  porthole.setAttribute('aria-hidden', 'true');
  const head = el('div', { className: 'log-head' }, porthole, el('div', { className: 'log-title' }, el('p', { className: 'log-eyebrow' }, 'Captain’s log'), title));
  bio.insertBefore(head, aboutHeading);

  // ---- Gauge-style section markers: each section is an entry with a small dial before its heading.
  const sections = [aboutHeading, resumeHeading, contactHeading].map((heading, index) => {
    heading.prepend(el('span', { className: 'log-gauge' }));
    heading.firstElementChild!.setAttribute('aria-hidden', 'true');
    const section = el('section', { className: 'log-entry' });
    section.style.setProperty('--needle', ['-38deg', '22deg', '64deg'][index]);
    heading.before(section); section.append(heading);
    return section;
  });
  sections[0].append(aboutText);

  // ---- Résumé: View (in-site viewer, or a new tab where PDFs can't show inline) + the existing Download.
  const inline = canShowPdfInline();
  const view = inline
    ? el('button', { type: 'button', className: 'log-action log-action--view' }, icon(ICON_VIEW), 'View Resume')
    : el('a', { href: resumeUrl, target: '_blank', rel: 'noopener', className: 'log-action log-action--view' }, icon(ICON_VIEW), 'View Resume', el('span', { className: 'visually-hidden' }, ' (PDF, opens in a new tab)'));
  view.id = 'resume-view';
  if (inline) view.setAttribute('aria-haspopup', 'dialog');
  const actions = el('div', { className: 'log-actions' }, view, download);
  downloadRow.replaceWith(actions);
  sections[1].append(actions);

  // ---- Contact: LinkedIn, GitHub, Copy email; the address itself stays visible as a mailto link.
  const links = [...contact.querySelectorAll('li')];
  const byName = (name: string) => links.find(li => li.textContent?.includes(name));
  const linkedIn = byName('LinkedIn'), gitHub = byName('GitHub');
  const copy = el('button', { type: 'button', className: 'log-copy' }, icon(ICON_COPY, 15), 'Copy email');
  copy.setAttribute('aria-describedby', 'bio-email');
  contact.replaceChildren(...[linkedIn, gitHub].filter((li): li is HTMLLIElement => !!li), el('li', {}, copy));
  const email = el('p', { className: 'log-email', id: 'bio-email' }, el('a', { href: `mailto:${EMAIL}` }, EMAIL));
  const toast = el('p', { className: 'log-toast', id: 'bio-toast' });
  toast.setAttribute('role', 'status'); toast.setAttribute('aria-live', 'polite');
  sections[2].append(contact, email, toast);
  let toastTimer = 0;
  const say = (message: string) => {
    toast.textContent = message; toast.classList.add('is-shown');
    clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => { toast.classList.remove('is-shown'); toastTimer = window.setTimeout(() => { toast.textContent = ''; }, 300); }, 2200);
  };
  copy.addEventListener('click', async () => {
    let copied = false;
    try { await navigator.clipboard.writeText(EMAIL); copied = true; } catch {
      // Older or non-secure contexts: a hidden, selected textarea and execCommand('copy').
      const field = document.createElement('textarea');
      field.value = EMAIL; field.readOnly = true;
      field.style.cssText = 'position:fixed;opacity:0;pointer-events:none';
      bio.append(field); field.select();
      try { copied = document.execCommand('copy'); } catch { copied = false; }
      field.remove(); copy.focus();
    }
    say(copied ? 'Email copied' : `Copy failed. The address is ${EMAIL}`);
    copy.classList.toggle('is-done', copied);
    if (copied) setTimeout(() => copy.classList.remove('is-done'), 1600);
  });
  bio.addEventListener('close', () => { clearTimeout(toastTimer); toast.classList.remove('is-shown'); toast.textContent = ''; });

  if (inline) {
    const viewer = createResumeViewer(resumeUrl, download.getAttribute('download') ?? 'Michael_Shepherd_Resume.pdf');
    view.addEventListener('click', () => viewer.show(view));
  }
}

/** The in-site résumé viewer: a modal dialog (focus stays inside; Esc closes) with the PDF in an iframe. The PDF is
 *  only requested when the viewer first opens. */
function createResumeViewer(resumeUrl: string, fileName: string) {
  const dialog = el('dialog', { id: 'resume-viewer', className: 'resume-viewer' });
  dialog.setAttribute('aria-labelledby', 'resume-viewer-title');
  const heading = el('h2', { id: 'resume-viewer-title' }, 'Resume');
  const download = el('a', { href: resumeUrl, className: 'log-action log-action--quiet', download: fileName }, icon(ICON_DOWNLOAD), 'Download');
  const external = el('a', { href: resumeUrl, target: '_blank', rel: 'noopener', className: 'log-action log-action--quiet log-action--icon' }, icon(ICON_EXTERNAL), el('span', { className: 'visually-hidden' }, 'Open in a new tab'));
  external.title = 'Open in a new tab';
  const close = el('button', { type: 'button', className: 'dialog-close' }, 'Close');
  close.setAttribute('aria-label', 'Close resume');
  const bar = el('div', { className: 'resume-viewer-bar' }, el('div', { className: 'resume-viewer-title' }, el('p', { className: 'log-eyebrow' }, 'Captain’s log'), heading), el('div', { className: 'resume-viewer-tools' }, download, external, close));
  const frame = el('iframe', { title: 'Michael Shepherd resume (PDF)', className: 'resume-viewer-frame' });
  dialog.append(bar, el('div', { className: 'resume-viewer-page' }, frame));
  document.body.append(dialog);
  let trigger: HTMLElement | null = null;
  close.addEventListener('click', () => dialog.close());
  // Clicks on the backdrop close the viewer.
  dialog.addEventListener('click', event => {
    if (event.target !== dialog) return;
    const r = dialog.getBoundingClientRect();
    if (event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom) dialog.close();
  });
  // Focus trap for the dialog's own controls (the modal dialog already makes the rest of the page inert).
  dialog.addEventListener('keydown', event => {
    if (event.key !== 'Tab') return;
    const stops = [download, external, close, frame];
    const index = stops.indexOf(document.activeElement as never);
    if (event.shiftKey && index <= 0) { event.preventDefault(); stops[stops.length - 1].focus(); }
    else if (!event.shiftKey && index === stops.length - 1) { event.preventDefault(); stops[0].focus(); }
  });
  dialog.addEventListener('close', () => { trigger?.focus(); trigger = null; });
  return {
    dialog,
    show(from: HTMLElement) {
      trigger = from;
      // Open parameters ask the built-in viewer to hide the thumbnail pane and fit the page width (ignored where unsupported).
      if (!frame.src) frame.src = resumeUrl + '#navpanes=0&view=FitH';
      dialog.showModal(); close.focus();
    },
  };
}
