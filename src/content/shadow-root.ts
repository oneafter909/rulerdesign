/**
 * Host dell'estensione nella pagina: un custom element con Shadow DOM che isola completamente
 * toolbar, pannelli e overlay dai CSS del sito.
 *
 * - Gli stili sono applicati con un CSSStyleSheet "adopted": non sono soggetti alla CSP della pagina.
 * - Dove disponibile, l'host usa l'API Popover (top layer) per restare sopra il contenuto della pagina.
 *   Non è una garanzia assoluta: un <dialog> modale o un elemento fullscreen aperti DOPO possono comunque coprirlo.
 */
import { HOST_TAG } from '../shared/constants';

export interface HostHandle {
  host: HTMLElement;
  shadow: ShadowRoot;
  container: HTMLElement;
  /** Riporta l'host in cima al top layer (dopo un dialog modale o un fullscreen). */
  raise(): void;
  destroy(): void;
}

const BUBBLE_BLOCK = [
  'click', 'dblclick', 'mousedown', 'mouseup', 'mousemove', 'pointerdown', 'pointerup', 'pointermove',
  'contextmenu', 'touchstart', 'touchend', 'keyup', 'keypress',
] as const;

export function createHost(css: string): HostHandle {
  const host = document.createElement(HOST_TAG);
  const set = (k: string, v: string) => host.style.setProperty(k, v, 'important');
  set('all', 'initial');
  set('display', 'block');
  set('position', 'fixed');
  set('inset', '0');
  set('width', '100%');
  set('height', '100%');
  set('margin', '0');
  set('padding', '0');
  set('border', '0');
  set('background', 'transparent');
  set('overflow', 'visible');
  set('pointer-events', 'none');
  set('z-index', '2147483647');
  set('contain', 'none');

  const shadow = host.attachShadow({ mode: 'open' });
  try {
    const sheet = new CSSStyleSheet();
    sheet.replaceSync(css);
    shadow.adoptedStyleSheets = [sheet];
  } catch {
    const style = document.createElement('style');
    style.textContent = css;
    shadow.appendChild(style);
  }

  const container = document.createElement('div');
  container.className = 'pt-mount';
  shadow.appendChild(container);

  // Gli eventi generati dentro l'estensione non devono raggiungere i listener (in bolla) del sito.
  const stop = (e: Event) => e.stopPropagation();
  for (const type of BUBBLE_BLOCK) host.addEventListener(type, stop);

  const popoverCapable = 'showPopover' in HTMLElement.prototype;
  if (popoverCapable) host.setAttribute('popover', 'manual');
  document.documentElement.appendChild(host);

  const show = () => {
    if (!popoverCapable) return;
    try {
      if (host.matches(':popover-open')) host.hidePopover();
      host.showPopover();
    } catch {
      /* top layer non disponibile: resta lo z-index massimo */
    }
  };
  show();

  return {
    host,
    shadow,
    container,
    raise: show,
    destroy() {
      for (const type of BUBBLE_BLOCK) host.removeEventListener(type, stop);
      try {
        if (popoverCapable && host.matches(':popover-open')) host.hidePopover();
      } catch {
        /* ignoro */
      }
      host.remove();
    },
  };
}
