/**
 * Scorciatoie da tastiera: attive solo mentre la toolbar è aperta e mai dentro campi editabili.
 * Le combinazioni con Ctrl/Cmd/Alt non vengono toccate.
 */
import {
  copyCurrent,
  handleEscape,
  hoverChild,
  hoverParent,
  setMode,
  toggleBoxModel,
  toggleGuides,
} from './actions';
import { isEditableTarget } from './dom-utils';
import { getState } from './store';

export function attachKeyboard(): () => void {
  const consumed = new Set<string>();

  const onKeyDown = (e: KeyboardEvent): void => {
    if (e.ctrlKey || e.metaKey || e.altKey || e.isComposing) return;
    if (isEditableTarget(e)) return;
    const s = getState();
    const picking = s.mode === 'inspect' || s.mode === 'measure';
    let handled = true;
    switch (e.key) {
      case 'Escape':
        handled = handleEscape();
        break;
      case 'i':
      case 'I':
        if (!e.repeat) setMode('inspect');
        break;
      case 'm':
      case 'M':
        if (!e.repeat) setMode('measure');
        break;
      case 'r':
      case 'R':
        if (!e.repeat) setMode('ruler');
        break;
      case 'b':
      case 'B':
        if (!e.repeat) toggleBoxModel();
        break;
      case 'g':
      case 'G':
        if (!e.repeat) toggleGuides();
        break;
      case 'c':
      case 'C':
        if (!e.repeat) void copyCurrent();
        break;
      case 'ArrowUp':
        if (picking && s.hover) hoverParent();
        else handled = false;
        break;
      case 'ArrowDown':
        if (picking && s.hoverStack.length > 0) hoverChild();
        else handled = false;
        break;
      default:
        handled = false;
    }
    if (handled) {
      consumed.add(e.code);
      e.preventDefault();
      e.stopPropagation();
    }
  };

  // keyup / keypress dei tasti già consumati non devono raggiungere i listener del sito
  const swallow = (e: KeyboardEvent): void => {
    if (!consumed.has(e.code)) return;
    if (e.type === 'keyup') consumed.delete(e.code);
    e.stopPropagation();
  };

  window.addEventListener('keydown', onKeyDown, true);
  window.addEventListener('keyup', swallow, true);
  window.addEventListener('keypress', swallow, true);
  return () => {
    window.removeEventListener('keydown', onKeyDown, true);
    window.removeEventListener('keyup', swallow, true);
    window.removeEventListener('keypress', swallow, true);
  };
}
