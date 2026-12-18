/** Rettangolo in CSS px. Le coordinate sono nello spazio indicato dal contesto (viewport o documento). */
export interface Rect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface Point {
  x: number;
  y: number;
}

export interface Segment {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  /** Lunghezza in CSS px (valore non arrotondato). */
  length: number;
}

export type Mode = 'idle' | 'inspect' | 'measure' | 'ruler';
export type PanelId = 'details' | 'measure' | 'ruler' | 'guides' | 'settings';
export type UnitMode = 'css' | 'device';
export type ThemeMode = 'dark' | 'light';
export type Decimals = 0 | 1;

export interface Settings {
  unit: UnitMode;
  decimals: Decimals;
  theme: ThemeMode;
  /** Snap del Ruler a bordi e centri degli elementi DOM. */
  snap: boolean;
  /** Mostra le linee di allineamento tra A e B. */
  showAlignment: boolean;
  /** Copia i valori singoli con l'unità inclusa (Shift+clic inverte). */
  copyWithUnit: boolean;
  gridSize: number;
  showGrid: boolean;
  showRulers: boolean;
}

export interface ToolbarState {
  x: number;
  y: number;
  minimized: boolean;
}

export interface PersistedData {
  settings: Settings;
  toolbar: ToolbarState;
}

/** Opzioni di visualizzazione dei valori numerici. */
export interface DisplayOptions {
  unit: UnitMode;
  decimals: Decimals;
  dpr: number;
}

/** Misura del righello libero. Le coordinate sono nello spazio documento (scorrono con la pagina). */
export interface RulerMeasure {
  id: number;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

export interface Guide {
  id: number;
  axis: 'x' | 'y';
  /** Posizione nello spazio documento. */
  pos: number;
}
