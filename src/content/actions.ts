/** Azioni dell'app: l'unico punto che modifica lo stato (la UI e l'input DOM chiamano solo queste funzioni). */
import { MIN_RULER_LENGTH } from '../shared/constants';
import { analyze, distanceBetweenPoints } from '../shared/geometry';
import { elementSummary, measurementSummary, rulerSummary } from '../shared/summary';
import type { Mode, PanelId, Point, RulerMeasure, Settings, ToolbarState } from '../shared/types';
import { copyText } from './clipboard';
import { getDisplayOptions, isRulerActive, isValid, resolveMeasureRects } from './derived';
import { readDesignProps } from './design-props';
import { describeElement, getViewportRect, scrollOffset, viewportToDocument } from './dom-utils';
import { getState, setState } from './store';

let rulerId = 0;
let guideId = 0;
let toastId = 0;
/** Elemento realmente sotto il puntatore: serve a non annullare la navigazione ↑/↓ con micro-movimenti. */
let hoverOrigin: Element | null = null;
let closeHandler: (() => void) | null = null;
let clipboardRoot: ParentNode | undefined;

export function registerCloseHandler(fn: () => void): void {
  closeHandler = fn;
}

export function registerClipboardRoot(root: ParentNode): void {
  clipboardRoot = root;
}

export function closeTool(): void {
  closeHandler?.();
}

/* ------------------------------------------------------------------ */
/* Notifiche                                                            */
/* ------------------------------------------------------------------ */

export function showToast(text: string): void {
  const id = ++toastId;
  setState({ toast: { id, text } });
  setTimeout(() => {
    if (getState().toast?.id === id) setState({ toast: null });
  }, 1800);
}

/* ------------------------------------------------------------------ */
/* Modalità e pannelli                                                  */
/* ------------------------------------------------------------------ */

/**
 * Cambia modalità. Measure e Ruler sono combinabili: da Measure, Ruler si aggiunge (e viceversa);
 * un secondo clic sul pulsante lo toglie, lasciando attivo l'altro. Inspect è esclusivo.
 */
export function setMode(mode: Mode): void {
  const s = getState();
  let next: Mode;
  let combo = false;
  if (mode === 'ruler' && s.mode === 'measure') {
    next = 'measure';
    combo = !s.combo;
  } else if (mode === 'measure' && s.mode === 'ruler') {
    next = 'measure';
    combo = true;
  } else if (mode === 'measure' && s.mode === 'measure' && s.combo) {
    next = 'ruler';
  } else {
    next = s.mode === mode ? 'idle' : mode;
  }
  // Con il Box model acceso lo stato di riposo è il cursore (Inspect), non «nessuno strumento»:
  // uscendo da Measure o Ruler si torna a Inspect; spegnendo Inspect si spegne anche il Box model.
  let boxModel = s.boxModel;
  if (next === 'idle' && boxModel) {
    if (s.mode === 'inspect') boxModel = false;
    else next = 'inspect';
  }
  hoverOrigin = null;
  const patch: Partial<typeof s> = {
    mode: next,
    boxModel,
    combo,
    hover: null,
    hoverStack: [],
    hoverCrossOrigin: null,
    draft: null,
    cursor: null,
    snapGuide: { x: null, y: null },
    replaceTarget: null,
  };
  if (next === 'inspect') patch.panel = 'details';
  else if (next === 'measure') patch.panel = combo && mode === 'ruler' ? s.panel ?? 'measure' : 'measure';
  else if (next === 'ruler') patch.panel = 'ruler';
  else if (s.panel === 'details' || s.panel === 'measure' || s.panel === 'ruler') patch.panel = null;
  setState(patch);
}

/** Esce da tutte le modalità (anche dalla combinazione Measure + Ruler). */
export function exitMode(): void {
  const s = getState();
  hoverOrigin = null;
  // Box model acceso: da Measure/Ruler si torna al cursore; da Inspect si spegne il Box model.
  const toInspect = s.boxModel && s.mode !== 'inspect';
  setState({
    mode: toInspect ? 'inspect' : 'idle',
    boxModel: toInspect ? true : false,
    combo: false,
    hover: null,
    hoverStack: [],
    hoverCrossOrigin: null,
    draft: null,
    cursor: null,
    snapGuide: { x: null, y: null },
    replaceTarget: null,
    panel: toInspect ? 'details' : s.panel === 'details' || s.panel === 'measure' || s.panel === 'ruler' ? null : s.panel,
  });
}

