/** Utilità DOM di sola lettura: nessuna funzione qui modifica la pagina. */
import type { Point, Rect } from '../shared/types';

const ZERO: Point = { x: 0, y: 0 };

/* ------------------------------------------------------------------ */
/* Etichette                                                            */
/* ------------------------------------------------------------------ */

function looksGenerated(token: string): boolean {
  if (token.length > 40) return true;
  if (/\d{4,}/.test(token)) return true;
  if (/^(css|sc|jsx|svelte|emotion|ng-tns|_ngcontent)[-_]/i.test(token)) return true;
  // mix di maiuscole, minuscole e cifre in una stringa corta: tipico degli hash CSS-in-JS
  return token.length >= 8 && /[a-z]/.test(token) && /[A-Z]/.test(token) && /\d/.test(token);
}

/** Classe CSS "principale": la prima che non sembra generata automaticamente. */
export function mainClass(el: Element): string | null {
  const raw = el.getAttribute('class');
  if (!raw) return null;
  const tokens = raw.split(/\s+/).filter(Boolean);
  if (tokens.length === 0) return null;
  return tokens.find((t) => !looksGenerated(t)) ?? tokens[0];
}

/** Etichetta compatta: `tag.classe`, altrimenti `tag#id`, altrimenti `tag`. */
export function describeElement(el: Element): string {
  const tag = el.tagName.toLowerCase();
  const cls = mainClass(el);
  if (cls) return `${tag}.${cls}`;
  if (el.id) return `${tag}#${el.id}`;
  return tag;
}

/* ------------------------------------------------------------------ */
/* Coordinate                                                           */
/* ------------------------------------------------------------------ */

export function scrollOffset(): Point {
  return { x: window.scrollX, y: window.scrollY };
}

export function viewportSize(): { w: number; h: number } {
  const de = document.documentElement;
  return { w: de.clientWidth || window.innerWidth, h: de.clientHeight || window.innerHeight };
}

function px(value: string): number {
  const n = parseFloat(value);
  return Number.isFinite(n) ? n : 0;
}

/** Origine dell'area di contenuto di un iframe rispetto alla viewport del documento che lo contiene. */
function frameContentOrigin(frame: Element): Point {
  const r = frame.getBoundingClientRect();
  const view = frame.ownerDocument.defaultView;
  const cs = view ? view.getComputedStyle(frame) : null;
  const el = frame as HTMLElement;
  return {
    x: r.left + (el.clientLeft || 0) + (cs ? px(cs.paddingLeft) : 0),
    y: r.top + (el.clientTop || 0) + (cs ? px(cs.paddingTop) : 0),
  };
}

/** Offset cumulato degli iframe same-origin che separano `doc` dalla viewport del documento principale. */
export function frameOffset(doc: Document): Point {
  let ox = 0;
  let oy = 0;
  try {
    let win: Window | null = doc.defaultView;
    while (win && win !== win.top && win.frameElement) {
      const o = frameContentOrigin(win.frameElement);
      ox += o.x;
      oy += o.y;
      win = win.parent;
    }
  } catch {
    /* catena cross-origin: uso quanto accumulato finora */
  }
  return { x: ox, y: oy };
}

/**
 * Bounding box dell'elemento in coordinate viewport del documento principale
 * (`getBoundingClientRect()`, più l'offset degli iframe same-origin).
 * Per elementi trasformati con CSS è il bounding box del risultato, non la forma ruotata.
 */
export function getViewportRect(el: Element): Rect {
  const r = el.getBoundingClientRect();
  const off = el.ownerDocument === document ? ZERO : frameOffset(el.ownerDocument);
  return { x: r.left + off.x, y: r.top + off.y, width: r.width, height: r.height };
}

export function viewportToDocument(rect: Rect): Rect {
  const s = scrollOffset();
  return { x: rect.x + s.x, y: rect.y + s.y, width: rect.width, height: rect.height };
}

