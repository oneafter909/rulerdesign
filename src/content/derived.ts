/** Valori derivati dallo stato (sola lettura sul DOM). */
import type { DisplayOptions, Rect, Settings } from '../shared/types';
import { documentToViewport, getViewportRect } from './dom-utils';
import type { AppState } from './store';

/** Il righello libero è attivo da solo (mode ruler) oppure insieme a Measure (combo). */
export function isRulerActive(s: AppState): boolean {
  return s.mode === 'ruler' || (s.mode === 'measure' && s.combo);
}

export function isValid(el: Element | null): el is Element {
  return !!el && el.isConnected;
}

export function getDisplayOptions(settings: Settings): DisplayOptions {
  return {
    unit: settings.unit,
    decimals: settings.decimals,
    dpr: window.devicePixelRatio || 1,
  };
}

export interface MeasureRects {
  /** Rettangoli in coordinate viewport. */
  a: Rect;
  b: Rect;
  locked: boolean;
}

/**
 * Rettangoli di A e B: dal layout corrente oppure, con la misura bloccata, dallo snapshot
 * (salvato in coordinate documento, quindi resta ancorato alla pagina durante lo scroll).
 */
export function resolveMeasureRects(s: AppState): MeasureRects | null {
  if (s.locked) {
    return { a: documentToViewport(s.locked.a), b: documentToViewport(s.locked.b), locked: true };
  }
  if (!isValid(s.measureA) || !isValid(s.measureB)) return null;
  return { a: getViewportRect(s.measureA), b: getViewportRect(s.measureB), locked: false };
}

/** Elemento a cui si riferisce il box model: la selezione, altrimenti l'elemento sotto il puntatore in Inspect. */
export function boxModelTarget(s: AppState): Element | null {
  if (isValid(s.selected)) return s.selected;
  if (s.mode === 'inspect' && isValid(s.hover)) return s.hover;
  return null;
}

export interface Status {
  text: string;
  tone: 'info' | 'success' | 'warn';
}

export function getStatus(s: AppState): Status {
  switch (s.mode) {
    case 'inspect':
      if (s.selected && !isValid(s.selected)) {
        return { text: 'L’elemento selezionato non è più nella pagina: selezionane un altro', tone: 'warn' };
      }
      if (s.selected) return { text: 'Elemento selezionato · clicca per sceglierne un altro', tone: 'success' };
      return { text: 'Clicca un elemento per selezionarlo', tone: 'info' };
    case 'measure': {
      const invalidA = s.measureA && !isValid(s.measureA) && !s.locked;
      const invalidB = s.measureB && !isValid(s.measureB) && !s.locked;
      if (invalidA || invalidB) {
        return {
          text: `L’elemento ${invalidA ? 'A' : 'B'} non è più nella pagina: ripeti la selezione`,
          tone: 'warn',
        };
      }
      if (s.draft) return { text: 'Rilascia per completare la misura del righello', tone: 'info' };
      const tail = s.combo ? ' · trascina per il righello' : '';
      if (s.replaceTarget) return { text: `Clicca il nuovo elemento ${s.replaceTarget}${tail}`, tone: 'info' };
      if (!s.measureA) return { text: `Seleziona il primo elemento${tail}`, tone: 'info' };
      if (!s.measureB) return { text: `Seleziona il secondo elemento${tail}`, tone: 'info' };
      if (s.locked) return { text: `Misurazione completata · bloccata${tail}`, tone: 'success' };
      return { text: `Misurazione completata${tail}`, tone: 'success' };
    }
    case 'ruler':
      if (s.draft) return { text: 'Rilascia per completare la misura', tone: 'info' };
      if (s.rulers.length > 0) {
        return { text: `${s.rulers.length} ${s.rulers.length === 1 ? 'misura' : 'misure'} · trascina per aggiungerne`, tone: 'success' };
      }
      return { text: 'Trascina da un punto a un altro', tone: 'info' };
    default:
      return { text: 'Scegli uno strumento: Inspect, Measure o Ruler', tone: 'info' };
  }
}
