import { clearGuides, setPanel, toggleGuides, updateSettings } from '../../content/actions';
import type { AppState } from '../../content/store';
import { GRID_SIZES } from '../../shared/constants';
import { PanelHeader, Segmented, Switch } from '../components/controls';
import { Icon } from '../components/Icon';

export function GuidesPanel({ s }: { s: AppState }) {
  const st = s.settings;
  return (
    <>
      <PanelHeader
        title="Griglia e guide"
        onClose={() => {
          toggleGuides();
          setPanel(null);
        }}
      >
        <button type="button" className="pt-mini" onClick={clearGuides} disabled={s.guides.length === 0} aria-label="Cancella le guide" title="Cancella le guide">
          <Icon name="trash" size={14} />
        </button>
      </PanelHeader>
      <div className="pt-panel-body">
        <Switch checked={st.showRulers} onChange={(v) => updateSettings({ showRulers: v })} label="Righelli ai bordi" hint="Coordinate in CSS px dall’origine del documento. Trascina da un righello per creare una guida." />
        <Switch checked={st.showGrid} onChange={(v) => updateSettings({ showGrid: v })} label="Griglia" />
        <div className="pt-field">
          <span>Passo della griglia (CSS px)</span>
          <Segmented
            label="Passo della griglia"
            value={st.gridSize}
            options={GRID_SIZES.map((g) => ({ value: g, label: String(g) }))}
            onChange={(v) => updateSettings({ gridSize: v, showGrid: true })}
          />
        </div>
        <Switch checked={st.showAlignment} onChange={(v) => updateSettings({ showAlignment: v })} label="Linee di allineamento A/B" hint="Mostra bordi e centri condivisi tra i due elementi misurati." />
        <p className="pt-hint">
          {s.guides.length === 0 ? 'Nessuna guida.' : `${s.guides.length} guid${s.guides.length === 1 ? 'a' : 'e'}.`} Trascina una guida per spostarla; doppio clic, o rilascio sul righello, per rimuoverla.
          Griglia e guide sono overlay temporanei: non modificano il layout.
        </p>
      </div>
    </>
  );
}
