# 📐 RulerDesign

**Un righello per le pagine web, direttamente in Chrome e Firefox.**

Nel mockup ci sono 24 px tra il titolo e il pulsante. Nella pagina che hai davanti sembrano di più. Con RulerDesign selezioni i due elementi e leggi la distanza direttamente sulla pagina. Se trovi 32 px, puoi copiare la misura e allegarla alla segnalazione.

![Measure mostra 40 px tra i riquadri A e B e le dimensioni di entrambi nel pannello laterale](docs/screenshots/measure.png)

*Nella demo premi `M` e seleziona A e B. La linea azzurra indica i **40 px** tra i due bordi.*

## 🎯 A cosa serve

RulerDesign aiuta chi disegna, sviluppa o verifica un’interfaccia a confrontare il progetto con quello che il browser mostra davvero. Puoi controllare se le schede di una griglia sono allineate, confrontare il padding di due pulsanti o capire quanto spazio resta ai lati di una colonna quando ridimensioni la finestra.

Il confronto con il mockup lo fai tu. L’estensione misura la pagina aperta e disegna linee, guide ed etichette sopra il contenuto. Quando chiudi la barra, i riferimenti spariscono e il layout resta com’era.

## 🧰 Quale strumento usare

| Se vuoi… | Scegli | Tasto |
| --- | --- | --- |
| Leggere dimensioni, posizione, colori e caratteri di un elemento | Inspect | `I` |
| Misurare lo spazio o la sovrapposizione tra due elementi | Measure | `M` |
| Tracciare una distanza tra due punti, anche nel vuoto | Ruler | `R` |
| Distinguere contenuto, padding, bordo e margine | Box model | `B` |
| Verificare che più elementi partano dalla stessa linea | Griglia e guide | `G` |
| Copiare il riepilogo della misura corrente | Copia misura | `C` |

> 💡 **Distanza e margine sono due cose diverse.** Measure indica lo spazio tra i bordi dei due elementi. Quei 32 px potrebbero dipendere dal margine di un elemento, dal padding del contenitore o dal `gap` della griglia. Con Box model puoi esaminare gli elementi e il loro contenitore per capire da dove partire.

## 👋 La prima misura

1. Apri una pagina e fai clic sull’icona di RulerDesign oppure premi `Alt+Shift+P`.
2. Premi `M`, poi fai clic sul primo elemento e sul secondo. Le linee mostrano le distanze orizzontali e verticali in pixel CSS.
3. Premi `C` per copiare il riepilogo oppure fai clic su un singolo valore per copiare solo quello.
4. Premi `Esc` per annullare la selezione. Premi di nuovo `Esc` per uscire dalla modalità di misura e tornare a usare i link della pagina.

Se selezioni il testo invece del pulsante che lo contiene, usa `↑` per risalire all’elemento padre e `↓` per tornare a un figlio. Con il righello, tieni premuto `Shift` mentre trascini per tracciare una linea orizzontale, verticale o a 45°.

## 📸 Altri due esempi dalla demo

### Misurare una diagonale

Premi `R` e trascina dall’angolo in alto a sinistra di D1 a quello in basso a destra di D2. Il righello mostra **180 px** in orizzontale, **190 px** in verticale e **262 px** lungo la diagonale.

![Ruler traccia la diagonale verde tra D1 e D2 e mostra le componenti orizzontale e verticale](docs/screenshots/ruler.png)

### Capire dove finisce il padding

Premi `B` e seleziona l’elemento con il bordo viola. Sul lato destro, i **20 px** di padding separano il contenuto dal bordo. I **24 px** di margine restano all’esterno.

![Box model evidenzia il contenuto in azzurro, il padding in verde, il bordo in giallo e il margine in arancione](docs/screenshots/box-model.png)

## 🔒 Privacy e limiti

RulerDesign si attiva su richiesta nella scheda corrente. Le misure restano nel browser. L’estensione salva in locale solo le preferenze, come il tema, le unità e la posizione della barra. Non richiede un account e non invia dati a un server.

- Se sull’icona compare **!**, prova una normale pagina web. I browser proteggono le pagine interne, gli store delle estensioni e i lettori PDF integrati.
- Per un riquadro incorporato da un’altra origine (`iframe`) puoi misurare il contenitore esterno. Il browser impedisce di selezionare gli elementi al suo interno.
- Per un elemento ruotato, la misura corrisponde al rettangolo che lo racchiude. Per seguire un lato inclinato usa **Ruler**.

## 📦 Installazione dai sorgenti

Servono **Chrome 120 o successivo** oppure **Firefox 142 o successivo**. Per compilare il progetto usa Node.js 22.12 o successivo con npm. Dalla cartella del progetto esegui

```bash
npm ci
npm run build
```

La build crea una cartella per ciascun browser.

- **Chrome** — Apri `chrome://extensions`, attiva **Modalità sviluppatore**, scegli **Carica estensione non pacchettizzata** e seleziona la cartella `dist/chrome/`.
- **Firefox** — Apri `about:debugging#/runtime/this-firefox`, scegli **Carica componente aggiuntivo temporaneo** e seleziona `dist/firefox/manifest.json`. Al riavvio di Firefox dovrai ricaricarlo. Per l’installazione permanente serve la firma di Mozilla.

### 🧪 Prova con la demo

Avvia `npm run demo` e apri [la pagina di prova](http://localhost:5174/). Nella prima sezione seleziona i riquadri A e B con **Measure**. Dovresti leggere **40 px** in orizzontale. Prova poi con la scheda e il titolo sottostante per verificare i **24 px** in verticale.

## 🛠️ Sviluppo

| Comando | Cosa fa |
| --- | --- |
| `npm run build:chrome` / `npm run build:firefox` | Compila per un solo browser |
| `npm run dev` / `npm run dev:firefox` | Ricompila a ogni modifica per Chrome o Firefox. Ricarica l’estensione nel browser per vedere le modifiche |
| `npm test` | Verifica geometria, modalità di misura, unità e riepiloghi |
| `npm run typecheck` | Controlla i tipi TypeScript |
| `npm run icons` | Rigenera le icone PNG |

I calcoli sono in [geometry.ts](src/shared/geometry.ts). La [logica di selezione](src/content/picker.ts) individua gli elementi sulla pagina e i [componenti React](src/ui/) disegnano la barra e le misure. Gli [script di build](scripts/build.mjs) generano i due manifest a partire dalla [configurazione comune](config/manifest.json).
