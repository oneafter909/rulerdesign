import type { PointerEvent as ReactPointerEvent, ReactNode } from 'react';
import { moveRulerPoint, removeRuler, setRulerCursor, translateRuler } from '../../content/actions';
import { isRulerActive } from '../../content/derived';
import { deepElementFromPoint, scrollOffset } from '../../content/dom-utils';
import { snapDocPoint } from '../../content/ruler-engine';
import { getState, type AppState } from '../../content/store';
import { constrainToAxis, diagonalLabelPoint, distanceBetweenPoints } from '../../shared/geometry';
import type { DisplayOptions, RulerMeasure } from '../../shared/types';
import { formatValue, unitLabel } from '../../shared/units';
import { Icon } from '../components/Icon';
import { Label } from '../components/Label';
import { Num } from './format';
import type { Layer } from './types';

/** Attributo sull'host: durante il drag i tondini non intercettano il puntatore, così l'hit test vede la pagina. */
const DRAGGING_ATTR = 'data-pt-dragging';

/**
 * Trascina un estremo di una misura già creata. Agganciato a bordi/centri come in creazione
 * (se Snap è attivo); Shift vincola a 0°, 45° o 90° rispetto all'altro estremo.
 */
function startHandleDrag(id: number, which: 1 | 2, e: ReactPointerEvent<SVGCircleElement>): void {
  if (e.button !== 0) return;
  e.preventDefault();
  e.stopPropagation();
  const root = e.currentTarget.getRootNode();
  const host = root instanceof ShadowRoot ? root.host : null;
  if (!host) return;
  host.setAttribute(DRAGGING_ATTR, '');
  const move = (ev: PointerEvent): void => {
    const state = getState();
    const m = state.rulers.find((r) => r.id === id);
    if (!m) return;
    const sc = scrollOffset();
    const hit = deepElementFromPoint(ev.clientX, ev.clientY, host);
    const snap = snapDocPoint({ x: ev.clientX + sc.x, y: ev.clientY + sc.y }, hit.el, state.settings.snap);
    let p = snap.point;
    if (ev.shiftKey) {
      const other = which === 1 ? { x: m.x2, y: m.y2 } : { x: m.x1, y: m.y1 };
      p = constrainToAxis(other, p);
    }
    moveRulerPoint(id, which, p);
    setRulerCursor({ x: ev.clientX, y: ev.clientY }, snap.snapX, snap.snapY);
  };
  const up = (): void => {
    window.removeEventListener('pointermove', move, true);
    window.removeEventListener('pointerup', up, true);
    window.removeEventListener('pointercancel', up, true);
    host.removeAttribute(DRAGGING_ATTR);
    setRulerCursor(null, null, null);
  };
  window.addEventListener('pointermove', move, true);
  window.addEventListener('pointerup', up, true);
  window.addEventListener('pointercancel', up, true);
}

/** Trascina l'intero righello dalla linea. Shift: solo in orizzontale o in verticale. */
function startLineDrag(id: number, e: ReactPointerEvent<SVGLineElement>): void {
  if (e.button !== 0) return;
  const origin = getState().rulers.find((r) => r.id === id);
  if (!origin) return;
  e.preventDefault();
  e.stopPropagation();
  const root = e.currentTarget.getRootNode();
  const host = root instanceof ShadowRoot ? root.host : null;
  host?.setAttribute(DRAGGING_ATTR, '');
  const sx = e.clientX;
  const sy = e.clientY;
  const move = (ev: PointerEvent): void => {
    let dx = ev.clientX - sx;
    let dy = ev.clientY - sy;
    if (ev.shiftKey) {
      if (Math.abs(dx) >= Math.abs(dy)) dy = 0;
      else dx = 0;
    }
    translateRuler(id, origin, dx, dy);
  };
  const up = (): void => {
    window.removeEventListener('pointermove', move, true);
    window.removeEventListener('pointerup', up, true);
    window.removeEventListener('pointercancel', up, true);
    host?.removeAttribute(DRAGGING_ATTR);
  };
  window.addEventListener('pointermove', move, true);
  window.addEventListener('pointerup', up, true);
  window.addEventListener('pointercancel', up, true);
}

