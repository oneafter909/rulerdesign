import { describe, expect, it } from 'vitest';
import { measurementSummary, rulerSummary } from '../src/shared/summary';
import { convert, formatNumber, formatValue, formatWithUnit, unitLabel } from '../src/shared/units';
import type { DisplayOptions } from '../src/shared/types';

const css: DisplayOptions = { unit: 'css', decimals: 0, dpr: 2 };
const dev: DisplayOptions = { unit: 'device', decimals: 0, dpr: 2 };

describe('unità', () => {
  it('etichette esplicite', () => {
    expect(unitLabel('css')).toBe('CSS px');
    expect(unitLabel('device')).toBe('device px');
  });

  it('device px = CSS px × devicePixelRatio', () => {
    expect(convert(24, 'css', 2)).toBe(24);
    expect(convert(24, 'device', 2)).toBe(48);
    expect(convert(10, 'device', 1.25)).toBe(12.5);
  });

  it('arrotonda solo in visualizzazione', () => {
    expect(formatNumber(23.6, 0)).toBe('24');
    expect(formatNumber(23.64, 1)).toBe('23.6');
    expect(formatNumber(24.02, 1)).toBe('24');
    expect(formatNumber(-0.2, 0)).toBe('0');
    expect(formatNumber(NaN, 0)).toBe('–');
  });

  it('formatValue / formatWithUnit rispettano unità e decimali', () => {
    expect(formatValue(24, css)).toBe('24');
    expect(formatWithUnit(24, css)).toBe('24 CSS px');
    expect(formatWithUnit(24, dev)).toBe('48 device px');
    expect(formatWithUnit(10.25, { ...css, decimals: 1 })).toBe('10.3 CSS px');
  });
});

describe('riepilogo misurazione', () => {
  const a = { x: 100, y: 100, width: 320, height: 180 };
  const b = { x: 100, y: 304, width: 280, height: 36 };

  it('segue il formato di esempio nelle prime sei righe', () => {
    const text = measurementSummary(
      { labelA: 'div.card', labelB: 'h2.title', a, b, scroll: { x: 0, y: 0 } },
      css,
    );
    expect(text.split('\n').slice(0, 6)).toEqual([
      'Elemento A: div.card',
      'Elemento B: h2.title',
      'Gap orizzontale: 0 CSS px (sovrapposti per 280 CSS px)',
      'Gap verticale: 24 CSS px',
      'Dimensione A: 320 × 180 CSS px',
      'Dimensione B: 280 × 36 CSS px',
    ]);
  });

  it('gap orizzontale 0 per elementi adiacenti, senza dicitura di sovrapposizione', () => {
    const text = measurementSummary(
      {
        labelA: 'a',
        labelB: 'b',
        a: { x: 0, y: 0, width: 100, height: 100 },
        b: { x: 100, y: 0, width: 50, height: 50 },
        scroll: { x: 0, y: 0 },
      },
      css,
    );
    expect(text).toContain('Gap orizzontale: 0 CSS px\n');
  });

  it('usa device px quando selezionato e include la nota sui bounding box', () => {
    const text = measurementSummary(
      { labelA: 'a', labelB: 'b', a, b, scroll: { x: 0, y: 50 } },
      dev,
    );
    expect(text).toContain('Gap verticale: 48 device px');
    expect(text).toContain('Posizione A (documento): x 200, y 300 device px');
    expect(text).toContain('non margin o padding CSS');
  });
});

describe('riepilogo righello', () => {
  it('riporta componenti, diagonale e angolo', () => {
    const text = rulerSummary({ start: { x: 10, y: 10 }, end: { x: 13, y: 14 } }, css);
    expect(text).toContain('Orizzontale: 3 CSS px');
    expect(text).toContain('Verticale: 4 CSS px');
    expect(text).toContain('Diagonale: 5 CSS px');
    expect(text).toContain('Angolo: 53.1°');
  });
});
