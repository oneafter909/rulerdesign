import { readBoxModel } from '../../content/box-model';
import { getDisplayOptions, isValid } from '../../content/derived';
import { readDesignProps } from '../../content/design-props';
import { describeElement, getViewportRect, scrollOffset } from '../../content/dom-utils';
import { setPanel } from '../../content/actions';
import type { AppState } from '../../content/store';
import { formatValue, unitLabel } from '../../shared/units';
import { CopyValue, Notice, PanelHeader } from '../components/controls';
import { BoxModelDiagram } from './BoxModelDiagram';

export function DetailsPanel({ s }: { s: AppState }) {
  const opts = getDisplayOptions(s.settings);
  const u = unitLabel(opts.unit);
  const withUnit = s.settings.copyWithUnit;
  const el = s.selected;
  const close = () => setPanel(null);

  if (!el) {
    return (
      <>
        <PanelHeader title="Dettagli elemento" onClose={close} />
        <div className="pt-panel-body">
          <p className="pt-empty">
            Attiva <b>Inspect</b> e clicca un elemento della pagina per leggerne dimensioni, box model e proprietà.
          </p>
          <p className="pt-empty small">Durante la selezione: ↑ elemento padre · ↓ elemento figlio.</p>
        </div>
      </>
    );
  }
  if (!isValid(el)) {
    return (
      <>
        <PanelHeader title="Dettagli elemento" onClose={close} />
        <div className="pt-panel-body">
          <Notice tone="warn">
            <b>{s.selectedLabel}</b> non è più nella pagina (rimosso o sostituito dal framework). Seleziona di nuovo
            l’elemento.
          </Notice>
        </div>
      </>
    );
  }

  const rect = getViewportRect(el);
  const sc = scrollOffset();
  const bm = readBoxModel(el);
  const groups = readDesignProps(el);
  const cv = (n: number) => {
    const t = formatValue(n, opts);
    return (
      <CopyValue text={t} unit={u} withUnit={withUnit}>
        {t}
      </CopyValue>
    );
  };

  return (
    <>
      <PanelHeader title="Dettagli elemento" onClose={close} />
      <div className="pt-panel-body">
        <div className="pt-elhead">
          <b className="pt-eltag">{describeElement(el)}</b>
          <span className="pt-chip">
            {cv(rect.width)} × {cv(rect.height)} <i>{u}</i>
          </span>
        </div>

        <section className="pt-sec">
          <h3>Posizione e dimensione</h3>
          <dl className="pt-kv">
            <dt>X / Y viewport</dt>
            <dd>
              {cv(rect.x)} · {cv(rect.y)}
            </dd>
            <dt>X / Y documento</dt>
            <dd>
              {cv(rect.x + sc.x)} · {cv(rect.y + sc.y)}
            </dd>
            <dt>Bounding box</dt>
            <dd>
              {cv(rect.width)} × {cv(rect.height)}
            </dd>
          </dl>
        </section>

        <section className="pt-sec">
          <h3>Box model</h3>
          <BoxModelDiagram bm={bm} opts={opts} withUnit={withUnit} />
          <p className="pt-legend">
            <span className="lg margin">margin</span>
            <span className="lg border">border</span>
            <span className="lg padding">padding</span>
            <span className="lg content">content</span>
          </p>
          {bm.notes.map((n) => (
            <Notice key={n}>{n}</Notice>
          ))}
        </section>

        {groups.map((g) => (
          <section className="pt-sec" key={g.title}>
            <h3>{g.title}</h3>
            <dl className="pt-kv">
              {g.props.map((p) => (
                <div className="pt-kv-row" key={p.label}>
                  <dt>{p.label}</dt>
                  <dd>
                    {p.swatch && <span className="pt-swatch" style={{ background: p.swatch }} />}
                    <CopyValue text={p.copy ?? p.value} title={p.hint ? `${p.hint} — clic per copiare` : undefined}>
                      {p.value}
                    </CopyValue>
                  </dd>
                </div>
              ))}
            </dl>
          </section>
        ))}
      </div>
    </>
  );
}