function measureNodes(m: RulerMeasure, opts: DisplayOptions, svg: ReactNode[], html: ReactNode[], draft: boolean) {
  const sc = scrollOffset();
  const x1 = m.x1 - sc.x;
  const y1 = m.y1 - sc.y;
  const x2 = m.x2 - sc.x;
  const y2 = m.y2 - sc.y;
  const d = distanceBetweenPoints({ x: m.x1, y: m.y1 }, { x: m.x2, y: m.y2 });
  const k = draft ? 'draft' : `m${m.id}`;

  if (d.absDx > 0.5 && d.absDy > 0.5) {
    svg.push(
      <line key={`${k}-dx`} className="seg cyan dashed" x1={x1} y1={y1} x2={x2} y2={y1} />,
      <line key={`${k}-dy`} className="seg violet dashed" x1={x2} y1={y1} x2={x2} y2={y2} />,
    );
    html.push(
      <Label key={`${k}-lx`} x={(x1 + x2) / 2} y={y1 + (y2 >= y1 ? -6 : 6)} anchor={y2 >= y1 ? 'above' : 'below'} tone="cyan" className="is-small">
        X <Num v={d.absDx} opts={opts} />
      </Label>,
      <Label key={`${k}-ly`} x={x2 + (x2 >= x1 ? 8 : -8)} y={(y1 + y2) / 2} anchor={x2 >= x1 ? 'right' : 'left'} tone="violet" className="is-small">
        Y <Num v={d.absDy} opts={opts} />
      </Label>,
    );
  }
  svg.push(
    <line key={`${k}-d`} className="seg lime" x1={x1} y1={y1} x2={x2} y2={y2} />,
    <circle key={`${k}-p1`} className="dot lime" cx={x1} cy={y1} r="4" />,
    <circle key={`${k}-p2`} className="dot lime" cx={x2} cy={y2} r="4" />,
  );
  if (!draft) {
    // linea di presa: trascinandola si sposta l'intero righello; sopra, i tondini degli estremi
    svg.push(
      <line key={`${k}-mv`} className="ruler-move" x1={x1} y1={y1} x2={x2} y2={y2} onPointerDown={(e) => startLineDrag(m.id, e)}>
        <title>Trascina per spostare il righello (Shift: solo orizzontale o verticale)</title>
      </line>,
    );
    // area di presa più grande dei tondini: trascinandola si modifica l'estremo
    svg.push(
      <circle key={`${k}-h1`} className="ruler-handle" cx={x1} cy={y1} r="10" onPointerDown={(e) => startHandleDrag(m.id, 1, e)}>
        <title>Trascina per spostare l’estremo (Shift: 0°/45°/90°)</title>
      </circle>,
      <circle key={`${k}-h2`} className="ruler-handle" cx={x2} cy={y2} r="10" onPointerDown={(e) => startHandleDrag(m.id, 2, e)}>
        <title>Trascina per spostare l’estremo (Shift: 0°/45°/90°)</title>
      </circle>,
    );
  }
  const both = d.absDx > 0.5 && d.absDy > 0.5;
  const lp = both
    ? diagonalLabelPoint({ x1, y1, x2, y2, length: d.distance }, 30)
    : { x: (x1 + x2) / 2, y: (y1 + y2) / 2 };
  html.push(
    <Label
      key={`${k}-ld`}
      x={lp.x}
      y={lp.y}
      anchor="center"
      tone="lime"
      interactive={!draft}
    >
      <Num v={d.distance} opts={opts} />
      {!draft && (
        <button
          type="button"
          className="pt-label-x"
          aria-label="Rimuovi misura"
          title="Rimuovi misura"
          onPointerDown={(e) => e.stopPropagation()}
          onClick={(e) => {
            e.stopPropagation();
            removeRuler(m.id);
          }}
        >
          <Icon name="close" size={11} />
        </button>
      )}
    </Label>,
  );
  if (draft) {
    html.push(
      <Label key={`${k}-c`} x={x2 + 12} y={y2 + 16} anchor="right" tone="dark" className="is-small">
        x {formatValue(m.x2, opts)} · y {formatValue(m.y2, opts)}
        <span className="u">{unitLabel(opts.unit)}</span>
      </Label>,
    );
  }
}

/** Misure del righello libero (coordinate documento: scorrono con la pagina) e guide di snap. */
export function rulerLayer(s: AppState, opts: DisplayOptions): Layer {
  const svg: ReactNode[] = [];
  const html: ReactNode[] = [];

  for (const m of s.rulers) measureNodes(m, opts, svg, html, false);
  if (s.draft) measureNodes(s.draft, opts, svg, html, true);

  if (s.cursor && !s.draft && (isRulerActive(s) || s.rulers.length > 0)) {
    const sc = scrollOffset();
    const { x, y } = s.snapGuide;
    const sx = x !== null ? x - sc.x : s.cursor.x;
    const sy = y !== null ? y - sc.y : s.cursor.y;
    if (x !== null) svg.push(<line key="snx" className="snap-line" x1={sx} y1={0} x2={sx} y2="100%" />);
    if (y !== null) svg.push(<line key="sny" className="snap-line" x1={0} y1={sy} x2="100%" y2={sy} />);
    svg.push(<circle key="cur" className={`cursor-dot${x !== null || y !== null ? ' snapped' : ''}`} cx={sx} cy={sy} r="4.5" />);
  }
  if (isRulerActive(s) && s.draft) {
    const sc = scrollOffset();
    const { x, y } = s.snapGuide;
    if (x !== null) svg.push(<line key="snx" className="snap-line" x1={x - sc.x} y1={0} x2={x - sc.x} y2="100%" />);
    if (y !== null) svg.push(<line key="sny" className="snap-line" x1={0} y1={y - sc.y} x2="100%" y2={y - sc.y} />);
  }
  return { svg, html };
}
