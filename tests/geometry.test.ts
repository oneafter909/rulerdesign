import { describe, expect, it } from 'vitest';
import {
  analyze,
  closestPointOnRect,
  constrainToAxis,
  diagonalLabelPoint,
  distanceBetweenPoints,
  edgeDeltas,
  findAlignments,
  gapX,
  gapY,
  inflateRect,
  intervalGap,
  intervalOverlap,
  minDistance,
  overlapX,
  overlapY,
  placeBox,
  rectFromPoints,
  snapToRects,
} from '../src/shared/geometry';
import type { Rect } from '../src/shared/types';

const R = (x: number, y: number, width: number, height: number): Rect => ({ x, y, width, height });

describe('intervalli', () => {
  it('gap e sovrapposizione su intervalli separati, adiacenti e sovrapposti', () => {
    expect(intervalGap(0, 10, 25, 40)).toBe(15);
    expect(intervalGap(25, 40, 0, 10)).toBe(15);
    expect(intervalGap(0, 10, 10, 20)).toBe(0);
    expect(intervalGap(0, 10, 5, 20)).toBe(0);
    expect(intervalOverlap(0, 10, 25, 40)).toBe(0);
    expect(intervalOverlap(0, 10, 10, 20)).toBe(0);
    expect(intervalOverlap(0, 10, 5, 20)).toBe(5);
  });
});

describe('rettangoli allineati', () => {
  // A sopra B, stesso bordo sinistro, stessa larghezza, 24px di gap verticale
  const a = R(100, 100, 320, 180);
  const b = R(100, 304, 320, 36);

  it('gap orizzontale 0 con sovrapposizione piena, gap verticale 24', () => {
    const r = analyze(a, b);
    expect(r.gapX).toBe(0);
    expect(r.overlapX).toBe(320);
    expect(r.x.kind).toBe('overlap');
    expect(r.gapY).toBe(24);
    expect(r.y.kind).toBe('gap');
    expect(r.distance).toBe(24);
    expect(r.relation).toBe('separate');
    expect(r.overlapRect).toBeNull();
  });

  it('non genera il segmento orizzontale e centra il verticale nella sovrapposizione', () => {
    const r = analyze(a, b);
    expect(r.horizontal).toBeNull();
    expect(r.diagonal).toBeNull();
    expect(r.vertical).toEqual({ x1: 260, y1: 280, x2: 260, y2: 304, length: 24 });
  });

  it('rileva i bordi allineati (left, right, centro X)', () => {
    const al = analyze(a, b).alignments.filter((x) => x.axis === 'x');
    expect(al.map((x) => `${x.a}/${x.b}`).sort()).toEqual(['center/center', 'end/end', 'start/start']);
    expect(al.every((x) => x.position === 100 || x.position === 260 || x.position === 420)).toBe(true);
  });

  it('delta bordi con segno (B − A)', () => {
    expect(edgeDeltas(a, b)).toEqual({
      left: 0,
      right: 0,
      top: 204,
      bottom: 60,
      centerX: 0,
      centerY: 132,
    });
  });
});

describe('rettangoli separati', () => {
  const a = R(0, 0, 100, 50);
  const b = R(140, 10, 60, 30);

  it('gap orizzontale tra bordo destro di A e sinistro di B, nessun gap verticale', () => {
    const r = analyze(a, b);
    expect(r.gapX).toBe(40);
    expect(r.gapY).toBe(0);
    expect(r.overlapY).toBe(30);
    expect(r.y.kind).toBe('overlap');
    expect(r.relation).toBe('separate');
    expect(r.horizontal).toEqual({ x1: 100, y1: 25, x2: 140, y2: 25, length: 40 });
    expect(r.vertical).toBeNull();
  });

  it('il risultato è indipendente dall’ordine A/B (tranne il segno dei delta)', () => {
    const ab = analyze(a, b);
    const ba = analyze(b, a);
    expect(ba.gapX).toBe(ab.gapX);
    expect(ba.gapY).toBe(ab.gapY);
    expect(ba.overlapX).toBe(ab.overlapX);
    expect(ba.overlapY).toBe(ab.overlapY);
    expect(ba.distance).toBe(ab.distance);
    expect(ba.horizontal?.length).toBe(ab.horizontal?.length);
    expect(ba.deltas.left).toBe(-ab.deltas.left);
    expect(ba.deltas.bottom).toBe(-ab.deltas.bottom);
  });

  it('funzioni elementari coerenti con analyze()', () => {
    expect(gapX(a, b)).toBe(40);
    expect(gapY(a, b)).toBe(0);
    expect(overlapX(a, b)).toBe(0);
    expect(overlapY(a, b)).toBe(30);
    expect(minDistance(a, b)).toBe(40);
  });
});

