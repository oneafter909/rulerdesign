/**
 * Motore geometrico di PIXEL TOOLKIT.
 *
 * Tutte le funzioni sono pure, indipendenti dal DOM e lavorano in CSS px senza arrotondare:
 * l'arrotondamento avviene soltanto in fase di visualizzazione (vedi `units.ts`).
 *
 * Definizioni (A e B sono due rettangoli; "bounding box" = `getBoundingClientRect()`):
 *
 * - Gap orizzontale  = distanza tra il bordo destro del rettangolo più a sinistra e il bordo
 *                      sinistro dell'altro. 0 se le proiezioni sull'asse X si sovrappongono o si toccano.
 * - Gap verticale    = analogo sull'asse Y.
 * - Sovrapposizione  = lunghezza (>= 0) dell'intersezione tra le proiezioni su un asse.
 * - Delta bordi      = (valore di B) - (valore di A), con segno; per left, right, top, bottom, centerX, centerY.
 * - Distanza minima  = sqrt(gapX² + gapY²): distanza euclidea tra i due punti più vicini dei rettangoli.
 *                      È 0 se i rettangoli si toccano o si sovrappongono.
 *
 * NB: sono distanze geometriche tra bounding box. NON coincidono con margin o padding CSS.
 */
import type { Point, Rect, Segment } from './types';
import { ALIGN_EPSILON } from './constants';

export const rectRight = (r: Rect): number => r.x + r.width;
export const rectBottom = (r: Rect): number => r.y + r.height;
export const rectCenterX = (r: Rect): number => r.x + r.width / 2;
export const rectCenterY = (r: Rect): number => r.y + r.height / 2;

export function rectFromPoints(p: Point, q: Point): Rect {
  return {
    x: Math.min(p.x, q.x),
    y: Math.min(p.y, q.y),
    width: Math.abs(q.x - p.x),
    height: Math.abs(q.y - p.y),
  };
}

export function translateRect(r: Rect, dx: number, dy: number): Rect {
  return { x: r.x + dx, y: r.y + dy, width: r.width, height: r.height };
}

export interface Edges {
  top: number;
  right: number;
  bottom: number;
  left: number;
}

/** Espande (valori positivi) o riduce (negativi) un rettangolo; larghezza e altezza non scendono sotto 0. */
export function inflateRect(r: Rect, e: Edges): Rect {
  const width = Math.max(0, r.width + e.left + e.right);
  const height = Math.max(0, r.height + e.top + e.bottom);
  return { x: r.x - e.left, y: r.y - e.top, width, height };
}

/* ------------------------------------------------------------------ */
/* Assi                                                                 */
/* ------------------------------------------------------------------ */

/** Gap tra due intervalli [a1, a2] e [b1, b2] (a1 <= a2, b1 <= b2). 0 se si toccano o si sovrappongono. */
export function intervalGap(a1: number, a2: number, b1: number, b2: number): number {
  if (a2 <= b1) return b1 - a2;
  if (b2 <= a1) return a1 - b2;
  return 0;
}

/** Lunghezza dell'intersezione tra due intervalli (>= 0). */
export function intervalOverlap(a1: number, a2: number, b1: number, b2: number): number {
  return Math.max(0, Math.min(a2, b2) - Math.max(a1, b1));
}

export function gapX(a: Rect, b: Rect): number {
  return intervalGap(a.x, rectRight(a), b.x, rectRight(b));
}

export function gapY(a: Rect, b: Rect): number {
  return intervalGap(a.y, rectBottom(a), b.y, rectBottom(b));
}

export function overlapX(a: Rect, b: Rect): number {
  return intervalOverlap(a.x, rectRight(a), b.x, rectRight(b));
}

export function overlapY(a: Rect, b: Rect): number {
  return intervalOverlap(a.y, rectBottom(a), b.y, rectBottom(b));
}

/** Distanza euclidea minima tra due rettangoli (0 se si toccano o si sovrappongono). */
export function minDistance(a: Rect, b: Rect): number {
  return Math.hypot(gapX(a, b), gapY(a, b));
}

export type AxisKind = 'gap' | 'overlap' | 'touch';

