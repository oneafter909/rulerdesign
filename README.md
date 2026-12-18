# PIXEL TOOLKIT

Estensione Chrome e Firefox (Manifest V3) per designer UI e frontend developer: righello digitale, inspector e misuratore di spaziature direttamente sopra qualsiasi pagina web, senza aprire le DevTools.

- **Inspect** – evidenzia e seleziona un elemento; dimensioni, posizione, box model e proprietà di design.
- **Measure** – seleziona A e B: gap orizzontale/verticale, distanza minima, sovrapposizione, differenza dei bordi, allineamenti.
- **Ruler** – righello libero: trascina tra due punti, anche su aree vuote, con snap opzionale a bordi e centri.
- **Box model** – margin, border, padding e content letti da `getComputedStyle()`.
- **Griglia e guide** – righelli ai bordi, guide trascinabili, griglia 4/8/10/12/16 CSS px. Solo overlay: il layout non cambia.
- **Copy** – riepilogo testuale della misura corrente o dei singoli valori.

Nessun backend, nessun account, nessuna telemetria, nessun codice remoto: le preferenze restano in `chrome.storage.local` e nulla del contenuto della pagina lascia il browser.

> Il nome del prodotto è provvisorio e si cambia in un solo punto: `src/brand.json`. Il build lo propaga al `manifest.json`.

---

## Prerequisiti

- Node.js ≥ 20.19 (richiesto da Vite 8) e npm
- Google Chrome ≥ 120 oppure Firefox ≥ 142. Per mostrare la toolbar nel *top layer* serve l'API Popover; senza, l'estensione funziona comunque con z-index massimo.

## Installazione e build

```bash
npm ci
npm run build              # typecheck e build per entrambi i browser
npm run build:chrome       # solo Chrome → dist/chrome/
npm run build:firefox      # solo Firefox → dist/firefox/
```

La build compila gli script, genera il manifest specifico e verifica i file necessari. Le cartelle `dist/` sono generate e non fanno parte del repository.

| Comando | Cosa fa |
|---|---|
| `npm test` | Esegue i test unitari |
| `npm run typecheck` | Controlla i tipi TypeScript |
| `npm run dev` | Ricompila Chrome in watch |
| `npm run dev:firefox` | Ricompila Firefox in watch |
| `npm run icons` | Rigenera le icone PNG |
| `npm run demo` | Serve la pagina di prova su `http://localhost:5174/` |

## Caricare l'estensione

**Chrome**: apri `chrome://extensions`, attiva la modalità sviluppatore e scegli **Carica estensione non pacchettizzata**, indicando `dist/chrome/`.

**Firefox**: apri `about:debugging#/runtime/this-firefox`, scegli **Carica componente aggiuntivo temporaneo** e seleziona `dist/firefox/manifest.json`. L'installazione temporanea termina alla chiusura del browser. Per una distribuzione permanente occorre firmare il pacchetto tramite Mozilla Add-ons.

Apri una pagina web (per esempio la demo avviata con `npm run demo`) e clicca l'icona per aprire o chiudere la toolbar. La scorciatoia predefinita è **Alt+Shift+P**, configurabile nelle impostazioni delle estensioni del browser.

## Uso

La toolbar è flottante e trascinabile (afferra la zona vuota o la griglia a sinistra); ricorda posizione e preferenze. Si può minimizzare o chiudere. Per default si apre in alto a destra.

| Tasto | Azione |
|---|---|
| `I` | Inspect |
| `M` | Measure |
| `R` | Ruler |
| `B` | Box model on/off |
| `G` | Griglia e guide on/off |
| `C` | Copia la misura corrente |
| `Esc` | Annulla / esci (a cascata: bozza righello → selezione → modalità → pannello) |
| `↑` / `↓` | Durante Inspect/Measure: elemento padre / figlio di quello evidenziato |
| `Shift` + clic | Measure: sostituisce A invece di B |
| `Shift` + trascina | Ruler: vincola a 0°, 45° o 90° |

Le scorciatoie sono attive **solo con la toolbar aperta** e **non scattano mentre scrivi** in `input` di testo, `textarea`, `select` o `contenteditable`. Le combinazioni con Ctrl/Cmd/Alt non vengono toccate.

