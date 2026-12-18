/** Store minimale dello stato dell'app (nessuna dipendenza), compatibile con useSyncExternalStore. */
import { useSyncExternalStore } from 'react';
import { DEFAULT_SETTINGS, DEFAULT_TOOLBAR } from '../shared/constants';
import type {
  Guide,
  Mode,
  PanelId,
  Point,
  Rect,
  RulerMeasure,
  Settings,
  ToolbarState,
} from '../shared/types';

/** Snapshot della misura bloccata, in coordinate documento. */
export interface LockedSnapshot {
  a: Rect;
  b: Rect;
}

export interface Toast {
  id: number;
  text: string;
}

export interface AppState {
  mode: Mode;
  /** Righello attivo insieme a Measure (mode === 'measure'): clic = elemento, trascinamento = misura libera. */
  combo: boolean;
  panel: PanelId | null;
  boxModel: boolean;
  guidesOn: boolean;

  hover: Element | null;
  /** Elementi "figli" scartati con ↑, recuperabili con ↓. */
  hoverStack: Element[];
  /** iframe cross-origin sotto il puntatore (contenuto non misurabile). */
  hoverCrossOrigin: Element | null;

  selected: Element | null;
  selectedLabel: string;

  measureA: Element | null;
  measureB: Element | null;
  labelA: string;
  labelB: string;
  replaceTarget: 'A' | 'B' | null;
  locked: LockedSnapshot | null;

  rulers: RulerMeasure[];
  draft: RulerMeasure | null;
  /** Posizione del puntatore nel Ruler (viewport) e snap attivo (coordinate documento). */
  cursor: Point | null;
  snapGuide: { x: number | null; y: number | null };
  guides: Guide[];

  toast: Toast | null;
  /** Incrementato a ogni cambiamento di layout/scroll/resize per ridisegnare gli overlay. */
  layoutTick: number;

  settings: Settings;
  toolbar: ToolbarState;
}

export function createInitialState(): AppState {
  return {
    mode: 'idle',
    combo: false,
    panel: null,
    boxModel: false,
    guidesOn: false,
    hover: null,
    hoverStack: [],
    hoverCrossOrigin: null,
    selected: null,
    selectedLabel: '',
    measureA: null,
    measureB: null,
    labelA: '',
    labelB: '',
    replaceTarget: null,
    locked: null,
    rulers: [],
    draft: null,
    cursor: null,
    snapGuide: { x: null, y: null },
    guides: [],
    toast: null,
    layoutTick: 0,
    settings: { ...DEFAULT_SETTINGS },
    toolbar: { ...DEFAULT_TOOLBAR },
  };
}

let state: AppState = createInitialState();
const listeners = new Set<() => void>();

export function getState(): AppState {
  return state;
}

export function setState(patch: Partial<AppState> | ((s: AppState) => Partial<AppState>)): void {
  const next = typeof patch === 'function' ? patch(state) : patch;
  state = { ...state, ...next };
  listeners.forEach((l) => l());
}

export function resetState(initial?: Partial<AppState>): void {
  state = { ...createInitialState(), ...initial };
  listeners.forEach((l) => l());
}

export function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function useAppState(): AppState {
  return useSyncExternalStore(subscribe, getState, getState);
}
