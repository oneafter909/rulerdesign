/** Proprietà di design effettive lette da getComputedStyle (sola lettura). */
import { getViewportRect } from './dom-utils';

export interface DesignProp {
  label: string;
  value: string;
  /** Valore da copiare, se diverso da quello mostrato. */
  copy?: string;
  /** Colore CSS da mostrare come campione. */
  swatch?: string;
  /** Spiegazione aggiuntiva mostrata come tooltip. */
  hint?: string;
}

export interface DesignGroup {
  title: string;
  props: DesignProp[];
}

const hex2 = (n: number): string => Math.round(Math.min(255, Math.max(0, n))).toString(16).padStart(2, '0');

/** `rgb()/rgba()` → `#rrggbb` o `#rrggbbaa`; altri formati restano invariati. */
export function colorToHex(value: string): string {
  const v = value.trim();
  if (v === 'transparent') return 'transparent';
  const m = v.match(/^rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)(?:\s*[,/]\s*([\d.]+%?))?\s*\)$/i);
  if (!m) return v;
  const [r, g, b] = [Number(m[1]), Number(m[2]), Number(m[3])];
  let alpha = 1;
  if (m[4] !== undefined) alpha = m[4].endsWith('%') ? parseFloat(m[4]) / 100 : parseFloat(m[4]);
  if (alpha === 0) return 'transparent';
  const base = `#${hex2(r)}${hex2(g)}${hex2(b)}`;
  return alpha < 1 ? `${base}${hex2(alpha * 255)}` : base;
}

function box4(top: string, right: string, bottom: string, left: string): string {
  if (top === right && right === bottom && bottom === left) return top;
  if (top === bottom && right === left) return `${top} ${right}`;
  return `${top} ${right} ${bottom} ${left}`;
}

function firstFamily(value: string): string {
  const first = value.split(',')[0]?.trim() ?? value;
  return first.replace(/^["']|["']$/g, '');
}

export function readDesignProps(el: Element): DesignGroup[] {
  const view = el.ownerDocument.defaultView ?? window;
  const cs = view.getComputedStyle(el);
  const rect = getViewportRect(el);

  const fontFamily = cs.fontFamily;
  const color = cs.color;
  const bg = cs.backgroundColor;
  const isFlexOrGrid = /flex|grid/.test(cs.display);

  const typography: DesignProp[] = [
    { label: 'Font family', value: firstFamily(fontFamily), copy: fontFamily, hint: fontFamily },
    { label: 'Font size', value: cs.fontSize },
    { label: 'Font weight', value: cs.fontWeight },
    { label: 'Line height', value: cs.lineHeight },
    { label: 'Letter spacing', value: cs.letterSpacing },
  ];

  const colors: DesignProp[] = [
    { label: 'Color', value: colorToHex(color), copy: colorToHex(color), swatch: color, hint: color },
    {
      label: 'Background',
      value: colorToHex(bg),
      copy: colorToHex(bg),
      swatch: colorToHex(bg) === 'transparent' ? undefined : bg,
      hint: bg,
    },
  ];

  const layout: DesignProp[] = [
    { label: 'Display', value: cs.display },
    { label: 'Position', value: cs.position },
    {
      label: 'Width',
      value: cs.width === 'auto' ? `auto (${trim(rect.width)}px)` : cs.width,
      copy: cs.width === 'auto' ? `${trim(rect.width)}px` : cs.width,
      hint: 'Valore calcolato dal browser; con box-sizing diverso da content-box può differire dal bounding box.',
    },
    {
      label: 'Height',
      value: cs.height === 'auto' ? `auto (${trim(rect.height)}px)` : cs.height,
      copy: cs.height === 'auto' ? `${trim(rect.height)}px` : cs.height,
    },
  ];
  if (isFlexOrGrid || cs.gap !== 'normal') {
    layout.push(
      { label: 'Gap', value: cs.gap },
      { label: 'Row gap', value: cs.rowGap },
      { label: 'Column gap', value: cs.columnGap },
    );
  }

  const spacing: DesignProp[] = [
    {
      label: 'Padding',
      value: box4(cs.paddingTop, cs.paddingRight, cs.paddingBottom, cs.paddingLeft),
      hint: 'Ordine: top right bottom left',
    },
    {
      label: 'Margin',
      value: box4(cs.marginTop, cs.marginRight, cs.marginBottom, cs.marginLeft),
      hint: 'Valore calcolato: i margin verticali possono collassare nel layout reale.',
    },
  ];

  const radius = cs.borderRadius || box4(cs.borderTopLeftRadius, cs.borderTopRightRadius, cs.borderBottomRightRadius, cs.borderBottomLeftRadius);
  const border: DesignProp[] = [{ label: 'Border radius', value: radius }];

  return [
    { title: 'Tipografia', props: typography },
    { title: 'Colore', props: colors },
    { title: 'Layout', props: layout },
    { title: 'Spaziatura', props: spacing },
    { title: 'Bordo', props: border },
  ];
}

function trim(n: number): string {
  return String(Math.round(n * 100) / 100);
}
