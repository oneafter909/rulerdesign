import type { PointerEvent as ReactPointerEvent, ReactNode } from 'react';
import { addGuide, moveGuide, removeGuide } from '../../content/actions';
import { scrollOffset, viewportSize } from '../../content/dom-utils';
import { getState, type AppState } from '../../content/store';
import { RULER_STRIP } from '../../shared/constants';
import { formatNumber } from '../../shared/units';
import { Label } from '../components/Label';
import type { Layer } from './types';

type Axis = 'x' | 'y';

/** Trascina una guida (nuova o esistente). Si elimina rilasciandola sul righello o fuori dalla viewport. */
function startGuideDrag(axis: Axis, id: number | null, e: ReactPointerEvent): void {
  e.preventDefault();
  e.stopPropagation();
  const toDoc = (ev: { clientX: number; clientY: number }): number => {
    const sc = scrollOffset();
    return axis === 'x' ? ev.clientX + sc.x : ev.clientY + sc.y;
  };
  const gid = id ?? addGuide(axis, toDoc(e));
  const move = (ev: PointerEvent): void => moveGuide(gid, toDoc(ev));
  const up = (ev: PointerEvent): void => {
    window.removeEventListener('pointermove', move, true);
    window.removeEventListener('pointerup', up, true);
    window.removeEventListener('pointercancel', up, true);
    const { w, h } = viewportSize();
    const showRulers = getState().settings.showRulers;
    const onStrip = showRulers && (axis === 'x' ? ev.clientX < RULER_STRIP : ev.clientY < RULER_STRIP);
    const outside = ev.clientX < 0 || ev.clientY < 0 || ev.clientX > w || ev.clientY > h;
    if (onStrip || outside) removeGuide(gid);
  };
  window.addEventListener('pointermove', move, true);
  window.addEventListener('pointerup', up, true);
  window.addEventListener('pointercancel', up, true);
}

/** Griglia configurabile ancorata all'origine del documento. */
export function gridLayer(s: AppState): Layer {
  if (!s.guidesOn || !s.settings.showGrid) return {};
  const gs = s.settings.gridSize;
  const sc = scrollOffset();
  const major = gs * 4;
  return {
    svg: (
      <g key="grid" className="grid">
        <defs>
          <pattern id="pt-grid-minor" width={gs} height={gs} x={-sc.x} y={-sc.y} patternUnits="userSpaceOnUse">
            <path d={`M${gs} 0H0V${gs}`} fill="none" className="grid-minor" />
          </pattern>
          <pattern id="pt-grid-major" width={major} height={major} x={-sc.x} y={-sc.y} patternUnits="userSpaceOnUse">
            <path d={`M${major} 0H0V${major}`} fill="none" className="grid-major" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#pt-grid-minor)" />
        <rect width="100%" height="100%" fill="url(#pt-grid-major)" />
      </g>
    ),
  };
}

function ticksPath(axis: Axis, from: number, length: number): { d: string; labels: Array<{ at: number; text: string }> } {
  const first = Math.ceil(from / 10) * 10;
  const last = from + length;
  let d = '';
  const labels: Array<{ at: number; text: string }> = [];
  for (let v = first; v <= last; v += 10) {
    const at = v - from;
    const len = v % 100 === 0 ? 12 : v % 50 === 0 ? 8 : 4;
    d += axis === 'x' ? `M${at + 0.5} ${RULER_STRIP}v${-len}` : `M${RULER_STRIP} ${at + 0.5}h${-len}`;
    if (v % 100 === 0) labels.push({ at, text: String(v) });
  }
  return { d, labels };
}

/** Righelli ai bordi della viewport (coordinate documento) e guide trascinabili. */
export function guidesLayer(s: AppState): Layer {
  if (!s.guidesOn) return {};
  const svg: ReactNode[] = [];
  const html: ReactNode[] = [];
  const sc = scrollOffset();
  const { w, h } = viewportSize();

  for (const g of s.guides) {
    const vertical = g.axis === 'x';
    const at = g.pos - (vertical ? sc.x : sc.y);
    if (at < -2 || at > (vertical ? w : h) + 2) continue;
    const props = vertical ? { x1: at, y1: 0, x2: at, y2: '100%' } : { x1: 0, y1: at, x2: '100%', y2: at };
    svg.push(
      <g key={`g${g.id}`}>
        <line className="guide" {...props} />
        <line
          className={`guide-hit ${vertical ? 'v' : 'h'}`}
          {...props}
          onPointerDown={(e) => startGuideDrag(g.axis, g.id, e)}
          onDoubleClick={() => removeGuide(g.id)}
        />
      </g>,
    );
    html.push(
      <Label
        key={`g${g.id}-l`}
        x={vertical ? at + 4 : RULER_STRIP + 8}
        y={vertical ? RULER_STRIP + 10 : at - 2}
        anchor={vertical ? 'right' : 'above'}
        tone="coral"
        className="is-small"
      >
        {formatNumber(g.pos, 0)}
      </Label>,
    );
  }

  if (s.settings.showRulers) {
    const top = ticksPath('x', sc.x, w);
    const left = ticksPath('y', sc.y, h);
    html.push(
      <div key="rt" className="pt-ruler top" onPointerDown={(e) => startGuideDrag('y', null, e)} title="Trascina per creare una guida orizzontale">
        <svg width={w} height={RULER_STRIP}>
          <path d={top.d} />
          {top.labels.map((l) => (
            <text key={l.text} x={l.at + 3} y={9}>
              {l.text}
            </text>
          ))}
        </svg>
      </div>,
      <div key="rl" className="pt-ruler left" onPointerDown={(e) => startGuideDrag('x', null, e)} title="Trascina per creare una guida verticale">
        <svg width={RULER_STRIP} height={h}>
          <path d={left.d} />
          {left.labels.map((l) => (
            <text key={l.text} x={2} y={l.at + 10} className="v">
              {l.text}
            </text>
          ))}
        </svg>
      </div>,
      <div key="rc" className="pt-ruler corner" aria-hidden="true">
        px
      </div>,
    );
  }
  return { svg, html };
}
