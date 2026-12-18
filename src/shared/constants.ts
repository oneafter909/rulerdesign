import brand from '../brand.json';
import type { Settings, ToolbarState } from './types';

export const PRODUCT_NAME: string = brand.name;
export const PRODUCT_TAGLINE: string = brand.tagline;

export const HOST_TAG = 'pixel-toolkit-root';
export const STORAGE_KEY = 'pixelToolkit.v1';
export const GLOBAL_KEY = '__pixelToolkit__';
/** Impostata dal service worker prima dell'iniezione quando l'avvio arriva dal menu contestuale. */
export const START_KEY = '__pixelToolkitStart__';

/** Tolleranza (CSS px) per considerare due bordi/centri allineati. */
export const ALIGN_EPSILON = 0.5;
/** Distanza massima (CSS px) per lo snap del Ruler. */
export const SNAP_THRESHOLD = 6;
export const GRID_SIZES = [4, 8, 10, 12, 16] as const;
export const RULER_STRIP = 20;
export const MIN_RULER_LENGTH = 2;

export const DEFAULT_SETTINGS: Settings = {
  unit: 'css',
  decimals: 0,
  theme: 'dark',
  snap: true,
  showAlignment: true,
  copyWithUnit: false,
  gridSize: 8,
  showGrid: false,
  showRulers: true,
};

/** x molto grande = allineata al bordo destro della viewport (viene vincolata al render). */
export const DEFAULT_TOOLBAR: ToolbarState = { x: 100000, y: 16, minimized: false };

export const SHORTCUTS: ReadonlyArray<{ key: string; label: string }> = [
  { key: 'I', label: 'Inspect' },
  { key: 'M', label: 'Measure' },
  { key: 'R', label: 'Ruler (da Measure: si combina)' },
  { key: 'B', label: 'Box model' },
  { key: 'G', label: 'Griglia / guide' },
  { key: 'C', label: 'Copia la misura corrente' },
  { key: 'Esc', label: 'Annulla / esci dalla modalità' },
  { key: '↑ ↓', label: 'Elemento padre / figlio (durante la selezione)' },
];