export interface AxisRelation {
  kind: AxisKind;
  /** Gap > 0 se kind === 'gap', altrimenti 0. */
  gap: number;
  /** Sovrapposizione > 0 se kind === 'overlap', altrimenti 0. */
  overlap: number;
}

function axisRelation(gap: number, overlap: number): AxisRelation {
  if (gap > 0) return { kind: 'gap', gap, overlap: 0 };
  if (overlap > 0) return { kind: 'overlap', gap: 0, overlap };
  return { kind: 'touch', gap: 0, overlap: 0 };
}

/**
 * Coppia di coordinate "affacciate" lungo un asse: i due punti più vicini delle proiezioni.
 * Se le proiezioni si sovrappongono, entrambi coincidono con il centro della sovrapposizione.
 */
function facing(a1: number, a2: number, b1: number, b2: number): [number, number] {
  if (a2 <= b1) return [a2, b1];
  if (b2 <= a1) return [a1, b2];
  const mid = (Math.max(a1, b1) + Math.min(a2, b2)) / 2;
  return [mid, mid];
}

/* ------------------------------------------------------------------ */
/* Relazione, delta, allineamenti                                       */
/* ------------------------------------------------------------------ */

export type Relation =
  | 'separate'
  | 'touching'
  | 'overlap'
  | 'a-contains-b'
  | 'b-contains-a'
  | 'identical';

export interface EdgeDeltas {
  left: number;
  right: number;
  top: number;
  bottom: number;
  centerX: number;
  centerY: number;
}

/** Delta con segno (B - A) per ciascun bordo e centro. */
export function edgeDeltas(a: Rect, b: Rect): EdgeDeltas {
  return {
    left: b.x - a.x,
    right: rectRight(b) - rectRight(a),
    top: b.y - a.y,
    bottom: rectBottom(b) - rectBottom(a),
    centerX: rectCenterX(b) - rectCenterX(a),
    centerY: rectCenterY(b) - rectCenterY(a),
  };
}

export type AlignKind = 'start' | 'center' | 'end';

export interface Alignment {
  axis: 'x' | 'y';
  /** Coordinata della linea di allineamento. */
  position: number;
  /** Quale bordo/centro di A coincide... */
  a: AlignKind;
  /** ...con quale bordo/centro di B (start = left/top, end = right/bottom). */
  b: AlignKind;
}

/** Elenca bordi e centri di A e B coincidenti entro `epsilon` (anche bordi condivisi: A.right = B.left). */
export function findAlignments(a: Rect, b: Rect, epsilon: number = ALIGN_EPSILON): Alignment[] {
  const out: Alignment[] = [];
  const seen = new Set<string>();
  const push = (axis: 'x' | 'y', va: number, ka: AlignKind, vb: number, kb: AlignKind) => {
    if (Math.abs(va - vb) > epsilon) return;
    const position = (va + vb) / 2;
    const key = `${axis}:${Math.round(position * 100)}:${ka}:${kb}`;
    if (seen.has(key)) return;
    seen.add(key);
    out.push({ axis, position, a: ka, b: kb });
  };
  const xs = (r: Rect): Array<[AlignKind, number]> => [
    ['start', r.x],
    ['center', rectCenterX(r)],
    ['end', rectRight(r)],
  ];
  const ys = (r: Rect): Array<[AlignKind, number]> => [
    ['start', r.y],
    ['center', rectCenterY(r)],
    ['end', rectBottom(r)],
  ];
  for (const [ka, va] of xs(a)) for (const [kb, vb] of xs(b)) push('x', va, ka, vb, kb);
  for (const [ka, va] of ys(a)) for (const [kb, vb] of ys(b)) push('y', va, ka, vb, kb);
  return out;
}

/* ------------------------------------------------------------------ */
/* Analisi completa A/B                                                 */
/* ------------------------------------------------------------------ */

