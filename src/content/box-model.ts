/**
 * Box model di un elemento.
 *
 * I valori di margin, border e padding arrivano da `getComputedStyle()`; le dimensioni geometriche da
 * `getBoundingClientRect()` (border box). Il content box è DERIVATO: border box − border − padding.
 * Dove il dato non è determinabile con precisione, `notes` lo dichiara invece di inventarlo.
 */
import { inflateRect, type Edges } from '../shared/geometry';
import type { Rect } from '../shared/types';
import { getViewportRect } from './dom-utils';

export interface BoxModelData {
  /** Border box (bounding box) in coordinate viewport. */
  borderBox: Rect;
  paddingBox: Rect;
  contentBox: Rect;
  marginBox: Rect;
  /** Valori calcolati dal browser. */
  margin: Edges;
  border: Edges;
  padding: Edges;
  /** Margin realmente applicati al layout (i margin verticali di un inline non replaced valgono 0). */
  effectiveMargin: Edges;
  boxSizing: string;
  display: string;
  position: string;
  notes: string[];
}

const REPLACED = new Set([
  'IMG', 'VIDEO', 'CANVAS', 'IFRAME', 'OBJECT', 'EMBED', 'INPUT', 'SELECT', 'TEXTAREA', 'BUTTON', 'svg',
]);

function px(v: string): number {
  const n = parseFloat(v);
  return Number.isFinite(n) ? n : 0;
}

function edges(cs: CSSStyleDeclaration, prefix: 'margin' | 'padding', suffix = ''): Edges {
  return {
    top: px(cs.getPropertyValue(`${prefix}-top${suffix}`)),
    right: px(cs.getPropertyValue(`${prefix}-right${suffix}`)),
    bottom: px(cs.getPropertyValue(`${prefix}-bottom${suffix}`)),
    left: px(cs.getPropertyValue(`${prefix}-left${suffix}`)),
  };
}

function borders(cs: CSSStyleDeclaration): Edges {
  return {
    top: px(cs.borderTopWidth),
    right: px(cs.borderRightWidth),
    bottom: px(cs.borderBottomWidth),
    left: px(cs.borderLeftWidth),
  };
}

const neg = (e: Edges): Edges => ({ top: -e.top, right: -e.right, bottom: -e.bottom, left: -e.left });
const isZero = (e: Edges): boolean => e.top === 0 && e.right === 0 && e.bottom === 0 && e.left === 0;

export function readBoxModel(el: Element): BoxModelData {
  const view = el.ownerDocument.defaultView ?? window;
  const cs = view.getComputedStyle(el);
  const borderBox = getViewportRect(el);
  const margin = edges(cs, 'margin');
  const border = borders(cs);
  const padding = edges(cs, 'padding');
  const display = cs.display;
  const position = cs.position;
  const notes: string[] = [];

  const inlineNonReplaced = display === 'inline' && !REPLACED.has(el.tagName);
  const effectiveMargin: Edges = inlineNonReplaced ? { ...margin, top: 0, bottom: 0 } : margin;

  const paddingBox = inflateRect(borderBox, neg(border));
  const contentBox = inflateRect(paddingBox, neg(padding));
  const marginBox = inflateRect(borderBox, effectiveMargin);

  if (display === 'none') {
    notes.push('display: none — l’elemento non genera box.');
  } else if (display === 'contents') {
    notes.push('display: contents — l’elemento non genera un box proprio: le dimensioni misurate sono nulle.');
  }
  if (inlineNonReplaced) {
    notes.push(
      'Elemento inline: margin verticali non applicati al layout; il bounding box può coprire più righe di testo.',
    );
  }
  if (cs.transform !== 'none') {
    notes.push(
      'Elemento con transform CSS: il bounding box misurato è quello del risultato trasformato; la forma ruotata/scalata esatta non è misurata.',
    );
  }
  const parentDisplay = el.parentElement ? view.getComputedStyle(el.parentElement).display : '';
  const inFlow =
    (display === 'block' || display === 'list-item') &&
    (position === 'static' || position === 'relative' || position === 'sticky') &&
    cs.float === 'none' &&
    !/flex|grid/.test(parentDisplay);
  if (inFlow && (margin.top !== 0 || margin.bottom !== 0)) {
    notes.push(
      'Margin verticali in flusso normale: possono collassare con quelli di fratelli o genitore. Il valore mostrato è quello calcolato, non necessariamente lo spazio effettivo.',
    );
  }
  if (cs.boxSizing === 'border-box') {
    notes.push('box-sizing: border-box — width/height CSS includono padding e border.');
  }
  if (el.ownerDocument !== document) {
    notes.push('Elemento dentro un iframe same-origin: coordinate riportate alla viewport principale (senza scala).');
  }
  if (isZero(margin) && isZero(border) && isZero(padding) && notes.length === 0) {
    notes.push('Nessun margin, border o padding.');
  }

  return {
    borderBox,
    paddingBox,
    contentBox,
    marginBox,
    margin,
    border,
    padding,
    effectiveMargin,
    boxSizing: cs.boxSizing,
    display,
    position,
    notes,
  };
}
