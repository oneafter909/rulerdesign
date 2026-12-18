import type { BoxModelData } from '../../content/box-model';
import type { Edges } from '../../shared/geometry';
import type { DisplayOptions } from '../../shared/types';
import { formatValue, unitLabel } from '../../shared/units';
import { CopyValue } from '../components/controls';

function Side({ pos, v, opts, withUnit }: { pos: 't' | 'r' | 'b' | 'l'; v: number; opts: DisplayOptions; withUnit: boolean }) {
  const text = formatValue(v, opts);
  return (
    <span className={`bm-side ${pos}`}>
      <CopyValue text={text} unit={unitLabel(opts.unit)} withUnit={withUnit}>
        {text}
      </CopyValue>
    </span>
  );
}

function Layer({
  cls,
  title,
  edges,
  opts,
  withUnit,
  children,
}: {
  cls: string;
  title: string;
  edges: Edges;
  opts: DisplayOptions;
  withUnit: boolean;
  children: React.ReactNode;
}) {
  return (
    <div className={`bm-layer ${cls}`}>
      <span className="bm-title">{title}</span>
      <Side pos="t" v={edges.top} opts={opts} withUnit={withUnit} />
      <Side pos="l" v={edges.left} opts={opts} withUnit={withUnit} />
      <div className="bm-inner">{children}</div>
      <Side pos="r" v={edges.right} opts={opts} withUnit={withUnit} />
      <Side pos="b" v={edges.bottom} opts={opts} withUnit={withUnit} />
    </div>
  );
}

/** Diagramma margin › border › padding › content con i valori letti da getComputedStyle. */
export function BoxModelDiagram({ bm, opts, withUnit }: { bm: BoxModelData; opts: DisplayOptions; withUnit: boolean }) {
  const c = bm.contentBox;
  return (
    <div className="bm" role="group" aria-label="Box model">
      <Layer cls="margin" title="margin" edges={bm.effectiveMargin} opts={opts} withUnit={withUnit}>
        <Layer cls="border" title="border" edges={bm.border} opts={opts} withUnit={withUnit}>
          <Layer cls="padding" title="padding" edges={bm.padding} opts={opts} withUnit={withUnit}>
            <div className="bm-content">
              {formatValue(c.width, opts)} × {formatValue(c.height, opts)}
            </div>
          </Layer>
        </Layer>
      </Layer>
    </div>
  );
}