export interface Analysis {
  gapX: number;
  gapY: number;
  overlapX: number;
  overlapY: number;
  x: AxisRelation;
  y: AxisRelation;
  /** Distanza euclidea minima tra i rettangoli. */
  distance: number;
  deltas: EdgeDeltas;
  relation: Relation;
  /** Regione di intersezione, se i rettangoli si sovrappongono su entrambi gli assi. */
  overlapRect: Rect | null;
  /** Punti più vicini: `pa` su A, `pb` su B. */
  pa: Point;
  pb: Point;
  /** Segmento che misura il gap orizzontale (solo se gapX > 0). */
  horizontal: Segment | null;
  /** Segmento che misura il gap verticale (solo se gapY > 0). */
  vertical: Segment | null;
  /** Segmento minimo tra i due rettangoli (solo se entrambi i gap sono > 0, ovvero in diagonale). */
  diagonal: Segment | null;
  alignments: Alignment[];
}

function segment(x1: number, y1: number, x2: number, y2: number): Segment {
  return { x1, y1, x2, y2, length: Math.hypot(x2 - x1, y2 - y1) };
}

/** Analisi geometrica tra due rettangoli. Il risultato non dipende dall'ordine, salvo il segno dei delta. */
export function analyze(a: Rect, b: Rect, epsilon: number = ALIGN_EPSILON): Analysis {
  const gx = gapX(a, b);
  const gy = gapY(a, b);
  const ox = overlapX(a, b);
  const oy = overlapY(a, b);
  const [pax, pbx] = facing(a.x, rectRight(a), b.x, rectRight(b));
  const [pay, pby] = facing(a.y, rectBottom(a), b.y, rectBottom(b));
  const pa: Point = { x: pax, y: pay };
  const pb: Point = { x: pbx, y: pby };

  const hasArea = ox > 0 && oy > 0;
  const identical =
    a.x === b.x && a.y === b.y && a.width === b.width && a.height === b.height;
  const aContainsB =
    a.x <= b.x && a.y <= b.y && rectRight(a) >= rectRight(b) && rectBottom(a) >= rectBottom(b);
  const bContainsA =
    b.x <= a.x && b.y <= a.y && rectRight(b) >= rectRight(a) && rectBottom(b) >= rectBottom(a);

  let relation: Relation;
  if (hasArea) {
    if (identical) relation = 'identical';
    else if (aContainsB) relation = 'a-contains-b';
    else if (bContainsA) relation = 'b-contains-a';
    else relation = 'overlap';
  } else if (gx === 0 && gy === 0) {
    relation = 'touching';
  } else {
    relation = 'separate';
  }

  // Segmento orizzontale: alla quota Y del punto affacciato di A; verticale: alla X del punto affacciato di B.
  const horizontal = gx > 0 ? segment(pa.x, pa.y, pb.x, pa.y) : null;
  const vertical = gy > 0 ? segment(pb.x, pa.y, pb.x, pb.y) : null;
  const diagonal = gx > 0 && gy > 0 ? segment(pa.x, pa.y, pb.x, pb.y) : null;

  return {
    gapX: gx,
    gapY: gy,
    overlapX: ox,
    overlapY: oy,
    x: axisRelation(gx, ox),
    y: axisRelation(gy, oy),
    distance: Math.hypot(gx, gy),
    deltas: edgeDeltas(a, b),
    relation,
    overlapRect: hasArea
      ? {
          x: Math.max(a.x, b.x),
          y: Math.max(a.y, b.y),
          width: ox,
          height: oy,
        }
      : null,
    pa,
    pb,
    horizontal,
    vertical,
    diagonal,
    alignments: findAlignments(a, b, epsilon),
  };
}

/** Punto del rettangolo più vicino a `p` (p stesso se è dentro). */
export function closestPointOnRect(p: Point, r: Rect): Point {
  return {
    x: Math.min(Math.max(p.x, r.x), rectRight(r)),
    y: Math.min(Math.max(p.y, r.y), rectBottom(r)),
  };
}

/* ------------------------------------------------------------------ */
/* Ruler: distanza libera tra due punti                                 */
/* ------------------------------------------------------------------ */

export interface PointDistance {
  /** Differenze con segno (fine - inizio). */
  dx: number;
  dy: number;
  absDx: number;
  absDy: number;
  /** Lunghezza della diagonale. */
  distance: number;
  /** Angolo in gradi rispetto all'asse X (0..360, asse Y verso il basso come in CSS). */
  angle: number;
}

