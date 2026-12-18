import { useLayoutEffect, useRef, type ReactNode } from 'react';
import { placeBox, type LabelAnchor } from '../../shared/geometry';
import { viewportSize } from '../../content/dom-utils';

export type Tone = 'cyan' | 'violet' | 'lime' | 'orange' | 'coral' | 'dark';

interface LabelProps {
  x: number;
  y: number;
  anchor?: LabelAnchor;
  tone?: Tone;
  children: ReactNode;
  /** Rende la label cliccabile (es. il pulsante di rimozione di una misura). */
  interactive?: boolean;
  /** Se true la label resta sempre visibile (clamp ai bordi); altrimenti si nasconde quando il punto di ancoraggio esce dalla viewport. */
  clamp?: boolean;
  className?: string;
}

/**
 * Pillola di testo sulla pagina. Viene misurata dopo il render e riposizionata
 * in modo che resti sempre dentro la viewport.
 */
export function Label({ x, y, anchor = 'center', tone = 'dark', children, interactive, clamp, className }: LabelProps) {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const { w, h } = viewportSize();
    const p = placeBox(anchor, x, y, el.offsetWidth, el.offsetHeight, w, h);
    el.style.transform = `translate(${Math.round(p.x)}px, ${Math.round(p.y)}px)`;
    const outside = x < -24 || y < -24 || x > w + 24 || y > h + 24;
    el.style.visibility = outside && !clamp ? 'hidden' : 'visible';
  });
  return (
    <div
      ref={ref}
      className={`pt-label tone-${tone}${interactive ? ' is-interactive' : ''}${className ? ` ${className}` : ''}`}
    >
      {children}
    </div>
  );
}
