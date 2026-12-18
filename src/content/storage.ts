/** Preferenze locali (chrome.storage.local). Nessun dato della pagina viene salvato. */
import { DEFAULT_SETTINGS, DEFAULT_TOOLBAR, STORAGE_KEY } from '../shared/constants';
import type { PersistedData } from '../shared/types';

function hasStorage(): boolean {
  try {
    return typeof chrome !== 'undefined' && !!chrome.runtime?.id && !!chrome.storage?.local;
  } catch {
    return false;
  }
}

export async function loadPersisted(): Promise<PersistedData> {
  const fallback: PersistedData = { settings: { ...DEFAULT_SETTINGS }, toolbar: { ...DEFAULT_TOOLBAR } };
  if (!hasStorage()) return fallback;
  try {
    const res = await chrome.storage.local.get(STORAGE_KEY);
    const raw = res[STORAGE_KEY] as Partial<PersistedData> | undefined;
    if (!raw) return fallback;
    return {
      settings: { ...DEFAULT_SETTINGS, ...(raw.settings ?? {}) },
      toolbar: { ...DEFAULT_TOOLBAR, ...(raw.toolbar ?? {}) },
    };
  } catch {
    return fallback;
  }
}

let timer: ReturnType<typeof setTimeout> | undefined;
let pending: PersistedData | null = null;

async function flush(): Promise<void> {
  if (!pending || !hasStorage()) return;
  const data = pending;
  pending = null;
  try {
    await chrome.storage.local.set({ [STORAGE_KEY]: data });
  } catch {
    /* contesto dell'estensione invalidato (es. estensione ricaricata): ignoro */
  }
}

/** Salvataggio con debounce, per non scrivere a ogni pixel di trascinamento. */
export function savePersisted(data: PersistedData): void {
  pending = data;
  if (timer) clearTimeout(timer);
  timer = setTimeout(() => void flush(), 250);
}

export function flushPersisted(): void {
  if (timer) clearTimeout(timer);
  void flush();
}
