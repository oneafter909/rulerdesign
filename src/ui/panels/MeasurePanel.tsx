import { addRulerFromMeasure, armReplace, clearMeasure, copyCurrent, setPanel, swapAB, toggleLock } from '../../content/actions';
import { getDisplayOptions, isValid, resolveMeasureRects } from '../../content/derived';
import { describeElement, scrollOffset } from '../../content/dom-utils';
import type { AppState } from '../../content/store';
import { analyze, type AxisRelation } from '../../shared/geometry';
import type { DisplayOptions, Rect } from '../../shared/types';
import { formatValue, unitLabel } from '../../shared/units';
import { ComboTabs, CopyValue, Notice, PanelHeader } from '../components/controls';
import { Icon } from '../components/Icon';

function Value({ v, opts, withUnit, tone }: { v: number; opts: DisplayOptions; withUnit: boolean; tone?: string }) {
  const t = formatValue(v, opts);
  return (
    <CopyValue text={t} unit={unitLabel(opts.unit)} withUnit={withUnit} className={tone ? `tone-${tone}` : undefined}>
      <span className="big">{t}</span> <i>{unitLabel(opts.unit)}</i>
    </CopyValue>
  );
}

function Axis({ rel, opts, withUnit, tone }: { rel: AxisRelation; opts: DisplayOptions; withUnit: boolean; tone: string }) {
  if (rel.kind === 'gap') return <Value v={rel.gap} opts={opts} withUnit={withUnit} tone={tone} />;
  return (
    <>
      <Value v={0} opts={opts} withUnit={withUnit} tone={tone} />
      <span className="pt-tag">{rel.kind === 'overlap' ? `sovrapposti per ${formatValue(rel.overlap, opts)}` : 'si toccano'}</span>
    </>
  );
}

function ElementCard({
  name,
  el,
  fallback,
  rect,
  armed,
  onArm,
  opts,
  withUnit,
  locked,
}: {
  name: 'A' | 'B';
  el: Element | null;
  fallback: string;
  rect: Rect | null;
  armed: boolean;
  onArm: () => void;
  opts: DisplayOptions;
  withUnit: boolean;
  locked: boolean;
}) {
  const sc = scrollOffset();
  const u = unitLabel(opts.unit);
  const cv = (n: number) => {
    const t = formatValue(n, opts);
    return (
      <CopyValue text={t} unit={u} withUnit={withUnit}>
        {t}
      </CopyValue>
    );
  };
  const valid = isValid(el);
  return (
    <div className={`pt-card ab-${name.toLowerCase()}${armed ? ' is-armed' : ''}`}>
      <div className="pt-card-head">
        <span className="pt-badge">{name}</span>
        <b className="pt-eltag">{valid && el ? describeElement(el) : fallback || '—'}</b>
        <button type="button" className="pt-mini" onClick={onArm} aria-pressed={armed} aria-label={`Sostituisci ${name}`} title={`Sostituisci ${name}: clicca poi il nuovo elemento`}>
          <Icon name="replace" size={14} />
        </button>
      </div>
      {rect ? (
        <dl className="pt-kv compact">
          <dt>Dimensione</dt>
          <dd>
            {cv(rect.width)} × {cv(rect.height)} <i>{u}</i>
          </dd>
          <dt>Viewport</dt>
          <dd>
            x {cv(rect.x)} · y {cv(rect.y)}
          </dd>
          <dt>Documento</dt>
          <dd>
            x {cv(rect.x + sc.x)} · y {cv(rect.y + sc.y)}
          </dd>
        </dl>
      ) : (
        <p className="pt-empty small">
          {el && !valid && !locked ? 'Elemento non più nella pagina: ripeti la selezione.' : 'Non selezionato'}
        </p>
      )}
    </div>
  );
}

