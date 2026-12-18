/** Ciclo di vita dell'app nella pagina: apertura, chiusura e pulizia completa di listener, observer e nodi. */
import { createRoot, type Root } from 'react-dom/client';
import { createElement } from 'react';
import { App } from '../ui/App';
import cssText from '../ui/styles/theme.css?inline';
import { registerClipboardRoot, registerCloseHandler, setMode } from './actions';
import { boxModelTarget, isValid } from './derived';
import { attachKeyboard } from './keyboard';
import { LayoutWatcher } from './observers';
import { createHost, type HostHandle } from './shadow-root';
import { getState, resetState, setState, subscribe } from './store';
import { flushPersisted, loadPersisted, savePersisted } from './storage';

export interface AppController {
  toggle(): void;
  open(): Promise<void>;
  /** Apre la toolbar (se chiusa) e passa a Inspect. Non chiude mai. */
  startInspect(): Promise<void>;
  close(): void;
  isOpen(): boolean;
}

export function createAppController(): AppController {
  let handle: HostHandle | null = null;
  let root: Root | null = null;
  let watcher: LayoutWatcher | null = null;
  let detachKeyboard: (() => void) | null = null;
  let unsubscribe: (() => void) | null = null;
  let opening = false;
  let onFullscreen: (() => void) | null = null;

  async function open(): Promise<void> {
    if (handle || opening) return;
    opening = true;
    const persisted = await loadPersisted();
    resetState({ settings: persisted.settings, toolbar: persisted.toolbar });

    handle = createHost(cssText);
    registerClipboardRoot(handle.shadow);
    registerCloseHandler(close);

    root = createRoot(handle.container);
    root.render(createElement(App, { host: handle.host }));

    watcher = new LayoutWatcher(() => setState((s) => ({ layoutTick: s.layoutTick + 1 })), handle.host);
    watcher.start();
    detachKeyboard = attachKeyboard();

    let lastSaved = '';
    unsubscribe = subscribe(() => {
      const s = getState();
      watcher?.track([s.selected, s.measureA, s.measureB, boxModelTarget(s)].filter(isValid));
      const key = JSON.stringify([s.settings, s.toolbar]);
      if (key !== lastSaved) {
        lastSaved = key;
        savePersisted({ settings: s.settings, toolbar: s.toolbar });
      }
    });

    // Un elemento fullscreen o un dialog modale aperto dopo di noi può coprire l'host: lo riporto in cima.
    onFullscreen = () => handle?.raise();
    document.addEventListener('fullscreenchange', onFullscreen);
    opening = false;
  }

  function close(): void {
    if (!handle) return;
    flushPersisted();
    unsubscribe?.();
    unsubscribe = null;
    detachKeyboard?.();
    detachKeyboard = null;
    watcher?.stop();
    watcher = null;
    if (onFullscreen) document.removeEventListener('fullscreenchange', onFullscreen);
    onFullscreen = null;
    root?.unmount();
    root = null;
    handle.destroy();
    handle = null;
    resetState();
  }

  async function startInspect(): Promise<void> {
    await open();
    if (!handle) return;
    if (getState().mode !== 'inspect') setMode('inspect');
  }

  return {
    isOpen: () => handle !== null,
    open,
    startInspect,
    close,
    toggle() {
      if (handle) close();
      else void open();
    },
  };
}
