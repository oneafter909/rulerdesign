/** Riepiloghi testuali copiabili. Solo formattazione: i numeri arrivano dal motore geometrico. */
import { analyze, distanceBetweenPoints } from './geometry';
import type { DisplayOptions, Point, Rect } from './types';
import { formatSize, formatValue, formatWithUnit, unitLabel } from './units';

export interface MeasurementSummaryInput {
  labelA: string;
  labelB: string;
  /** Rettangoli in coordinate viewport. */
  a: Rect;
  b: Rect;
  /** Offset di scroll usato per ricavare le coordinate documento. */
  scroll: Point;
}

function axisLine(name: string, kind: 'gap' | 'overlap' | 'touch', gap: number, overlap: number, opts: DisplayOptions): string {
  if (kind === 'overlap') {
    return `${name}: 0 ${unitLabel(opts.unit)} (sovrapposti per ${formatWithUnit(overlap, opts)})`;
  }
  return `${name}: ${formatWithUnit(gap, opts)}`;
}

export function measurementSummary(input: MeasurementSummaryInput, opts: DisplayOptions): string {
  const { labelA, labelB, a, b, scroll } = input;
  const r = analyze(a, b);
  const pos = (rect: Rect) =>
    `x ${formatValue(rect.x, opts)}, y ${formatValue(rect.y, opts)}`;
  const posDoc = (rect: Rect) =>
    `x ${formatValue(rect.x + scroll.x, opts)}, y ${formatValue(rect.y + scroll.y, opts)}`;

  const lines = [
    `Elemento A: ${labelA}`,
    `Elemento B: ${labelB}`,
    axisLine('Gap orizzontale', r.x.kind, r.gapX, r.overlapX, opts),
    axisLine('Gap verticale', r.y.kind, r.gapY, r.overlapY, opts),
    `Dimensione A: ${formatSize(a.width, a.height, opts)}`,
    `Dimensione B: ${formatSize(b.width, b.height, opts)}`,
    `Posizione A (viewport): ${pos(a)} ${unitLabel(opts.unit)}`,
    `Posizione B (viewport): ${pos(b)} ${unitLabel(opts.unit)}`,
    `Posizione A (documento): ${posDoc(a)} ${unitLabel(opts.unit)}`,
    `Posizione B (documento): ${posDoc(b)} ${unitLabel(opts.unit)}`,
    `Distanza minima tra bounding box: ${formatWithUnit(r.distance, opts)}`,
  ];
  if (r.overlapRect) {
    lines.push(`Sovrapposizione: ${formatSize(r.overlapRect.width, r.overlapRect.height, opts)}`);
  }
  const d = r.deltas;
  lines.push(
    `Delta bordi (B − A): left ${formatValue(d.left, opts)}, right ${formatValue(d.right, opts)}, top ${formatValue(d.top, opts)}, bottom ${formatValue(d.bottom, opts)}`,
  );
  lines.push('Nota: distanze geometriche tra bounding box, non margin o padding CSS.');
  return lines.join('\n');
}

export interface RulerSummaryInput {
  start: Point;
  end: Point;
}

/** Le coordinate del Ruler sono nello spazio documento. */
export function rulerSummary(input: RulerSummaryInput, opts: DisplayOptions): string {
  const d = distanceBetweenPoints(input.start, input.end);
  const u = unitLabel(opts.unit);
  return [
    'Righello',
    `Inizio (documento): x ${formatValue(input.start.x, opts)}, y ${formatValue(input.start.y, opts)} ${u}`,
    `Fine (documento): x ${formatValue(input.end.x, opts)}, y ${formatValue(input.end.y, opts)} ${u}`,
    `Orizzontale: ${formatWithUnit(d.absDx, opts)}`,
    `Verticale: ${formatWithUnit(d.absDy, opts)}`,
    `Diagonale: ${formatWithUnit(d.distance, opts)}`,
    `Angolo: ${d.angle.toFixed(1)}°`,
  ].join('\n');
}

export interface ElementSummaryInput {
  label: string;
  rect: Rect;
  scroll: Point;
  extra?: Array<[string, string]>;
}

export function elementSummary(input: ElementSummaryInput, opts: DisplayOptions): string {
  const { label, rect, scroll, extra = [] } = input;
  const u = unitLabel(opts.unit);
  const lines = [
    `Elemento: ${label}`,
    `Dimensione: ${formatSize(rect.width, rect.height, opts)}`,
    `Posizione (viewport): x ${formatValue(rect.x, opts)}, y ${formatValue(rect.y, opts)} ${u}`,
    `Posizione (documento): x ${formatValue(rect.x + scroll.x, opts)}, y ${formatValue(rect.y + scroll.y, opts)} ${u}`,
  ];
  for (const [k, v] of extra) lines.push(`${k}: ${v}`);
  return lines.join('\n');
}
