/**
 * Script di background MV3. Unico compito: al clic sull'icona (o sulla voce del menu contestuale) inietta il content
 * script nella scheda corrente (permessi `activeTab` + `scripting`; `contextMenus` solo per la voce di menu).
 * Nessuna rete, nessuna telemetria, nessun dato salvato qui.
 */
import brand from '../brand.json';
import { START_KEY } from '../shared/constants';

const BADGE_RESET_MS = 4000;
const MENU_ID = 'rulerdesign-inspect';

async function showUnsupported(tabId: number): Promise<void> {
  await chrome.action.setBadgeBackgroundColor({ tabId, color: '#ff5d73' });
  await chrome.action.setBadgeText({ tabId, text: '!' });
  await chrome.action.setTitle({
    tabId,
    title:
      `${brand.name} non può attivarsi su questa pagina (pagine interne del browser, store delle estensioni, viewer PDF e altri contesti protetti non sono scriptabili).`,
  });
  setTimeout(() => {
    void chrome.action.setBadgeText({ tabId, text: '' }).catch(() => undefined);
    void chrome.action.setTitle({ tabId, title: chrome.runtime.getManifest().action!.default_title! }).catch(() => undefined);
  }, BADGE_RESET_MS);
}

chrome.action.onClicked.addListener(async (tab) => {
  const tabId = tab.id;
  if (tabId === undefined) return;
  try {
    await chrome.scripting.executeScript({ target: { tabId }, files: ['content.js'] });
  } catch {
    await showUnsupported(tabId).catch(() => undefined);
  }
});

/* Voce «Ispeziona con RulerDesign» nel menu contestuale della pagina. */
chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.removeAll(() => {
    chrome.contextMenus.create({ id: MENU_ID, title: brand.menuTitle, contexts: ['all'] });
  });
});

chrome.contextMenus.onClicked.addListener(async (info, tab) => {
  const tabId = tab?.id;
  if (info.menuItemId !== MENU_ID || tabId === undefined) return;
  try {
    // il click sul menu concede `activeTab`: segnalo al content script di aprirsi in Inspect
    await chrome.scripting.executeScript({
      target: { tabId },
      func: (key: string) => {
        (globalThis as unknown as Record<string, unknown>)[key] = true;
      },
      args: [START_KEY],
    });
    await chrome.scripting.executeScript({ target: { tabId }, files: ['content.js'] });
  } catch {
    await showUnsupported(tabId).catch(() => undefined);
  }
});
