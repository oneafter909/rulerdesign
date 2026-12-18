import { useEffect, useRef, useState, type ReactNode } from 'react';
import { copyValue, setPanel } from '../../content/actions';
import { Icon } from './Icon';

/** Valore numerico copiabile. Clic: copia secondo l'impostazione; Shift+clic: inverte "con unità". */
export function CopyValue({
  text,
  unit,
  withUnit,
  children,
  className,
  title,
}: {
  /** Testo base da copiare (es. "24"). */
  text: string;
  /** Unità da aggiungere quando si copia "con unità" (es. "CSS px"). */
  unit?: string;
  /** Impostazione corrente "copia con unità". */
  withUnit?: boolean;
  children: ReactNode;
  className?: string;
  title?: string;
}) {
  const [done, setDone] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  const onClick = async (e: React.MouseEvent) => {
    const include = unit ? (withUnit ?? false) !== e.shiftKey : false;
    const ok = await copyValue(include && unit ? `${text} ${unit}` : text);
    if (!ok) return;
    setDone(true);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setDone(false), 1100);
  };

  const hint = unit
    ? `Clic: copia ${withUnit ? `${text} ${unit}` : text} · Shift+clic: ${withUnit ? text : `${text} ${unit}`}`
    : `Clic: copia ${text}`;

  return (
    <button type="button" className={`pt-copyval${className ? ` ${className}` : ''}`} onClick={onClick} title={title ?? hint}>
      {children}
      {done && (
        <span className="pt-copied" role="status">
          <Icon name="check" size={11} /> Copied
        </span>
      )}
    </button>
  );
}

export function Segmented<T extends string | number>({
  value,
  options,
  onChange,
  label,
}: {
  value: T;
  options: ReadonlyArray<{ value: T; label: string }>;
  onChange: (v: T) => void;
  label: string;
}) {
  return (
    <div className="pt-seg" role="radiogroup" aria-label={label}>
      {options.map((o) => (
        <button
          key={String(o.value)}
          type="button"
          role="radio"
          aria-checked={o.value === value}
          className={o.value === value ? 'is-on' : ''}
          onClick={() => onChange(o.value)}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function Switch({
  checked,
  onChange,
  label,
  hint,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  label: string;
  hint?: string;
}) {
  return (
    <label className="pt-switch">
      <span className="pt-switch-text">
        <span>{label}</span>
        {hint && <small>{hint}</small>}
      </span>
      <input type="checkbox" role="switch" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span className="pt-switch-track" aria-hidden="true" />
    </label>
  );
}

export function PanelHeader({ title, onClose, children }: { title: string; onClose: () => void; children?: ReactNode }) {
  return (
    <div className="pt-panel-head">
      <h2>{title}</h2>
      <div className="pt-panel-head-actions">
        {children}
        <button type="button" className="pt-mini" onClick={onClose} aria-label="Chiudi pannello">
          <Icon name="close" size={14} />
        </button>
      </div>
    </div>
  );
}

export function Notice({ tone = 'info', children }: { tone?: 'info' | 'warn'; children: ReactNode }) {
  return (
    <p className={`pt-notice tone-${tone}`}>
      <Icon name={tone === 'warn' ? 'warn' : 'info'} size={14} />
      <span>{children}</span>
    </p>
  );
}

/** Tab «A↔B / Righello» mostrate nei pannelli quando Measure e Ruler sono attivi insieme. */
export function ComboTabs({ active, rulers }: { active: 'measure' | 'ruler'; rulers: number }) {
  return (
    <div className="pt-tabs" role="tablist" aria-label="Pannello">
      <button type="button" role="tab" aria-selected={active === 'measure'} onClick={() => setPanel('measure')}>
        A ↔ B
      </button>
      <button type="button" role="tab" aria-selected={active === 'ruler'} onClick={() => setPanel('ruler')}>
        Righello{rulers > 0 ? ` (${rulers})` : ''}
      </button>
    </div>
  );
}