export function MeasurePanel({ s }: { s: AppState }) {
  const opts = getDisplayOptions(s.settings);
  const withUnit = s.settings.copyWithUnit;
  const pair = resolveMeasureRects(s);
  const an = pair ? analyze(pair.a, pair.b) : null;
  const aRect = pair?.a ?? null;
  const bRect = pair?.b ?? null;
  const transformed = [s.measureA, s.measureB].some((el) => isValid(el) && getComputedStyle(el).transform !== 'none');
  const hasAny = !!(s.measureA || s.measureB);

  return (
    <>
      <PanelHeader title="Misura A ↔ B" onClose={() => setPanel(null)}>
        <button type="button" className="pt-mini" onClick={swapAB} disabled={!hasAny} aria-label="Inverti A e B" title="Inverti A e B">
          <Icon name="swap" size={14} />
        </button>
        <button
          type="button"
          className={`pt-mini${s.locked ? ' is-on' : ''}`}
          onClick={toggleLock}
          disabled={!pair}
          aria-pressed={!!s.locked}
          aria-label={s.locked ? 'Sblocca misurazione' : 'Blocca misurazione'}
          title={s.locked ? 'Sblocca: torna a seguire il layout' : 'Blocca: congela i valori e la posizione durante lo scroll'}
        >
          <Icon name={s.locked ? 'lock' : 'unlock'} size={14} />
        </button>
        <button type="button" className="pt-mini" onClick={clearMeasure} disabled={!hasAny} aria-label="Cancella misurazione" title="Cancella misurazione">
          <Icon name="trash" size={14} />
        </button>
      </PanelHeader>
      {s.combo && <ComboTabs active="measure" rulers={s.rulers.length} />}
      <div className="pt-panel-body">
        <div className="pt-pair">
          <ElementCard
            name="A"
            el={s.measureA}
            fallback={s.labelA}
            rect={aRect ?? null}
            armed={s.replaceTarget === 'A'}
            onArm={() => armReplace('A')}
            opts={opts}
            withUnit={withUnit}
            locked={!!s.locked}
          />
          <ElementCard
            name="B"
            el={s.measureB}
            fallback={s.labelB}
            rect={bRect ?? null}
            armed={s.replaceTarget === 'B'}
            onArm={() => armReplace('B')}
            opts={opts}
            withUnit={withUnit}
            locked={!!s.locked}
          />
        </div>

        {!an && (
          <p className="pt-empty">
            {!s.measureA
              ? 'Clicca il primo elemento (A), poi il secondo (B).'
              : !s.measureB
                ? 'Ora clicca il secondo elemento (B).'
                : 'Uno degli elementi non è più valido: ripeti la selezione.'}
          </p>
        )}

        {an && (
          <>
            <section className="pt-sec">
              <h3>Distanza tra bounding box</h3>
              <dl className="pt-kv results">
                <dt className="cyan">Gap orizzontale</dt>
                <dd>
                  <Axis rel={an.x} opts={opts} withUnit={withUnit} tone="cyan" />
                </dd>
                <dt className="violet">Gap verticale</dt>
                <dd>
                  <Axis rel={an.y} opts={opts} withUnit={withUnit} tone="violet" />
                </dd>
                <dt className="lime">Distanza minima</dt>
                <dd>
                  <Value v={an.distance} opts={opts} withUnit={withUnit} tone="lime" />
                </dd>
                {an.overlapRect && (
                  <>
                    <dt>Sovrapposizione</dt>
                    <dd>
                      <Value v={an.overlapRect.width} opts={opts} withUnit={withUnit} /> ×{' '}
                      <Value v={an.overlapRect.height} opts={opts} withUnit={withUnit} />
                    </dd>
                  </>
                )}
                {an.relation === 'a-contains-b' && (
                  <>
                    <dt>Relazione</dt>
                    <dd>B è contenuto in A</dd>
                  </>
                )}
                {an.relation === 'b-contains-a' && (
                  <>
                    <dt>Relazione</dt>
                    <dd>A è contenuto in B</dd>
                  </>
                )}
              </dl>
            </section>

            <section className="pt-sec">
              <h3>Differenza bordi (B − A)</h3>
              <dl className="pt-kv grid4">
                {(
                  [
                    ['Left', an.deltas.left],
                    ['Right', an.deltas.right],
                    ['Top', an.deltas.top],
                    ['Bottom', an.deltas.bottom],
                    ['Centro X', an.deltas.centerX],
                    ['Centro Y', an.deltas.centerY],
                  ] as const
                ).map(([k, v]) => (
                  <div className="pt-kv-row" key={k}>
                    <dt>{k}</dt>
                    <dd className={Math.abs(v) < 0.5 ? 'is-zero' : ''}>
                      <CopyValue text={formatValue(v, opts)} unit={unitLabel(opts.unit)} withUnit={withUnit}>
                        {v > 0.0001 ? '+' : ''}
                        {formatValue(v, opts)}
                      </CopyValue>
                    </dd>
                  </div>
                ))}
              </dl>
              {an.alignments.length > 0 && <p className="pt-hint">Allineati: {an.alignments.length} bordi/centri (linee tratteggiate sulla pagina).</p>}
            </section>

            <Notice>
              Sono distanze geometriche tra bounding box (<code>getBoundingClientRect</code>), non margin o padding CSS.
            </Notice>
            {transformed && (
              <Notice tone="warn">Un elemento ha un transform CSS: la misura usa il bounding box del risultato, non la forma ruotata.</Notice>
            )}
          </>
        )}

        <div className="pt-actions">
          <button type="button" className="pt-btn-text" onClick={() => void copyCurrent()} disabled={!hasAny}>
            <Icon name="copy" size={15} /> Copia riepilogo
          </button>
          <button
            type="button"
            className="pt-btn-text"
            onClick={() => addRulerFromMeasure()}
            disabled={!an}
            title="Aggiunge al righello la distanza minima tra A e B (resta sulla pagina)"
          >
            <Icon name="ruler" size={15} /> Righello tra A e B
          </button>
          <span className="pt-hint">
            Clic: sostituisce B · Shift+clic: sostituisce A{s.combo ? ' · trascina: righello libero' : ''}
          </span>
        </div>
      </div>
    </>
  );
}