export function setPanel(panel: PanelId | null): void {
  setState({ panel });
}

export function togglePanel(panel: PanelId): void {
  setState((s) => ({ panel: s.panel === panel ? null : panel }));
}

export function toggleBoxModel(): void {
  const s = getState();
  const on = !s.boxModel;
  // Il Box model ha bisogno di un elemento: senza righello attivo si passa al cursore (Inspect).
  if (on && s.mode !== 'inspect' && !isRulerActive(s)) {
    setMode('inspect');
    setState({ boxModel: true });
  } else {
    setState({ boxModel: on });
  }
}

export function toggleGuides(): void {
  const s = getState();
  const on = !s.guidesOn;
  const patch: Partial<typeof s> = { guidesOn: on, panel: on ? 'guides' : s.panel === 'guides' ? null : s.panel };
  if (on && !s.settings.showRulers && !s.settings.showGrid) {
    patch.settings = { ...s.settings, showRulers: true };
  }
  setState(patch);
}

export function updateSettings(patch: Partial<Settings>): void {
  setState((s) => ({ settings: { ...s.settings, ...patch } }));
}

export function updateToolbar(patch: Partial<ToolbarState>): void {
  setState((s) => ({ toolbar: { ...s.toolbar, ...patch } }));
}

/* ------------------------------------------------------------------ */
/* Hover e selezione                                                    */
/* ------------------------------------------------------------------ */

export function setHover(el: Element | null, crossOrigin: Element | null): void {
  const s = getState();
  if (el === hoverOrigin && s.hoverCrossOrigin === crossOrigin) return;
  hoverOrigin = el;
  setState({ hover: el, hoverStack: [], hoverCrossOrigin: crossOrigin });
}

export function hoverParent(): void {
  const s = getState();
  const cur = s.hover;
  const parent = cur?.parentElement;
  if (!cur || !parent) return;
  setState({ hover: parent, hoverStack: [...s.hoverStack, cur] });
}

export function hoverChild(): void {
  const s = getState();
  const child = s.hoverStack[s.hoverStack.length - 1];
  if (!child) return;
  setState({ hover: child, hoverStack: s.hoverStack.slice(0, -1) });
}

/** Seleziona l'elemento attualmente evidenziato (Inspect o Measure, a seconda della modalità). */
export function pickHovered(shiftKey: boolean): void {
  const s = getState();
  const el = s.hover;
  if (!el) return;
  const label = describeElement(el);
  if (s.hoverCrossOrigin === el) {
    showToast('iframe cross-origin: il browser non permette di leggerne il contenuto. Misuro solo il contenitore.');
  }

  if (s.mode === 'inspect') {
    setState({ selected: el, selectedLabel: label, panel: 'details', hoverStack: [] });
    return;
  }
  if (s.mode !== 'measure') return;

  if (!s.replaceTarget && !shiftKey && s.measureA === el && !s.measureB) {
    showToast('Scegli un elemento diverso da A');
    return;
  }
  let target: 'A' | 'B';
  if (s.replaceTarget) target = s.replaceTarget;
  else if (shiftKey && s.measureA) target = 'A';
  else if (!s.measureA) target = 'A';
  else target = 'B';

  setState(
    target === 'A'
      ? { measureA: el, labelA: label }
      : { measureB: el, labelB: label },
  );
  setState({ replaceTarget: null, locked: null, panel: 'measure', hoverStack: [] });
}

export function clearSelection(): void {
  setState({ selected: null, selectedLabel: '', hoverStack: [] });
}

/* ------------------------------------------------------------------ */
/* Measure                                                              */
/* ------------------------------------------------------------------ */

export function swapAB(): void {
  setState((s) => ({
    measureA: s.measureB,
    measureB: s.measureA,
    labelA: s.labelB,
    labelB: s.labelA,
    locked: s.locked ? { a: s.locked.b, b: s.locked.a } : null,
  }));
}

export function clearMeasure(): void {
  setState({ measureA: null, measureB: null, labelA: '', labelB: '', locked: null, replaceTarget: null });
}

export function armReplace(target: 'A' | 'B'): void {
  setState((s) => ({ replaceTarget: s.replaceTarget === target ? null : target }));
}

