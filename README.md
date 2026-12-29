# IRON

Web app per allenarsi in palestra, da aggiungere alla schermata Home dell'iPhone:
schede, timer di recupero, carichi, calendario, statistiche e diario del peso.

**App:** https://tommasosarri2005-dot.github.io/IRON-1.0/

- JavaScript, HTML e CSS senza framework e senza compilazione: si pubblica quello che c'è qui.
- Funziona senza rete.
- Non c'è un server: i dati restano nel telefono di chi la usa.

## Provarla sul computer

```sh
npm start        # poi aprire http://localhost:8000
npm install      # solo per lint e format
npm test
npm run lint
```

Serve Node 22 o più recente. Aprendo `index.html` con un doppio clic non parte: i moduli
JavaScript hanno bisogno di un server, anche locale.

## Com'è organizzata

| Cartella     | Cosa contiene                                                          |
| ------------ | ---------------------------------------------------------------------- |
| `js/main.js` | Punto di partenza: prepara i dati e collega le schermate               |
| `js/state.js`| I dati dell'app: lettura e salvataggio nel `localStorage`              |
| `js/data/`   | Contenuti fissi: esercizi, schede iniziali, sport, traguardi, icone    |
| `js/domain/` | Le regole: allenamento, carichi, record, statistiche. Non toccano la pagina |
| `js/ui/`     | Pezzi riutilizzabili: finestra dal basso, grafico, liste da riordinare |
| `js/device/` | Funzioni del telefono: suono, schermo acceso, condivisione             |
| `js/stormo/` | Il peso in comune con YOLK: cartella identica nelle due app             |
| `js/views/`  | Le schermate: HTML e reazione ai tocchi                                |
| `css/`       | Uno stile per ogni area dell'app                                       |
| `intro/`     | Il video dell'animazione di apertura e la sua prima immagine            |
| `tests/`     | Test delle regole e controlli sui file                                 |
| `sw.js`      | Service worker: uso senza rete e aggiornamenti                         |

Le dipendenze vanno in una sola direzione: `views` → `ui` / `device` → `domain` → `state` / `data`.

Il giro è sempre lo stesso: un tocco chiama una funzione di `domain`, che cambia `state`;
poi `save()` scrive i dati e `render()` ridisegna la schermata.

## Regole da ricordare

- **Il formato dei dati non si cambia alla leggera.** Sui telefoni ci sono anni di allenamenti:
  i campi e i loro nomi corti sono spiegati in [docs/dati.md](docs/dati.md).
- **Testo scritto dall'utente** dentro l'HTML: sempre con `escapeHtml`.
- **Per pubblicare:** aumentare `VERSION` in `sw.js` e `APP_VERSION` e `APP_DATE` in `js/config.js`, altrimenti i telefoni restano alla versione
  vecchia, e aggiungere all'elenco eventuali file nuovi (`npm test` controlla che ci siano tutti).

## Crediti

La persona nell'animazione di apertura è fatta con [MakeHuman / MPFB](https://static.makehumancommunity.org/) e Blender.
Capelli, vestiti, calzini e scarpe sono disegnati per IRON; gli elementi di partenza sono CC0.
