import { clearRulers, copyAllRulers, rulerText, removeRuler, setPanel, updateSettings, copyValue, showToast } from '../../content/actions';
import { getDisplayOptions } from '../../content/derived';
import type { AppState } from '../../content/store';
import { distanceBetweenPoints } from '../../shared/geometry';
import { formatValue, unitLabel } from '../../shared/units';
import { ComboTabs, CopyValue, Notice, PanelHeader, Switch } from '../components/controls';
import { Icon } from '../components/Icon';

export function RulerPanel({ s }: { s: AppState }) {
  const opts = getDisplayOptions(s.settings);
  const u = unitLabel(opts.unit);
  const withUnit = s.settings.copyWithUnit;
  const list = s.rulers;

  return (
    <>
      <PanelHeader title="Righello" onClose={() => setPanel(null)}>
        <button type="button" className="pt-mini" onClick={() => void copyAllRulers()} disabled={list.length === 0} aria-label="Copia tutte le misure" title="Copia tutte le misure">
          <Icon name="copy" size={14} />
        </button>
        <button type="button" className="pt-mini" onClick={clearRulers} disabled={list.length === 0} aria-label="Cancella tutte le misure" title="Cancella tutte le misure">
          <Icon name="trash" size={14} />
        </button>
      </PanelHeader>
      {s.combo && <ComboTabs active="ruler" rulers={s.rulers.length} />}
      <div className="pt-panel-body">
        <Switch
          checked={s.settings.snap}
          onChange={(v) => updateSettings({ snap: v })}
          label="Snap a bordi e centri"
          hint="Aggancia ai bordi e ai centri degli elementi vicini. Shift: vincola a 0°, 45° o 90°."
        />

        {list.length === 0 && (
          <p className="pt-empty">Trascina da un punto a un altro, anche su aree vuote. Puoi tenere più misure contemporaneamente.</p>
        )}

        <ol className="pt-rulers">
          {list.map((m, i) => {
            const d = distanceBetweenPoints({ x: m.x1, y: m.y1 }, { x: m.x2, y: m.y2 });
            const cv = (n: number, cls?: string) => {
              const t = formatValue(n, opts);
              return (
                <CopyValue text={t} unit={u} withUnit={withUnit} className={cls}>
                  {t}
                </CopyValue>
              );
            };
            return (
              <li key={m.id} className="pt-card">
                <div className="pt-card-head">
                  <span className="pt-badge lime">{i + 1}</span>
                  <span className="pt-ruler-main">
                    <span className="cyan">X {cv(d.absDx, 'tone-cyan')}</span>
                    <span className="violet">Y {cv(d.absDy, 'tone-violet')}</span>
                    <span className="lime">D {cv(d.distance, 'tone-lime')}</span>
                    <i>{u}</i>
                  </span>
                  <button
                    type="button"
                    className="pt-mini"
                    aria-label={`Copia misura ${i + 1}`}
                    title="Copia questa misura"
                    onClick={async () => showToast((await copyValue(rulerText(m))) ? `Copied · misura ${i + 1}` : 'Copia non riuscita')}
                  >
                    <Icon name="copy" size={14} />
                  </button>
                  <button type="button" className="pt-mini" aria-label={`Rimuovi misura ${i + 1}`} title="Rimuovi" onClick={() => removeRuler(m.id)}>
                    <Icon name="trash" size={14} />
                  </button>
                </div>
                <p className="pt-coords">
                  da ({cv(m.x1)}, {cv(m.y1)}) a ({cv(m.x2)}, {cv(m.y2)}) · {d.angle.toFixed(1)}°
                </p>
              </li>
            );
          })}
        </ol>
        <Notice>Le coordinate sono nello spazio documento: le misure scorrono insieme alla pagina.</Notice>
      </div>
    </>
  );
}
