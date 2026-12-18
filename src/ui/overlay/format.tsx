import type { DisplayOptions } from '../../shared/types';
import { formatValue, unitLabel } from '../../shared/units';

/** Numero + unità esplicita (CSS px / device px) per le label sulla pagina. */
export function Num({ v, opts }: { v: number; opts: DisplayOptions }) {
  return (
    <>
      {formatValue(v, opts)}
      <span className="u">{unitLabel(opts.unit)}</span>
    </>
  );
}
