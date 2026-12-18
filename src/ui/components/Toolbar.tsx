import { useLayoutEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import {
  closeTool,
  copyCurrent,
  setMode,
  togglePanel,
  toggleBoxModel,
  toggleGuides,
  updateToolbar,
} from '../../content/actions';
import { getStatus, isRulerActive } from '../../content/derived';
import { viewportSize } from '../../content/dom-utils';
import type { AppState } from '../../content/store';
import { PRODUCT_NAME } from '../../shared/constants';
import type { Mode } from '../../shared/types';
import { DetailsPanel } from '../panels/DetailsPanel';
import { GuidesPanel } from '../panels/GuidesPanel';
import { MeasurePanel } from '../panels/MeasurePanel';
import { RulerPanel } from '../panels/RulerPanel';
import { SettingsPanel } from '../panels/SettingsPanel';
import { Brand } from './Brand';
import { Icon, type IconName } from './Icon';

interface BtnProps {
  icon: IconName;
  label: string;
  shortcut?: string;
  active?: boolean;
  pressed?: boolean;
  disabled?: boolean;
  onClick: () => void;
}

function Btn({ icon, label, shortcut, active, pressed, disabled, onClick }: BtnProps) {
  const tip = shortcut ? `${label} · ${shortcut}` : label;
  return (
    <button
      type="button"
      className={`pt-btn${active ? ' is-active' : ''}`}
      aria-label={shortcut ? `${label} (${shortcut})` : label}
      aria-pressed={pressed}
      data-tip={tip}
      disabled={disabled}
      onClick={onClick}
    >
      <Icon name={icon} size={19} />
    </button>
  );
}

const MODE_ICON: Record<Exclude<Mode, 'idle'>, IconName> = { inspect: 'inspect', measure: 'measure', ruler: 'ruler' };
const MODE_NAME: Record<Exclude<Mode, 'idle'>, string> = { inspect: 'Inspect', measure: 'Measure', ruler: 'Ruler' };

export function Toolbar({ s }: { s: AppState }) {
  const rootRef = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  const drag = useRef<{ dx: number; dy: number } | null>(null);
  const min = s.toolbar.minimized;

  useLayoutEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    const measure = () => setSize({ w: el.offsetWidth, h: el.offsetHeight });
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const { w: vw, h: vh } = viewportSize();
  const x = Math.min(Math.max(s.toolbar.x, 8), Math.max(8, vw - size.w - 8));
  const y = Math.min(Math.max(s.toolbar.y, 8), Math.max(8, vh - Math.min(size.h, 56) - 8));
  const below = y + size.h / 2 < vh / 2;
  const alignRight = x + 360 > vw - 8 && x + size.w / 2 > vw / 2;
  const panelMax = Math.max(180, below ? vh - (y + size.h) - 20 : y - 20);

  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    if ((e.target as HTMLElement).closest('button, input, label, a, .pt-panel')) return;
    const el = rootRef.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    drag.current = { dx: e.clientX - r.left, dy: e.clientY - r.top };
    el.setPointerCapture(e.pointerId);
    e.preventDefault();
  };
  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (!drag.current) return;
    updateToolbar({ x: e.clientX - drag.current.dx, y: e.clientY - drag.current.dy });
  };
  const onPointerUp = (e: PointerEvent<HTMLDivElement>) => {
    if (!drag.current) return;
    drag.current = null;
    rootRef.current?.releasePointerCapture(e.pointerId);
    updateToolbar({ x, y });
  };

  // Navigazione da tastiera nella toolbar: frecce sinistra/destra tra i pulsanti.
  const onBarKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    const buttons = Array.from(e.currentTarget.querySelectorAll<HTMLButtonElement>('button:not(:disabled)'));
    const i = buttons.indexOf(document.activeElement as HTMLButtonElement) >= 0
      ? buttons.indexOf(document.activeElement as HTMLButtonElement)
      : buttons.findIndex((b) => b === (e.target as HTMLElement));
    if (i < 0) return;
    const next = buttons[(i + (e.key === 'ArrowRight' ? 1 : -1) + buttons.length) % buttons.length];
    next?.focus();
    e.preventDefault();
  };

  const status = getStatus(s);
  const activeMode = s.mode !== 'idle' ? s.mode : null;

  let panel: React.ReactNode = null;
  switch (s.panel) {
    case 'details':
      panel = <DetailsPanel s={s} />;
      break;
    case 'measure':
      panel = <MeasurePanel s={s} />;
      break;
    case 'ruler':
      panel = <RulerPanel s={s} />;
      break;
    case 'guides':
      panel = <GuidesPanel s={s} />;
      break;
    case 'settings':
      panel = <SettingsPanel s={s} />;
      break;
  }

  return (
    <div
      ref={rootRef}
      className={`pt-toolbar${min ? ' is-min' : ''}`}
      style={{ left: x, top: y }}
      data-v={below ? 'below' : 'above'}
      data-h={alignRight ? 'right' : 'left'}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
    >
      <div className="pt-bar" role="toolbar" aria-label={PRODUCT_NAME} onKeyDown={onBarKeyDown}>
        <span className="pt-grip" title="Trascina per spostare la toolbar" aria-hidden="true">
          <Icon name="grip" size={16} />
        </span>
        {min ? (
          <>
            <button type="button" className="pt-btn pt-brand-btn" aria-label={`Espandi ${PRODUCT_NAME}`} data-tip="Espandi" onClick={() => updateToolbar({ minimized: false })}>
              <Brand size={22} />
            </button>
            {activeMode && (
              <span className="pt-mode-chip" aria-live="polite">
                <Icon name={MODE_ICON[activeMode]} size={14} /> {MODE_NAME[activeMode]}
                {s.combo && ' + Ruler'}
              </span>
            )}
            <Btn icon="close" label="Chiudi" onClick={closeTool} />
          </>
        ) : (
          <>
            <span className="pt-logo" aria-hidden="true">
              <Brand size={22} />
            </span>
            <div className="pt-group" role="group" aria-label="Strumenti">
              <Btn icon="inspect" label="Inspect" shortcut="I" active={s.mode === 'inspect'} pressed={s.mode === 'inspect'} onClick={() => setMode('inspect')} />
              <Btn icon="measure" label="Measure" shortcut="M" active={s.mode === 'measure'} pressed={s.mode === 'measure'} onClick={() => setMode('measure')} />
              <Btn icon="ruler" label={s.mode === 'measure' ? 'Ruler (combinabile con Measure)' : 'Ruler'} shortcut="R" active={isRulerActive(s)} pressed={isRulerActive(s)} onClick={() => setMode('ruler')} />
            </div>
            <span className="pt-sep" aria-hidden="true" />
            <div className="pt-group" role="group" aria-label="Viste">
              <Btn icon="box" label="Box model" shortcut="B" active={s.boxModel} pressed={s.boxModel} onClick={toggleBoxModel} />
              <Btn icon="grid" label="Griglia e guide" shortcut="G" active={s.guidesOn} pressed={s.guidesOn} onClick={toggleGuides} />
            </div>
            <span className="pt-sep" aria-hidden="true" />
            <div className="pt-group" role="group" aria-label="Azioni">
              <Btn icon="copy" label="Copia misura" shortcut="C" onClick={() => void copyCurrent()} />
              <Btn icon="settings" label="Impostazioni" active={s.panel === 'settings'} pressed={s.panel === 'settings'} onClick={() => togglePanel('settings')} />
            </div>
            <span className="pt-sep" aria-hidden="true" />
            <div className="pt-group" role="group" aria-label="Finestra">
              <Btn icon="minimize" label="Minimizza" onClick={() => updateToolbar({ minimized: true })} />
              <Btn icon="close" label="Chiudi" onClick={closeTool} />
            </div>
          </>
        )}
      </div>

      {!min && (
        <div className="pt-status" data-tone={status.tone} role="status" aria-live="polite">
          <span className={`pt-dot${activeMode ? ` on m-${s.combo ? 'combo' : activeMode}` : ''}`} aria-hidden="true" />
          <span className="pt-status-text">{status.text}</span>
          {activeMode && <kbd>Esc</kbd>}
        </div>
      )}

      {!min && panel && (
        <section className="pt-panel" data-v={below ? 'below' : 'above'} data-h={alignRight ? 'right' : 'left'} style={{ maxHeight: panelMax }} aria-label="Pannello">
          {panel}
        </section>
      )}
    </div>
  );
}
