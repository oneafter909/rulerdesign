import { closeTool, setPanel, updateSettings, updateToolbar } from '../../content/actions';
import type { AppState } from '../../content/store';
import { DEFAULT_TOOLBAR, PRODUCT_NAME, SHORTCUTS } from '../../shared/constants';
import { unitLabel } from '../../shared/units';
import { Notice, PanelHeader, Segmented, Switch } from '../components/controls';

export function SettingsPanel({ s }: { s: AppState }) {
  const st = s.settings;
  const dpr = window.devicePixelRatio || 1;
  return (
    <>
      <PanelHeader title="Impostazioni" onClose={() => setPanel(null)} />
      <div className="pt-panel-body">
        <div className="pt-field">
          <span>Tema</span>
          <Segmented
            label="Tema"
            value={st.theme}
            options={[
              { value: 'dark', label: 'Scuro' },
              { value: 'light', label: 'Chiaro' },
            ]}
            onChange={(v) => updateSettings({ theme: v })}
          />
        </div>

        <div className="pt-field">
          <span>Unità di misura</span>
          <Segmented
            label="Unità di misura"
            value={st.unit}
            options={[
              { value: 'css', label: 'CSS px' },
              { value: 'device', label: 'Device px' },
            ]}
            onChange={(v) => updateSettings({ unit: v })}
          />
        </div>
        <p className="pt-hint">
          <b>CSS px</b>: unità di layout del browser (default). <b>Device px</b>: conversione = CSS px × devicePixelRatio
          (ora {dpr.toFixed(2).replace(/\.?0+$/, '')}); include lo zoom del browser e non è una verifica dei pixel fisici dello schermo.
          Valori attuali: {unitLabel(st.unit)}.
        </p>

        <div className="pt-field">
          <span>Decimali</span>
          <Segmented
            label="Decimali"
            value={st.decimals}
            options={[
              { value: 0, label: 'Interi' },
              { value: 1, label: '1 decimale' },
            ]}
            onChange={(v) => updateSettings({ decimals: v })}
          />
        </div>

        <Switch checked={st.copyWithUnit} onChange={(v) => updateSettings({ copyWithUnit: v })} label="Copia i valori con l’unità" hint="Clic su un valore: copia “24” oppure “24 CSS px”. Shift+clic inverte." />
        <Switch checked={st.snap} onChange={(v) => updateSettings({ snap: v })} label="Snap del righello" hint="Aggancia a bordi e centri degli elementi." />

        <section className="pt-sec">
          <h3>Scorciatoie</h3>
          <ul className="pt-keys">
            {SHORTCUTS.map((k) => (
              <li key={k.key}>
                <kbd>{k.key}</kbd> <span>{k.label}</span>
              </li>
            ))}
          </ul>
          <p className="pt-hint">
            Attive solo con la toolbar aperta e mai mentre scrivi in un campo. Scorciatoia globale di Chrome per aprire {PRODUCT_NAME}: Alt+Shift+P
            (modificabile da <code>chrome://extensions/shortcuts</code>).
          </p>
        </section>

        <div className="pt-actions">
          <button type="button" className="pt-btn-text" onClick={() => updateToolbar({ x: DEFAULT_TOOLBAR.x, y: DEFAULT_TOOLBAR.y, minimized: false })}>
            Ripristina posizione
          </button>
          <button type="button" className="pt-btn-text danger" onClick={closeTool}>
            Chiudi {PRODUCT_NAME}
          </button>
        </div>
        <Notice>Tutto resta nel browser: nessun account, nessuna telemetria, nessun dato della pagina viene inviato.</Notice>
      </div>
    </>
  );
}