export function toggleLock(): void {
  const s = getState();
  if (s.locked) {
    setState({ locked: null });
    return;
  }
  if (!isValid(s.measureA) || !isValid(s.measureB)) return;
  setState({
    locked: {
      a: viewportToDocument(getViewportRect(s.measureA)),
      b: viewportToDocument(getViewportRect(s.measureB)),
    },
  });
}

/* ------------------------------------------------------------------ */
/* Ruler                                                                */
/* ------------------------------------------------------------------ */

export function setRulerCursor(cursor: Point | null, snapX: number | null, snapY: number | null): void {
  setState({ cursor, snapGuide: { x: snapX, y: snapY } });
}

export function startDraft(p: Point): void {
  setState({ draft: { id: 0, x1: p.x, y1: p.y, x2: p.x, y2: p.y } });
}

export function updateDraft(p: Point): void {
  setState((s) => (s.draft ? { draft: { ...s.draft, x2: p.x, y2: p.y } } : {}));
}

export function commitDraft(): void {
  const s = getState();
  const d = s.draft;
  if (!d) return;
  const len = distanceBetweenPoints({ x: d.x1, y: d.y1 }, { x: d.x2, y: d.y2 }).distance;
  if (len < MIN_RULER_LENGTH) {
    setState({ draft: null });
    return;
  }
  const measure: RulerMeasure = { ...d, id: ++rulerId };
  setState({ rulers: [...s.rulers, measure], draft: null, panel: s.combo ? s.panel : 'ruler' });
}

export function cancelDraft(): void {
  setState({ draft: null });
}

/** Sposta un estremo (1 = partenza, 2 = arrivo) di una misura del righello già creata. Coordinate documento. */
export function moveRulerPoint(id: number, which: 1 | 2, p: Point): void {
  setState((s) => ({
    rulers: s.rulers.map((r) =>
      r.id !== id ? r : which === 1 ? { ...r, x1: p.x, y1: p.y } : { ...r, x2: p.x, y2: p.y },
    ),
  }));
}

/** Sposta l'intera misura di (dx, dy) rispetto alla posizione `origin`: lunghezza e angolo restano uguali. */
export function translateRuler(id: number, origin: RulerMeasure, dx: number, dy: number): void {
  setState((s) => ({
    rulers: s.rulers.map((r) =>
      r.id !== id ? r : { ...r, x1: origin.x1 + dx, y1: origin.y1 + dy, x2: origin.x2 + dx, y2: origin.y2 + dy },
    ),
  }));
}

export function removeRuler(id: number): void {
  setState((s) => ({ rulers: s.rulers.filter((r) => r.id !== id) }));
}

export function clearRulers(): void {
  setState({ rulers: [], draft: null });
}

/**
 * Trasforma la misura A↔B in misure del righello (persistenti, in coordinate documento):
 * il segmento minimo tra i due rettangoli (diagonale) oppure, se allineati, il gap orizzontale o verticale.
 * Restituisce false se non c'è nulla da misurare (rettangoli che si toccano o si sovrappongono).
 */
export function addRulerFromMeasure(): boolean {
  const s = getState();
  const pair = resolveMeasureRects(s);
  if (!pair) return false;
  const an = analyze(pair.a, pair.b);
  const seg = an.diagonal ?? an.horizontal ?? an.vertical;
  if (!seg) {
    showToast('Gli elementi si toccano o si sovrappongono: nessuna distanza da misurare');
    return false;
  }
  const sc = scrollOffset();
  const measure: RulerMeasure = {
    id: ++rulerId,
    x1: seg.x1 + sc.x,
    y1: seg.y1 + sc.y,
    x2: seg.x2 + sc.x,
    y2: seg.y2 + sc.y,
  };
  setState({ rulers: [...s.rulers, measure] });
  showToast('Righello aggiunto tra A e B');
  return true;
}

/* ------------------------------------------------------------------ */
/* Guide                                                                */
/* ------------------------------------------------------------------ */

export function addGuide(axis: 'x' | 'y', pos: number): number {
  const id = ++guideId;
  setState((s) => ({ guides: [...s.guides, { id, axis, pos }] }));
  return id;
}

export function moveGuide(id: number, pos: number): void {
  setState((s) => ({ guides: s.guides.map((g) => (g.id === id ? { ...g, pos } : g)) }));
}

export function removeGuide(id: number): void {
  setState((s) => ({ guides: s.guides.filter((g) => g.id !== id) }));
}

