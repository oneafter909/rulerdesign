import { beforeEach, describe, expect, it } from 'vitest';
import { exitMode, setMode } from '../src/content/actions';
import { isRulerActive } from '../src/content/derived';
import { getState, resetState } from '../src/content/store';

const snap = () => {
  const s = getState();
  return { mode: s.mode, combo: s.combo, ruler: isRulerActive(s) };
};

describe('modalità: Measure e Ruler combinabili', () => {
  beforeEach(() => resetState());

  it('Measure poi Ruler: restano attivi entrambi', () => {
    setMode('measure');
    expect(snap()).toEqual({ mode: 'measure', combo: false, ruler: false });
    setMode('ruler');
    expect(snap()).toEqual({ mode: 'measure', combo: true, ruler: true });
  });

  it('Ruler poi Measure: restano attivi entrambi', () => {
    setMode('ruler');
    setMode('measure');
    expect(snap()).toEqual({ mode: 'measure', combo: true, ruler: true });
  });

  it('un secondo clic su Ruler toglie solo il righello', () => {
    setMode('measure');
    setMode('ruler');
    setMode('ruler');
    expect(snap()).toEqual({ mode: 'measure', combo: false, ruler: false });
  });

  it('un secondo clic su Measure toglie solo Measure e lascia il righello', () => {
    setMode('measure');
    setMode('ruler');
    setMode('measure');
    expect(snap()).toEqual({ mode: 'ruler', combo: false, ruler: true });
  });

  it('Inspect è esclusivo e azzera la combinazione', () => {
    setMode('measure');
    setMode('ruler');
    setMode('inspect');
    expect(snap()).toEqual({ mode: 'inspect', combo: false, ruler: false });
  });

  it('exitMode esce da tutto', () => {
    setMode('measure');
    setMode('ruler');
    exitMode();
    expect(snap()).toEqual({ mode: 'idle', combo: false, ruler: false });
  });

  it('un solo strumento attivo si disattiva con il suo pulsante', () => {
    setMode('ruler');
    setMode('ruler');
    expect(snap()).toEqual({ mode: 'idle', combo: false, ruler: false });
  });
});

describe('righello: modifica degli estremi', () => {
  it('moveRulerPoint sposta solo l\'estremo indicato', async () => {
    const { startDraft, updateDraft, commitDraft, moveRulerPoint } = await import('../src/content/actions');
    resetState();
    startDraft({ x: 10, y: 10 });
    updateDraft({ x: 110, y: 10 });
    commitDraft();
    const id = getState().rulers[0].id;
    moveRulerPoint(id, 2, { x: 110, y: 60 });
    expect(getState().rulers[0]).toMatchObject({ x1: 10, y1: 10, x2: 110, y2: 60 });
    moveRulerPoint(id, 1, { x: 0, y: 0 });
    expect(getState().rulers[0]).toMatchObject({ x1: 0, y1: 0, x2: 110, y2: 60 });
  });
});

describe('Box model: stato di riposo = cursore, salvo righello', () => {
  beforeEach(() => resetState());
  it('acceso da idle o da Measure passa a Inspect', async () => {
    const { toggleBoxModel } = await import('../src/content/actions');
    toggleBoxModel();
    expect(snap().mode).toBe('inspect');
    resetState();
    setMode('measure');
    toggleBoxModel();
    expect(getState()).toMatchObject({ mode: 'inspect', boxModel: true });
  });
  it('con il righello attivo resta dov\'è', async () => {
    const { toggleBoxModel } = await import('../src/content/actions');
    setMode('ruler');
    toggleBoxModel();
    expect(getState()).toMatchObject({ mode: 'ruler', boxModel: true });
  });
  it('uscendo da Measure/Ruler con Box model torna al cursore; da Inspect lo spegne', async () => {
    const { toggleBoxModel } = await import('../src/content/actions');
    setMode('ruler');
    toggleBoxModel();
    setMode('ruler');
    expect(getState()).toMatchObject({ mode: 'inspect', boxModel: true });
    exitMode();
    expect(getState()).toMatchObject({ mode: 'idle', boxModel: false });
  });
});

describe('righello: spostamento intero', () => {
  it('translateRuler mantiene lunghezza e angolo', async () => {
    const { startDraft, updateDraft, commitDraft, translateRuler } = await import('../src/content/actions');
    resetState();
    startDraft({ x: 10, y: 10 });
    updateDraft({ x: 110, y: 60 });
    commitDraft();
    const origin = { ...getState().rulers[0] };
    translateRuler(origin.id, origin, 30, -5);
    expect(getState().rulers[0]).toMatchObject({ x1: 40, y1: 5, x2: 140, y2: 55 });
    translateRuler(origin.id, origin, 0, 0);
    expect(getState().rulers[0]).toMatchObject({ x1: 10, y1: 10, x2: 110, y2: 60 });
  });
});
