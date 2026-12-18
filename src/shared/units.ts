/**
 * Conversione e formattazione delle unità.
 *
 * - `css`: CSS px, l'unità di layout del browser (default).
 * - `device`: valore DERIVATO = CSS px × window.devicePixelRatio. Non è una verifica dei pixel fisici:
 *   devicePixelRatio include anche lo zoom del browser e non tiene conto di eventuali scaling del sistema
 *   operativo diversi da quelli riportati dal browser. Per questo è etichettato "device px".
 */
import type { DisplayOptions, UnitMode } from './types';

export function unitLabel(unit: UnitMode): string {
  return unit === 'device' ? 'device px' : 'CSS px';
}

export function convert(cssPx: number, unit: UnitMode, dpr: number): number {
  return unit === 'device' ? cssPx * dpr : cssPx;
}

/** Formatta un numero con 0 o 1 decimale (1 decimale: eliminato se .0) e senza "-0". */
export function formatNumber(value: number, decimals: 0 | 1): string {
  if (!Number.isFinite(value)) return '–';
  const factor = decimals === 1 ? 10 : 1;
  const rounded = Math.round(value * factor) / factor;
  const text = rounded.toFixed(decimals);
  const cleaned = decimals === 1 && text.endsWith('.0') ? text.slice(0, -2) : text;
  return cleaned === '-0' ? '0' : cleaned;
}

/** Solo il numero, convertito nell'unità selezionata. */
export function formatValue(cssPx: number, opts: DisplayOptions): string {
  return formatNumber(convert(cssPx, opts.unit, opts.dpr), opts.decimals);
}

/** Numero + unità, ad esempio "24 CSS px". */
export function formatWithUnit(cssPx: number, opts: DisplayOptions): string {
  return `${formatValue(cssPx, opts)} ${unitLabel(opts.unit)}`;
}

/** Coppia "W × H" con unità. */
export function formatSize(width: number, height: number, opts: DisplayOptions): string {
  return `${formatValue(width, opts)} × ${formatValue(height, opts)} ${unitLabel(opts.unit)}`;
}

/** Coppia "W × H" senza unità (per le label compatte sulla pagina). */
export function formatSizeShort(width: number, height: number, opts: DisplayOptions): string {
  return `${formatValue(width, opts)} × ${formatValue(height, opts)}`;
}