Mentre una modalità è attiva, i clic vengono usati per scegliere un elemento e **non arrivano alla pagina**: niente navigazioni o invii di form accidentali. Da inattivo (nessuna modalità) la pagina non viene intercettata in alcun modo.

### Measure

Clic su A, poi su B. Dopo la seconda selezione compaiono sulla pagina: linee di misura con estremità, estensioni tratteggiate fino ai bordi misurati, i bordi evidenziati e le label (cyan = orizzontale, violetto = verticale, lime = distanza minima/sovrapposizione). Il pannello permette di sostituire A o B, invertirli, cancellare, **bloccare** (congela valori e posizione durante lo scroll) e copiare il riepilogo. Le label che uscirebbero dalla viewport vengono riposizionate.

Formato copiato:

```
Elemento A: div.card
Elemento B: h2.title
Gap orizzontale: 0 CSS px (sovrapposti per 280 CSS px)
Gap verticale: 24 CSS px
Dimensione A: 320 × 180 CSS px
Dimensione B: 280 × 36 CSS px
…posizioni, distanza minima, sovrapposizione, delta bordi
```

### Cosa significano le distanze

Sono **distanze geometriche tra bounding box** (`getBoundingClientRect()`), non `margin` né `padding` CSS. Le definizioni sono in `src/shared/geometry.ts`:

- **Gap orizzontale/verticale**: distanza tra il bordo del primo rettangolo e il bordo affacciato dell'altro. Se le proiezioni su un asse si sovrappongono, il gap su quell'asse è `0` e viene mostrata la **sovrapposizione**; se si toccano, il gap è `0` e “si toccano”.
- **Distanza minima**: `√(gapX² + gapY²)`, mostrata in diagonale.
- **Delta bordi**: `B − A` con segno per left, right, top, bottom e centri.
- I calcoli non dipendono dall'ordine A/B e arrotondano solo in visualizzazione.

### Unità

- **CSS px** (default): l'unità di layout del browser. Tutte le misure principali la riportano esplicitamente.
- **Device px**: valore *derivato* `CSS px × window.devicePixelRatio`. Include lo zoom del browser e **non è una verifica dei pixel fisici dello schermo**.
- Interi per default, opzione per un decimale. Clic su un valore: copia il numero (o numero + unità, da impostazioni; Shift+clic inverte), con feedback “Copied”.

### Box model

Margin, border e padding arrivano da `getComputedStyle()`; il content box è derivato (border box − border − padding). Il pannello segnala ciò che non è determinabile con precisione: margin verticali che possono **collassare**, elementi **inline** (margin verticali non applicati), `display: contents`, `box-sizing`, elementi con **transform**.

## Limitazioni note

- **Pagine non scriptabili**: I browser non permettono di iniettare script nelle pagine interne, nei rispettivi store, nelle pagine delle estensioni, viewer PDF integrato, pagine di errore e `view-source:`. Sull'icona compare un badge “!” con la spiegazione.
- **`file://`**: serve attivare “Consenti l'accesso agli URL dei file” nella scheda dell'estensione. Per la demo usa `npm run demo` (localhost).
- **`activeTab`**: l'accesso vale per la scheda su cui clicchi l'icona e termina alla navigazione completa a un'altra pagina (nelle SPA la toolbar resta). Se ricarichi la pagina, clicca di nuovo l'icona.
- **Top layer**: la toolbar usa l'API Popover per stare sopra al contenuto, ma un `<dialog>` modale o un elemento fullscreen aperti *dopo* possono coprirla; in quel caso chiudi/riapri la toolbar. Non è garantito il primato su ogni top layer del browser.
- **iframe**: gli iframe **same-origin** sono misurabili (coordinate riportate alla viewport principale, senza scala). Per gli iframe **cross-origin** (e sandbox senza `allow-same-origin`) il browser vieta di leggerne il contenuto: viene misurato solo il contenitore e compare un avviso. Non si tenta di aggirare la restrizione. Lo scroll *interno* a un iframe viene seguito, ma non è stato verificato su tutti i casi.
- **Elementi trasformati**: `getBoundingClientRect()` restituisce il bounding box del risultato trasformato; la forma ruotata/scalata esatta non viene misurata (il pannello lo dichiara).
- **Shadow DOM**: i Shadow DOM **aperti** della pagina sono attraversati dal picker; quelli chiusi no.
- **Rotellina in Measure/Ruler/Inspect**: la superficie di cattura inoltra lo scroll ai contenitori scrollabili annidati; scroller non standard (JS custom) possono non reagire.
- **Hover CSS**: mentre una modalità è attiva la pagina non riceve hover, quindi i menu che si aprono solo con `:hover` non si possono mantenere aperti. Aprili prima (con focus/click) e poi seleziona.
- **Zoom e pinch-zoom**: le coordinate sono in CSS px del layout viewport. Lo zoom del browser è gestito tramite resize; il pinch-zoom (visual viewport) è solo parzialmente supportato.
- Le estensioni Firefox distribuite stabilmente devono essere firmate da Mozilla; il caricamento da `about:debugging` è temporaneo.

