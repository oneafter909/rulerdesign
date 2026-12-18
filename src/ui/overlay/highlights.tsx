import type { ReactNode } from 'react';
import { describeElement, getViewportRect } from '../../content/dom-utils';
import { isValid } from '../../content/derived';
import type { AppState } from '../../content/store';
import { formatSizeShort } from '../../shared/units';
import type { DisplayOptions } from '../../shared/types';
import { Label } from '../components/Label';
import type { Layer } from './types';

function ElementTag({ el, opts }: { el: Element; opts: DisplayOptions }) {
  const r = getViewportRect(el);
  return (
    <>
      <b className="tag">{describeElement(el)}</b>
      <span className="dim">{formatSizeShort(r.width, r.height, opts)}</span>
    </>
  );
}

/** Evidenziazione dell'elemento sotto il puntatore e dell'elemento selezionato in Inspect. */
export function highlightLayer(s: AppState, opts: DisplayOptions): Layer {
  const svg: ReactNode[] = [];
  const html: ReactNode[] = [];
  const picking = (s.mode === 'inspect' || s.mode === 'measure') && !s.draft;

  const hover =
    picking && isValid(s.hover) && s.hover !== s.selected && s.hover !== s.measureA && s.hover !== s.measureB
      ? s.hover
      : null;
  if (hover) {
    const r = getViewportRect(hover);
    svg.push(<rect key="hover" className="hl hl-hover" x={r.x} y={r.y} width={r.width} height={r.height} />);
    const next = s.replaceTarget ?? (!s.measureA ? 'A' : !s.measureB ? 'B' : 'B');
    html.push(
      <Label key="hover-l" x={r.x + r.width / 2} y={r.y + r.height + 6} anchor="below" tone="dark" clamp>
        <ElementTag el={hover} opts={opts} />
        {s.mode === 'measure' && <span className="hint">clic → {next}</span>}
        {s.hoverCrossOrigin === hover && <span className="hint warn">iframe cross-origin</span>}
      </Label>,
    );
  }

  if (isValid(s.selected)) {
    const r = getViewportRect(s.selected);
    svg.push(<rect key="sel" className="hl hl-selected" x={r.x} y={r.y} width={r.width} height={r.height} />);
    html.push(
      <Label key="sel-l" x={r.x + r.width / 2} y={r.y - 6} anchor="above" tone="violet" clamp>
        <ElementTag el={s.selected} opts={opts} />
      </Label>,
    );
  }

  return { svg, html };
}
