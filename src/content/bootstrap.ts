/**
 * Entry point del content script. Viene iniettato dal background (chrome.scripting.executeScript)
 * a ogni clic sull'icona: la prima volta crea l'app, le volte successive la apre/chiude.
 */
import { GLOBAL_KEY, START_KEY } from '../shared/constants';
import { createAppController, type AppController } from './app-controller';

const scope = globalThis as unknown as Record<string, unknown>;
const start = scope[START_KEY] === true;
delete scope[START_KEY];
const existing = scope[GLOBAL_KEY] as AppController | undefined;

if (start) {
  // avvio dal menu «Ispeziona con …»: apre (o mantiene aperta) la toolbar in Inspect, senza mai chiuderla
  const controller = existing ?? createAppController();
  scope[GLOBAL_KEY] = controller;
  void controller.startInspect();
} else if (existing) {
  existing.toggle();
} else {
  const controller = createAppController();
  scope[GLOBAL_KEY] = controller;
  void controller.open();
}
