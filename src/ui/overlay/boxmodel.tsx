import type { ReactNode } from 'react';
import { readBoxModel } from '../../content/box-model';
import { boxModelTarget } from '../../content/derived';
import type { AppState } from '../../content/store';
import { rectBottom, rectRight, type Edges } from '../../shared/geometry';
import type { DisplayOptions, Rect } from '../../shared/types';
import { formatValue } from '../../shared/units';
import type { Layer } from './types';

const rectPath = (r: Rect): string => `M${r.x} ${r.y}h${r.width}v${r.height}h${-r.width}z`;

/** Anello tra due rettangoli annidati (fill-rule evenodd) con i valori dei quattro lati. */
function ring(key: string, cls: string, outer: Rect, inner: Rect, values: Edges, opts: DisplayOptions): ReactNode[] {
  const out: ReactNode[] = [
    <path key={key} className={`bm-ring ${cls}`} fillRule="evenodd" d={`${rectPath(outer)} ${rectPath(inner)}`} />,
  ];
  const num = (k: string, x: number, y: number, v: number, show: boolean) =>
    show && v !== 0 ? (
      <text key={`${key}-${k}`} className="bm-num" x={x} y={y} textAnchor="middle" dominantBaseline="central">
        {formatValue(v, opts)}
      </text>
    ) : null;
  const cx = inner.x + inner.width / 2;
  const cy = inner.y + inner.height / 2;
  const topBand = inner.y - outer.y;
  const bottomBand = rectBottom(outer) - rectBottom(inner);
  const leftBand = inner.x - outer.x;
  const rightBand = rectRight(outer) - rectRight(inner);
  out.push(
    num('t', cx, outer.y + topBand / 2, values.top, topBand >= 11),
    num('b', cx, rectBottom(inner) + bottomBand / 2, values.bottom, bottomBand >= 11),
    num('l', outer.x + leftBand / 2, cy, values.left, leftBand >= 14),
    num('r', rectRight(inner) + rightBand / 2, cy, values.right, rightBand >= 14),
  );
  return out;
}

/** Margin, border, padding e content dell'elemento selezionato (valori da getComputedStyle). */
export function boxModelLayer(s: AppState, opts: DisplayOptions): Layer {
  if (!s.boxModel) return {};
  const el = boxModelTarget(s);
  if (!el) return {};
  const bm = readBoxModel(el);
  const svg: ReactNode[] = [];

  const m = bm.effectiveMargin;
  if (m.top < 0 || m.right < 0 || m.bottom < 0 || m.left < 0) {
    // con margin negativi l'anello non è rappresentabile: mostro solo il contorno
    const r = bm.marginBox;
    svg.push(<rect key="mneg" className="bm-neg" x={r.x} y={r.y} width={r.width} height={r.height} />);
  } else {
    svg.push(...ring('bm-m', 'margin', bm.marginBox, bm.borderBox, m, opts));
  }
  svg.push(...ring('bm-b', 'border', bm.borderBox, bm.paddingBox, bm.border, opts));
  svg.push(...ring('bm-p', 'padding', bm.paddingBox, bm.contentBox, bm.padding, opts));
  const c = bm.contentBox;
  svg.push(<rect key="bm-c" className="bm-ring content" x={c.x} y={c.y} width={c.width} height={c.height} />);
  return { svg };
}