export function distanceBetweenPoints(p: Point, q: Point): PointDistance {
  const dx = q.x - p.x;
  const dy = q.y - p.y;
  let angle = (Math.atan2(dy, dx) * 180) / Math.PI;
  if (angle < 0) angle += 360;
  return { dx, dy, absDx: Math.abs(dx), absDy: Math.abs(dy), distance: Math.hypot(dx, dy), angle };
}

/** Vincola il punto finale a orizzontale, verticale o diagonale a 45° (usato con Shift). */
export function constrainToAxis(start: Point, end: Point): Point {
  const dx = end.x - start.x;
  const dy = end.y - start.y;
  const ax = Math.abs(dx);
  const ay = Math.abs(dy);
  if (ax > 2 * ay) return { x: end.x, y: start.y };
  if (ay > 2 * ax) return { x: start.x, y: end.y };
  const m = Math.max(ax, ay);
  return { x: start.x + Math.sign(dx || 1) * m, y: start.y + Math.sign(dy || 1) * m };
}

export interface SnapResult {
  point: Point;
  /** Coordinata X su cui è avvenuto lo snap, o null. */
  snapX: number | null;
  snapY: number | null;
}

/** Aggancia indipendentemente X e Y al bordo/centro più vicino entro `threshold`. */
export function snapToRects(p: Point, rects: Rect[], threshold: number): SnapResult {
  let bestX: number | null = null;
  let bestY: number | null = null;
  let dX = threshold + 1;
  let dY = threshold + 1;
  for (const r of rects) {
    for (const cx of [r.x, rectCenterX(r), rectRight(r)]) {
      const d = Math.abs(cx - p.x);
      if (d <= threshold && d < dX) {
        dX = d;
        bestX = cx;
      }
    }
    for (const cy of [r.y, rectCenterY(r), rectBottom(r)]) {
      const d = Math.abs(cy - p.y);
      if (d <= threshold && d < dY) {
        dY = d;
        bestY = cy;
      }
    }
  }
  return { point: { x: bestX ?? p.x, y: bestY ?? p.y }, snapX: bestX, snapY: bestY };
}

/**
 * Punto dove ancorare la label di una diagonale: sul lato opposto al "gomito" della L formata dai
 * segmenti orizzontale e verticale (il gomito è (x2, y1)), così non si sovrappone alle label dei gap.
 */
export function diagonalLabelPoint(seg: Segment, offset: number): Point {
  const mx = (seg.x1 + seg.x2) / 2;
  const my = (seg.y1 + seg.y2) / 2;
  const vx = mx - seg.x2;
  const vy = my - seg.y1;
  const len = Math.hypot(vx, vy);
  if (len === 0) return { x: mx, y: my };
  return { x: mx + (vx / len) * offset, y: my + (vy / len) * offset };
}

/* ------------------------------------------------------------------ */
/* Posizionamento di label                                              */
/* ------------------------------------------------------------------ */

export type LabelAnchor = 'center' | 'above' | 'below' | 'left' | 'right';

/**
 * Calcola l'angolo in alto a sinistra di un box `w × h` ancorato al punto (x, y), mantenendolo
 * dentro la viewport `vw × vh`. Se `above`/`below`/`left`/`right` non ci stanno, tenta il lato opposto.
 */
export function placeBox(
  anchor: LabelAnchor,
  x: number,
  y: number,
  w: number,
  h: number,
  vw: number,
  vh: number,
  margin = 4,
): Point {
  let left: number;
  let top: number;
  switch (anchor) {
    case 'above':
      left = x - w / 2;
      top = y - h;
      if (top < margin) top = y;
      break;
    case 'below':
      left = x - w / 2;
      top = y;
      if (top + h > vh - margin) top = y - h;
      break;
    case 'left':
      left = x - w;
      top = y - h / 2;
      if (left < margin) left = x;
      break;
    case 'right':
      left = x;
      top = y - h / 2;
      if (left + w > vw - margin) left = x - w;
      break;
    default:
      left = x - w / 2;
      top = y - h / 2;
  }
  const maxLeft = Math.max(margin, vw - w - margin);
  const maxTop = Math.max(margin, vh - h - margin);
  return {
    x: Math.min(Math.max(left, margin), maxLeft),
    y: Math.min(Math.max(top, margin), maxTop),
  };
}