describe('rettangoli adiacenti (si toccano)', () => {
  it('gap 0 e nessuna sovrapposizione: relazione "touching"', () => {
    const r = analyze(R(0, 0, 100, 100), R(100, 0, 50, 100));
    expect(r.gapX).toBe(0);
    expect(r.overlapX).toBe(0);
    expect(r.x.kind).toBe('touch');
    expect(r.relation).toBe('touching');
    expect(r.distance).toBe(0);
    expect(r.horizontal).toBeNull();
  });

  it('rileva il bordo condiviso come allineamento (A.end = B.start)', () => {
    const al = findAlignments(R(0, 0, 100, 100), R(100, 0, 50, 100));
    expect(al.some((x) => x.axis === 'x' && x.a === 'end' && x.b === 'start' && x.position === 100)).toBe(true);
  });
});

describe('rettangoli sovrapposti', () => {
  const a = R(0, 0, 100, 100);
  const b = R(60, 70, 100, 100);

  it('gap 0 su entrambi gli assi, sovrapposizione 40 × 30 e regione di intersezione', () => {
    const r = analyze(a, b);
    expect(r.gapX).toBe(0);
    expect(r.gapY).toBe(0);
    expect(r.overlapX).toBe(40);
    expect(r.overlapY).toBe(30);
    expect(r.relation).toBe('overlap');
    expect(r.distance).toBe(0);
    expect(r.overlapRect).toEqual({ x: 60, y: 70, width: 40, height: 30 });
    expect(r.horizontal).toBeNull();
    expect(r.vertical).toBeNull();
    expect(r.diagonal).toBeNull();
  });
});

describe('rettangoli contenuti uno nell’altro', () => {
  const outer = R(0, 0, 400, 300);
  const inner = R(20, 30, 100, 50);

  it('riconosce contenimento in entrambe le direzioni', () => {
    expect(analyze(outer, inner).relation).toBe('a-contains-b');
    expect(analyze(inner, outer).relation).toBe('b-contains-a');
  });

  it('i delta dei bordi descrivono i margini interni', () => {
    const d = edgeDeltas(outer, inner);
    expect(d.left).toBe(20);
    expect(d.top).toBe(30);
    expect(d.right).toBe(120 - 400);
    expect(d.bottom).toBe(80 - 300);
  });

  it('rettangoli identici', () => {
    expect(analyze(outer, { ...outer }).relation).toBe('identical');
  });

  it('un rettangolo con bordo condiviso resta contenuto', () => {
    expect(analyze(outer, R(0, 0, 100, 100)).relation).toBe('a-contains-b');
  });
});

describe('rettangoli in diagonale', () => {
  const a = R(0, 0, 100, 100);
  const b = R(130, 140, 50, 50);

  it('gap su entrambi gli assi e distanza euclidea minima (3-4-5)', () => {
    const r = analyze(a, b);
    expect(r.gapX).toBe(30);
    expect(r.gapY).toBe(40);
    expect(r.distance).toBe(50);
    expect(r.diagonal).toEqual({ x1: 100, y1: 100, x2: 130, y2: 140, length: 50 });
  });

  it('segmenti a L lungo i bordi affacciati', () => {
    const r = analyze(a, b);
    expect(r.horizontal).toEqual({ x1: 100, y1: 100, x2: 130, y2: 100, length: 30 });
    expect(r.vertical).toEqual({ x1: 130, y1: 100, x2: 130, y2: 140, length: 40 });
  });

  it('funziona con A in basso a destra e B in alto a sinistra', () => {
    const r = analyze(b, a);
    expect(r.gapX).toBe(30);
    expect(r.gapY).toBe(40);
    expect(r.distance).toBe(50);
    expect(r.pa).toEqual({ x: 130, y: 140 });
    expect(r.pb).toEqual({ x: 100, y: 100 });
  });
});

describe('precisione', () => {
  it('non arrotonda i valori interni', () => {
    const r = analyze(R(0.25, 0, 10.5, 10), R(20.75, 0, 5, 5));
    expect(r.gapX).toBeCloseTo(10, 10);
    const r2 = analyze(R(0, 0, 10.333, 10), R(20.5, 0, 5, 5));
    expect(r2.gapX).toBeCloseTo(10.167, 10);
  });
});

