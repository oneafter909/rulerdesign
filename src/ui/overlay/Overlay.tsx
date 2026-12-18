import { getDisplayOptions } from '../../content/derived';
import type { AppState } from '../../content/store';
import { boxModelLayer } from './boxmodel';
import { gridLayer, guidesLayer } from './guides';
import { highlightLayer } from './highlights';
import { measureLayer } from './measure';
import { rulerLayer } from './ruler';

/**
 * Overlay sopra la pagina: SVG per linee e riquadri, HTML per label e righelli.
 * Tutto è ricalcolato dal layout corrente a ogni render (scroll, resize e mutazioni aggiornano `layoutTick`).
 */
export function Overlay({ s }: { s: AppState }) {
  const opts = getDisplayOptions(s.settings);
  const layers = [
    gridLayer(s),
    boxModelLayer(s, opts),
    highlightLayer(s, opts),
    measureLayer(s, opts),
    rulerLayer(s, opts),
    guidesLayer(s),
  ];
  return (
    <div className="pt-overlay">
      <svg className="pt-svg" width="100%" height="100%" aria-hidden="true">
        {layers.map((l, i) => (
          <g key={i}>{l.svg}</g>
        ))}
      </svg>
      {layers.map((l, i) => (
        <div key={i} className="pt-html-layer">
          {l.html}
        </div>
      ))}
    </div>
  );
}
