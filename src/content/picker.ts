/**
 * Picker: gestisce il puntatore sulla "superficie di cattura" mostrata solo mentre una modalità
 * (Inspect, Measure, Ruler) è attiva. Poiché la superficie vive nello Shadow DOM dell'estensione e
 * copre la viewport, la pagina non riceve né click né hover: nessuna navigazione o invio form accidentale.
 * Da inattivo la superficie non esiste e la pagina non viene intercettata in alcun modo.
 *
 * Con Measure + Ruler attivi insieme (combo) un clic seleziona l'elemento A/B, mentre un trascinamento
 * oltre `DRAG_THRESHOLD` px crea una misura del righello.
 */
import { constrainToAxis } from '../shared/geometry';
import type { Point } from '../shared/types';
import {
  commitDraft,
  cancelDraft,
  pickHovered,
  setHover,
  setRulerCursor,
  startDraft,
  updateDraft,
} from './actions';
import { isRulerActive } from './derived';
import { deepElementFromPoint, findScrollableAncestor, scrollOffset, type HitResult } from './dom-utils';
import { snapDocPoint } from './ruler-engine';
import { getState } from './store';

/** Spostamento minimo (px) oltre il quale, in modalità combinata, il gesto diventa una misura del righello. */
const DRAG_THRESHOLD = 4;

export function attachPicker(surface: HTMLElement, host: Element): () => void {
  let raf = 0;
  let last: { x: number; y: number; shift: boolean } | null = null;
  let dragging = false;
  let activePointer = -1;
  /** Combo: pressione senza ancora un trascinamento (potrebbe essere un clic). */
  let pending: { x: number; y: number; start: Point } | null = null;
  /** Il clic generato dopo un trascinamento non deve selezionare nessun elemento. */
  let suppressClick = false;

  /** Hit test ignorando temporaneamente la superficie stessa. */
  const hit = (x: number, y: number): HitResult => {
    surface.style.pointerEvents = 'none';
    try {
      return deepElementFromPoint(x, y, host);
    } finally {
      surface.style.pointerEvents = '';
    }
  };

  const docPoint = (x: number, y: number): Point => {
    const s = scrollOffset();
    return { x: x + s.x, y: y + s.y };
  };

  const process = (): void => {
    raf = 0;
    if (!last) return;
    const { x, y, shift } = last;
    const state = getState();
    const h = hit(x, y);
    const picking = state.mode === 'inspect' || state.mode === 'measure';

    if (picking) {
      // durante il trascinamento del righello l'evidenziazione degli elementi sparisce
      if (dragging) setHover(null, null);
      else setHover(h.el, h.crossOrigin);
    }
    if (!isRulerActive(state)) return;

    const snap = snapDocPoint(docPoint(x, y), h.el, state.settings.snap);
    setRulerCursor({ x, y }, snap.snapX, snap.snapY);

    if (pending && !dragging && Math.hypot(x - pending.x, y - pending.y) > DRAG_THRESHOLD) {
      dragging = true;
      startDraft(pending.start);
      pending = null;
    }
    const draft = getState().draft;
    if (dragging && draft) {
      let end = snap.point;
      if (shift) end = constrainToAxis({ x: draft.x1, y: draft.y1 }, end);
      updateDraft(end);
    }
  };

  const queue = (e: PointerEvent | MouseEvent): void => {
    last = { x: e.clientX, y: e.clientY, shift: e.shiftKey };
    if (!raf) raf = requestAnimationFrame(process);
  };

  const onMove = (e: PointerEvent): void => queue(e);

  const capture = (e: PointerEvent): void => {
    activePointer = e.pointerId;
    try {
      surface.setPointerCapture(e.pointerId);
    } catch {
      /* non critico */
    }
  };

  const onDown = (e: PointerEvent): void => {
    if (e.button !== 0) return;
    e.preventDefault();
    const state = getState();
    if (!isRulerActive(state)) return;
    const h = hit(e.clientX, e.clientY);
    const snap = snapDocPoint(docPoint(e.clientX, e.clientY), h.el, state.settings.snap);
    suppressClick = false;
    capture(e);
    last = { x: e.clientX, y: e.clientY, shift: e.shiftKey };
    if (state.mode === 'ruler') {
      dragging = true;
      startDraft(snap.point);
    } else {
      // combo: decide al movimento se è un clic (elemento) o un trascinamento (righello)
      pending = { x: e.clientX, y: e.clientY, start: snap.point };
    }
  };

  const finishDrag = (): void => {
    if (!dragging) return;
    // applico l'ultima posizione pendente prima di chiudere la misura
    if (raf) {
      cancelAnimationFrame(raf);
      process();
    }
    dragging = false;
    activePointer = -1;
    suppressClick = true;
    commitDraft();
  };

  const onUp = (e: PointerEvent): void => {
    if (e.pointerId !== activePointer) return;
    last = { x: e.clientX, y: e.clientY, shift: e.shiftKey };
    if (pending) {
      // nessun trascinamento: resta un clic, gestito da onClick
      pending = null;
      activePointer = -1;
      return;
    }
    finishDrag();
  };

  const onCancel = (e: PointerEvent): void => {
    if (e.pointerId !== activePointer) return;
    dragging = false;
    pending = null;
    activePointer = -1;
    cancelDraft();
  };

  const onClick = (e: MouseEvent): void => {
    e.preventDefault();
    e.stopPropagation();
    if (suppressClick) {
      suppressClick = false;
      return;
    }
    if (e.button !== 0) return;
    const state = getState();
    if (state.mode !== 'inspect' && state.mode !== 'measure') return;
    const h = hit(e.clientX, e.clientY);
    setHover(h.el, h.crossOrigin);
    pickHovered(e.shiftKey);
  };

  const onLeave = (): void => {
    if (dragging || pending) return;
    const state = getState();
    if (isRulerActive(state)) setRulerCursor(null, null, null);
    if (state.mode !== 'ruler') setHover(null, null);
  };

  // La superficie intercetta anche la rotellina: la inoltro al contenitore scrollabile sotto il puntatore.
  const onWheel = (e: WheelEvent): void => {
    const h = hit(e.clientX, e.clientY);
    const scroller = findScrollableAncestor(h.el, e.deltaX, e.deltaY);
    if (!scroller) return; // scroll nativo del documento
    e.preventDefault();
    scroller.scrollBy({ left: e.deltaX, top: e.deltaY });
  };

  const stop = (e: Event): void => e.stopPropagation();

  surface.addEventListener('pointermove', onMove);
  surface.addEventListener('pointerdown', onDown);
  surface.addEventListener('pointerup', onUp);
  surface.addEventListener('pointercancel', onCancel);
  surface.addEventListener('pointerleave', onLeave);
  surface.addEventListener('click', onClick);
  surface.addEventListener('wheel', onWheel, { passive: false });
  surface.addEventListener('dblclick', stop);
  surface.addEventListener('auxclick', stop);

  return () => {
    if (raf) cancelAnimationFrame(raf);
    surface.removeEventListener('pointermove', onMove);
    surface.removeEventListener('pointerdown', onDown);
    surface.removeEventListener('pointerup', onUp);
    surface.removeEventListener('pointercancel', onCancel);
    surface.removeEventListener('pointerleave', onLeave);
    surface.removeEventListener('click', onClick);
    surface.removeEventListener('wheel', onWheel);
    surface.removeEventListener('dblclick', stop);
    surface.removeEventListener('auxclick', stop);
    if (dragging) cancelDraft();
  };
}