describe('Ruler: distanza tra punti', () => {
  it('componenti con segno, diagonale e angolo', () => {
    const d = distanceBetweenPoints({ x: 10, y: 10 }, { x: 13, y: 14 });
    expect(d.dx).toBe(3);
    expect(d.dy).toBe(4);
    expect(d.distance).toBe(5);
    expect(d.absDx).toBe(3);
    const rev = distanceBetweenPoints({ x: 13, y: 14 }, { x: 10, y: 10 });
    expect(rev.dx).toBe(-3);
    expect(rev.absDx).toBe(3);
    expect(rev.distance).toBe(5);
  });

  it('angolo normalizzato 0..360 con asse Y verso il basso', () => {
    expect(distanceBetweenPoints({ x: 0, y: 0 }, { x: 10, y: 0 }).angle).toBe(0);
    expect(distanceBetweenPoints({ x: 0, y: 0 }, { x: 0, y: 10 }).angle).toBe(90);
    expect(distanceBetweenPoints({ x: 0, y: 0 }, { x: 0, y: -10 }).angle).toBe(270);
  });

  it('vincolo ad assi con Shift', () => {
    const s = { x: 0, y: 0 };
    expect(constrainToAxis(s, { x: 100, y: 10 })).toEqual({ x: 100, y: 0 });
    expect(constrainToAxis(s, { x: 5, y: 100 })).toEqual({ x: 0, y: 100 });
    expect(constrainToAxis(s, { x: 60, y: 50 })).toEqual({ x: 60, y: 60 });
    expect(constrainToAxis(s, { x: -60, y: 50 })).toEqual({ x: -60, y: 60 });
  });

  it('rectFromPoints è indipendente dall’ordine dei punti', () => {
    expect(rectFromPoints({ x: 10, y: 20 }, { x: 4, y: 50 })).toEqual(R(4, 20, 6, 30));
  });
});

describe('label della diagonale', () => {
  it('si sposta sul lato opposto al gomito della L', () => {
    // diagonale da (0,0) a (30,40): gomito in (30,0); il punto medio (15,20) si sposta verso il basso-sinistra
    const p = diagonalLabelPoint({ x1: 0, y1: 0, x2: 30, y2: 40, length: 50 }, 25);
    expect(p.x).toBeCloseTo(15 - 15, 10);
    expect(p.y).toBeCloseTo(20 + 20, 10);
  });
  it('segmento nullo: resta nel punto medio', () => {
    expect(diagonalLabelPoint({ x1: 5, y1: 5, x2: 5, y2: 5, length: 0 }, 10)).toEqual({ x: 5, y: 5 });
  });
});

describe('snap', () => {
  const rects = [R(100, 100, 200, 100)];
  it('aggancia a bordi e centri entro la soglia, per asse', () => {
    const s = snapToRects({ x: 103, y: 152 }, rects, 6);
    expect(s.snapX).toBe(100);
    expect(s.snapY).toBe(150);
    expect(s.point).toEqual({ x: 100, y: 150 });
  });
  it('non aggancia oltre la soglia', () => {
    const s = snapToRects({ x: 120, y: 120 }, rects, 6);
    expect(s.snapX).toBeNull();
    expect(s.snapY).toBeNull();
    expect(s.point).toEqual({ x: 120, y: 120 });
  });
  it('sceglie il candidato più vicino', () => {
    const s = snapToRects({ x: 202, y: 0 }, rects, 6);
    expect(s.snapX).toBe(200);
  });
});

describe('utilità', () => {
  it('closestPointOnRect', () => {
    expect(closestPointOnRect({ x: 0, y: 0 }, R(10, 10, 20, 20))).toEqual({ x: 10, y: 10 });
    expect(closestPointOnRect({ x: 15, y: 50 }, R(10, 10, 20, 20))).toEqual({ x: 15, y: 30 });
    expect(closestPointOnRect({ x: 15, y: 15 }, R(10, 10, 20, 20))).toEqual({ x: 15, y: 15 });
  });

  it('inflateRect espande e riduce senza dimensioni negative', () => {
    expect(inflateRect(R(10, 10, 100, 50), { top: 5, right: 6, bottom: 7, left: 8 })).toEqual(R(2, 5, 114, 62));
    expect(inflateRect(R(10, 10, 10, 10), { top: -20, right: 0, bottom: 0, left: -20 }).width).toBe(0);
  });

  it('placeBox mantiene il box dentro la viewport e inverte il lato se serve', () => {
    // label sopra il punto ma non c'è spazio: va sotto
    expect(placeBox('above', 50, 5, 40, 20, 800, 600)).toEqual({ x: 30, y: 5 });
    // label fuori dal bordo destro: clamp
    expect(placeBox('center', 795, 300, 60, 20, 800, 600)).toEqual({ x: 736, y: 290 });
    // a destra non ci sta: va a sinistra
    expect(placeBox('right', 780, 100, 60, 20, 800, 600)).toEqual({ x: 720, y: 90 });
  });
});
