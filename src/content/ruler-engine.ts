/** Ruler: snap ai bordi e ai centri degli elementi vicini al puntatore. Coordinate documento. */
import { snapToRects, type SnapResult } from '../shared/geometry';
import { SNAP_THRESHOLD } from '../shared/constants';
import type { Point, Rect } from '../shared/types';
import { getViewportRect, scrollOffset } from './dom-utils';

const MAX_CANDIDATES = 80;

/** Elemento sotto il puntatore, i suoi antenati (max 4), i suoi figli e i suoi fratelli. */
export function collectSnapElements(hit: Element | null): Element[] {
  if (!hit) return [];
  const out: Element[] = [hit];
  let p = hit.parentElement;
  for (let i = 0; i < 4 && p; i++) {
    out.push(p);
    p = p.parentElement;
  }
  for (const c of Array.from(hit.children)) {
    if (out.length >= MAX_CANDIDATES) break;
    out.push(c);
  }
  if (hit.parentElement) {
    for (const c of Array.from(hit.parentElement.children)) {
      if (out.length >= MAX_CANDIDATES) break;
      if (c !== hit) out.push(c);
    }
  }
  return out;
}

/** Aggancia un punto in coordinate documento ai bordi/centri degli elementi attorno a `hit`. */
export function snapDocPoint(point: Point, hit: Element | null, enabled: boolean): SnapResult {
  if (!enabled || !hit) return { point, snapX: null, snapY: null };
  const s = scrollOffset();
  const rects: Rect[] = [];
  for (const el of collectSnapElements(hit)) {
    const r = getViewportRect(el);
    if (r.width === 0 && r.height === 0) continue;
    rects.push({ x: r.x + s.x, y: r.y + s.y, width: r.width, height: r.height });
  }
  return snapToRects(point, rects, SNAP_THRESHOLD);
}