## Permessi e privacy

`manifest.json` richiede soltanto `activeTab`, `scripting`, `storage` e `contextMenus` (quest'ultimo solo per la voce «Ispeziona con Ruler» nel menu del tasto destro: non legge nulla dalle pagine). Nessun `host_permissions`, nessun accesso permanente ai siti, nessuna richiesta di rete. Il background inietta `content.js` solo quando clicchi l'icona o scegli «Ispeziona con Ruler» dal menu contestuale (si apre direttamente in Inspect e non chiude mai la toolbar già aperta; il testo della voce è `menuTitle` in `src/brand.json`). In `chrome.storage.local` vengono salvate solo preferenze (tema, unità, decimali, snap, griglia, posizione della toolbar), mai contenuti o URL della pagina.

## Architettura

```
config/manifest.json           manifest comune, completato durante la build
src/
  background/index.ts   iniezione del content script (activeTab + scripting) e voce di menu contestuale
  content/
    bootstrap.ts                 entry; singleton (clic successivi = apri/chiudi)
    app-controller.ts            ciclo di vita: monta, osserva, smonta e pulisce tutto
    shadow-root.ts               host con Shadow DOM, stylesheet adopted, Popover top layer
    store.ts · actions.ts        stato e unico punto di modifica dello stato
    picker.ts                    superficie di cattura, hit test (Shadow DOM, iframe), Ruler
    observers.ts                 scroll/resize/visualViewport + ResizeObserver/MutationObserver
    keyboard.ts                  scorciatoie (solo a toolbar aperta, mai nei campi editabili)
    box-model.ts · design-props.ts · ruler-engine.ts · dom-utils.ts · derived.ts · storage.ts
  shared/
    geometry.ts                  motore geometrico puro e testato (nessun DOM)
    units.ts · summary.ts        conversione/formattazione unità e riepiloghi copiabili
  ui/                            React: toolbar, pannelli, overlay SVG/HTML, tema (CSS inline)
tests/                           Vitest: geometria, unità, riepiloghi
demo/test-page.html              pagina di prova con casi noti
scripts/                         build per browser, dev, icone, server della demo
dist/chrome/ · dist/firefox/     output generati
```

- Il CSS è importato con `?inline` e applicato con un `CSSStyleSheet` *adopted*: isolato dal sito e non soggetto alla sua CSP.
- Gli osservatori (`MutationObserver`, `ResizeObserver`) sono attivi solo finché esistono elementi selezionati e sono coalescenti (un `requestAnimationFrame` per frame). `close()` rimuove listener, observer, root React e nodi.
- Nessuna modifica agli elementi della pagina: solo lettura.
- Il bundle del content script è ~300 KB (React 19 incluso, nessun file esterno).

## Pagina di test

`demo/test-page.html` contiene: gap noti (40 CSS px orizzontali, 24 verticali), posizione diagonale (30/40 → distanza minima 50), box model con margin/border/padding diversi, contenitori annidati e con overflow, header `sticky`, badge `fixed`, elementi con `transform`, inline/flex gap/grid gap, un form e un link (per verificare che non partano durante la selezione), un Shadow DOM, un iframe same-origin e uno cross-origin.

```bash
npm run demo   # → http://localhost:5174/
```

## Test

```bash
npm test
```

Coprono rettangoli allineati, separati, adiacenti, sovrapposti, contenuti uno nell'altro, in diagonale, indipendenza dall'ordine A/B, assenza di arrotondamenti interni, distanza tra punti, snap, posizionamento delle label e formato dei riepiloghi.