export function clearGuides(): void {
  setState({ guides: [] });
}

/* ------------------------------------------------------------------ */
/* Copia                                                                */
/* ------------------------------------------------------------------ */

export async function copyValue(text: string): Promise<boolean> {
  const ok = await copyText(text, clipboardRoot);
  return ok;
}

export function rulerText(m: RulerMeasure): string {
  const opts = getDisplayOptions(getState().settings);
  return rulerSummary({ start: { x: m.x1, y: m.y1 }, end: { x: m.x2, y: m.y2 } }, opts);
}

function measureText(): string | null {
  const s = getState();
  const opts = getDisplayOptions(s.settings);
  if (s.locked) {
    const sc = scrollOffset();
    return measurementSummary(
      {
        labelA: s.labelA,
        labelB: s.labelB,
        a: { ...s.locked.a, x: s.locked.a.x - sc.x, y: s.locked.a.y - sc.y },
        b: { ...s.locked.b, x: s.locked.b.x - sc.x, y: s.locked.b.y - sc.y },
        scroll: sc,
      },
      opts,
    );
  }
  if (!isValid(s.measureA) || !isValid(s.measureB)) return null;
  return measurementSummary(
    {
      labelA: describeElement(s.measureA),
      labelB: describeElement(s.measureB),
      a: getViewportRect(s.measureA),
      b: getViewportRect(s.measureB),
      scroll: scrollOffset(),
    },
    opts,
  );
}

export function elementText(el: Element): string {
  const s = getState();
  const opts = getDisplayOptions(s.settings);
  const extra: Array<[string, string]> = [];
  for (const g of readDesignProps(el)) for (const p of g.props) extra.push([p.label, p.copy ?? p.value]);
  return elementSummary({ label: describeElement(el), rect: getViewportRect(el), scroll: scrollOffset(), extra }, opts);
}

/** Testo da copiare per la misura corrente, in base alla modalità attiva. `null` se non c'è nulla. */
export function currentCopyText(): { text: string; what: string } | null {
  const s = getState();
  const asMeasure = () => {
    const t = measureText();
    return t ? { text: t, what: 'misurazione A/B' } : null;
  };
  const asRuler = () => {
    const last = s.draft ?? s.rulers[s.rulers.length - 1];
    return last ? { text: rulerText(last), what: 'misura righello' } : null;
  };
  const asElement = () => {
    const el = isValid(s.selected) ? s.selected : isValid(s.measureA) && !s.measureB ? s.measureA : null;
    return el ? { text: elementText(el), what: describeElement(el) } : null;
  };
  switch (s.mode) {
    case 'measure':
      return asMeasure() ?? asElement();
    case 'ruler':
      return asRuler();
    case 'inspect':
      return asElement();
    default:
      return asMeasure() ?? asElement() ?? asRuler();
  }
}

export async function copyCurrent(): Promise<void> {
  const item = currentCopyText();
  if (!item) {
    showToast('Niente da copiare: seleziona un elemento o crea una misura');
    return;
  }
  const ok = await copyValue(item.text);
  showToast(ok ? `Copied · ${item.what}` : 'Copia non riuscita: il browser ha negato l’accesso agli appunti');
}

export async function copyAllRulers(): Promise<void> {
  const s = getState();
  if (s.rulers.length === 0) return;
  const text = s.rulers.map((m, i) => `#${i + 1}\n${rulerText(m)}`).join('\n\n');
  const ok = await copyValue(text);
  showToast(ok ? `Copied · ${s.rulers.length} misure` : 'Copia non riuscita');
}

/* ------------------------------------------------------------------ */
/* Esc                                                                  */
/* ------------------------------------------------------------------ */

/** Esc a cascata. Restituisce true se ha fatto qualcosa (l'evento va consumato). */
export function handleEscape(): boolean {
  const s = getState();
  if (s.draft) {
    cancelDraft();
    return true;
  }
  if (s.replaceTarget) {
    setState({ replaceTarget: null });
    return true;
  }
  if (s.mode === 'measure' && (s.measureA || s.measureB)) {
    clearMeasure();
    return true;
  }
  if (s.mode === 'inspect' && s.selected) {
    clearSelection();
    return true;
  }
  if (s.mode !== 'idle') {
    exitMode();
    return true;
  }
  if (s.panel) {
    setPanel(null);
    return true;
  }
  return false;
}
