import type { ReactNode } from 'react';

/** Ogni livello dell'overlay produce nodi SVG (linee, rettangoli) e nodi HTML (label, pulsanti). */
export interface Layer {
  svg?: ReactNode;
  html?: ReactNode;
}
