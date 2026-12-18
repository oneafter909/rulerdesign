import type { ReactNode } from 'react';
import { resolveMeasureRects } from '../../content/derived';
import { getViewportRect } from '../../content/dom-utils';
import { isValid } from '../../content/derived';
import type { AppState } from '../../content/store';
import { analyze, closestPointOnRect, diagonalLabelPoint, type Alignment } from '../../shared/geometry';
import type { DisplayOptions, Point, Rect } from '../../shared/types';
import { formatSizeShort, formatValue, unitLabel } from '../../shared/units';
import { Label } from '../components/Label';
import { Num } from './format';
import type { Layer } from './types';

const EPS = 0.5;

function alignName(axis: 'x' | 'y', k: Alignment['a']): string {
  if (k === 'center') return 'C';
  if (axis === 'x') return k === 'start' ? 'L' : 'R';
  return k === 'start' ? 'T' : 'B';
}

function alignText(al: Alignment): string {
  const a = alignName(al.axis, al.a);
  const b = alignName(al.axis, al.b);
  return a === b ? a : `${a}·${b}`;
}

/** Linee di misura, estensioni, bordi misurati e label tra A e B (bounding box in CSS px). */
export function measureLayer(s: AppState, opts: DisplayOptions): Layer {
  const svg: ReactNode[] = [];
  const html: ReactNode[] = [];

  const pair = resolveMeasureRects(s);
  const a: Rect | null = pair?.a ?? (isValid(s.measureA) ? getViewportRect(s.measureA) : null);
  const b: Rect | null = pair?.b ?? (!pair && isValid(s.measureB) ? getViewportRect(s.measureB) : null);

  const box = (key: string, r: Rect, name: string) => {
    svg.push(<rect key={`${key}-r`} className="hl hl-ab" x={r.x} y={r.y} width={r.width} height={r.height} />);
    html.push(
      <Label key={`${key}-l`} x={r.x + 14} y={r.y - 2} anchor="above" tone="orange">
        <b>{name}</b>
        <span className="dim">{formatSizeShort(r.width, r.height, opts)}</span>
      </Label>,
    );
  };
  if (a) box('a', a, 'A');
  if (b) box('b', b, 'B');
  if (!a || !b) return { svg, html };

  const an = analyze(a, b, EPS);

  // Linee di allineamento (bordi e centri condivisi)
  if (s.settings.showAlignment) {
    const top = Math.min(a.y, b.y) - 14;
    const bottom = Math.max(a.y + a.height, b.y + b.height) + 14;
    const left = Math.min(a.x, b.x) - 14;
    const right = Math.max(a.x + a.width, b.x + b.width) + 14;
    an.alignments.forEach((al, i) => {
      if (al.axis === 'x') {
        svg.push(<line key={`al${i}`} className="align" x1={al.position} y1={top} x2={al.position} y2={bottom} />);
        html.push(
          <Label key={`al${i}-l`} x={al.position} y={bottom} anchor="below" tone="coral" className="is-small">
            {alignText(al)}
          </Label>,
        );
      } else {
        svg.push(<line key={`al${i}`} className="align" x1={left} y1={al.position} x2={right} y2={al.position} />);
        html.push(
          <Label key={`al${i}-l`} x={right} y={al.position} anchor="right" tone="coral" className="is-small">
            {alignText(al)}
          </Label>,
        );
      }
    });
  }

  // Sovrapposizione
  if (an.overlapRect) {
    const o = an.overlapRect;
    svg.push(<rect key="ov" className="ov-fill" x={o.x} y={o.y} width={o.width} height={o.height} />);
    html.push(
      <Label key="ov-l" x={o.x + o.width / 2} y={o.y + o.height / 2} anchor="center" tone="lime">
        <b>Sovrapposti</b>
        <span className="dim">{formatSizeShort(o.width, o.height, opts)}</span>
        <span className="u">{unitLabel(opts.unit)}</span>
      </Label>,
    );
  }

  const tick = (x: number, y: number, horizontal: boolean, cls: string, key: string) => (
    <line
      key={key}
      className={`tick ${cls}`}
      x1={horizontal ? x : x - 5}
      y1={horizontal ? y - 5 : y}
      x2={horizontal ? x : x + 5}
      y2={horizontal ? y + 5 : y}
    />
  );
  const ext = (p: Point, r: Rect, cls: string, key: string) => {
    const q = closestPointOnRect(p, r);
    if (Math.hypot(q.x - p.x, q.y - p.y) < EPS) return null;
    return <line key={key} className={`ext ${cls}`} x1={p.x} y1={p.y} x2={q.x} y2={q.y} />;
  };

  // Gap orizzontale (cyan)
  const h = an.horizontal;
  if (h) {
    svg.push(
      <line key="eh-a" className="edge cyan" x1={an.pa.x} y1={a.y} x2={an.pa.x} y2={a.y + a.height} />,
      <line key="eh-b" className="edge cyan" x1={an.pb.x} y1={b.y} x2={an.pb.x} y2={b.y + b.height} />,
      ext({ x: h.x1, y: h.y1 }, a, 'cyan', 'xh-a'),
      ext({ x: h.x2, y: h.y2 }, b, 'cyan', 'xh-b'),
      <line key="h" className="seg cyan" x1={h.x1} y1={h.y1} x2={h.x2} y2={h.y2} />,
      tick(h.x1, h.y1, true, 'cyan', 'th1'),
      tick(h.x2, h.y2, true, 'cyan', 'th2'),
    );
    html.push(
      <Label key="h-l" x={(h.x1 + h.x2) / 2} y={h.y1 - 6} anchor="above" tone="cyan">
        <Num v={an.gapX} opts={opts} />
      </Label>,
    );
  }

  // Gap verticale (violetto)
  const v = an.vertical;
  if (v) {
    svg.push(
      <line key="ev-a" className="edge violet" x1={a.x} y1={an.pa.y} x2={a.x + a.width} y2={an.pa.y} />,
      <line key="ev-b" className="edge violet" x1={b.x} y1={an.pb.y} x2={b.x + b.width} y2={an.pb.y} />,
      ext({ x: v.x1, y: v.y1 }, a, 'violet', 'xv-a'),
      ext({ x: v.x2, y: v.y2 }, b, 'violet', 'xv-b'),
      <line key="v" className="seg violet" x1={v.x1} y1={v.y1} x2={v.x2} y2={v.y2} />,
      tick(v.x1, v.y1, false, 'violet', 'tv1'),
      tick(v.x2, v.y2, false, 'violet', 'tv2'),
    );
    html.push(
      <Label key="v-l" x={v.x1 + 8} y={(v.y1 + v.y2) / 2} anchor="right" tone="violet">
        <Num v={an.gapY} opts={opts} />
      </Label>,
    );
  }

  // Distanza minima euclidea (lime), solo in diagonale
  const d = an.diagonal;
  if (d) {
    svg.push(
      <line key="d" className="seg lime dashed" x1={d.x1} y1={d.y1} x2={d.x2} y2={d.y2} />,
      <circle key="d1" className="dot lime" cx={d.x1} cy={d.y1} r="3.5" />,
      <circle key="d2" className="dot lime" cx={d.x2} cy={d.y2} r="3.5" />,
    );
    const dp = diagonalLabelPoint(d, 30);
    html.push(
      <Label key="d-l" x={dp.x} y={dp.y} anchor="center" tone="lime">
        <Num v={an.distance} opts={opts} />
      </Label>,
    );
  }

  // Bordi che si toccano
  if (an.relation === 'touching') {
    html.push(
      <Label key="t-l" x={an.pa.x} y={an.pa.y} anchor="center" tone="lime">
        {formatValue(0, opts)}
        <span className="u">{unitLabel(opts.unit)} · si toccano</span>
      </Label>,
    );
  }

  return { svg, html };
}