export function documentToViewport(rect: Rect): Rect {
  const s = scrollOffset();
  return { x: rect.x - s.x, y: rect.y - s.y, width: rect.width, height: rect.height };
}

/* ------------------------------------------------------------------ */
/* Hit testing                                                          */
/* ------------------------------------------------------------------ */

export interface HitResult {
  el: Element | null;
  /** iframe cross-origin: il browser non permette di leggerne il contenuto. */
  crossOrigin: Element | null;
}

function isFrame(el: Element): el is HTMLIFrameElement | HTMLFrameElement {
  const tag = el.tagName;
  return tag === 'IFRAME' || tag === 'FRAME';
}

/**
 * Elemento più profondo sotto il punto (coordinate viewport), attraversando Shadow DOM aperti
 * e iframe same-origin. Per un iframe cross-origin restituisce l'iframe stesso con `crossOrigin` valorizzato.
 * L'overlay dell'estensione (`host`) viene sempre ignorato.
 */
export function deepElementFromPoint(x: number, y: number, host: Element): HitResult {
  let lx = x;
  let ly = y;
  let el = document.elementFromPoint(lx, ly);
  for (let depth = 0; depth < 12 && el; depth++) {
    if (el === host) return { el: null, crossOrigin: null };
    if (isFrame(el)) {
      let inner: Document | null = null;
      try {
        inner = el.contentDocument;
      } catch {
        inner = null;
      }
      if (!inner || !inner.documentElement) return { el, crossOrigin: el };
      const o = frameContentOrigin(el);
      lx -= o.x;
      ly -= o.y;
      const next = inner.elementFromPoint(lx, ly);
      if (!next) break;
      el = next;
      continue;
    }
    const sr = el.shadowRoot;
    if (sr) {
      const next = sr.elementFromPoint(lx, ly);
      if (next && next !== el) {
        el = next;
        continue;
      }
    }
    break;
  }
  return { el, crossOrigin: null };
}

/* ------------------------------------------------------------------ */
/* Scroll annidato                                                      */
/* ------------------------------------------------------------------ */

function canScrollAxis(
  scrollPos: number,
  client: number,
  scrollSize: number,
  overflow: string,
  delta: number,
): boolean {
  if (delta === 0 || !/(auto|scroll|overlay)/.test(overflow) || scrollSize <= client) return false;
  return delta < 0 ? scrollPos > 0 : scrollPos + client < scrollSize - 1;
}

/** Primo antenato (escluso il documento) che può scorrere nella direzione indicata. */
export function findScrollableAncestor(start: Element | null, dx: number, dy: number): Element | null {
  let el: Element | null = start;
  while (el && el !== document.documentElement && el !== document.body) {
    const cs = getComputedStyle(el);
    if (
      canScrollAxis(el.scrollTop, el.clientHeight, el.scrollHeight, cs.overflowY, dy) ||
      canScrollAxis(el.scrollLeft, el.clientWidth, el.scrollWidth, cs.overflowX, dx)
    ) {
      return el;
    }
    el = el.parentElement ?? ((el.getRootNode() as ShadowRoot).host ?? null);
  }
  return null;
}

/* ------------------------------------------------------------------ */
/* Tastiera                                                             */
/* ------------------------------------------------------------------ */

const NON_TEXT_INPUTS = new Set(['checkbox', 'radio', 'button', 'submit', 'reset', 'range', 'color', 'file', 'image']);

/** True se l'evento proviene da un campo in cui si scrive (input di testo, textarea, select, contenteditable). */
export function isEditableTarget(e: Event): boolean {
  const first = e.composedPath()[0];
  if (!(first instanceof Element)) return false;
  const input = first.closest('input');
  if (input && !NON_TEXT_INPUTS.has(input.type)) return true;
  if (first.closest('textarea, select, [contenteditable=""], [contenteditable="true"]')) return true;
  return (first as HTMLElement).isContentEditable === true;
}
