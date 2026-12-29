# Formato dei dati

Tutto sta in un solo oggetto JSON, nel `localStorage` alla chiave `iron-v1`. Il backup è lo stesso
oggetto, senza l'allenamento in corso.

I nomi dei campi sono corti perché vengono dalla prima versione dell'app. Rinominarli vorrebbe dire
convertire i dati già salvati sui telefoni e nei backup, senza nessun vantaggio per chi la usa:
nel codice nuovo si usano nomi per esteso, e quelli corti solo per i dati salvati.

| Campo      | Contenuto                                                                          |
| ---------- | ---------------------------------------------------------------------------------- |
| `sessions` | Allenamenti fatti                                                                  |
| `plan`     | Schede: `{ order, w }`                                                             |
| `plan0`    | Copia delle schede originali, per poterle ripristinare                             |
| `lib`      | Esercizi creati o modificati: `{ n: nome, p: muscolo, x: altri muscoli, bw: corpo libero }` |
| `loads`    | Carico attuale di ogni esercizio: `{ kg, d, ps }`                                  |
| `kind`     | Come leggere il peso: `{ m: 'tot' \| 'lato' \| 'br', bar: kg del bilanciere }`     |
| `notes`    | Nota di ogni esercizio                                                             |
| `pace`     | Durata media di una serie, in millisecondi                                         |
| `goals`    | Obiettivi: kg per esercizio, oppure `trazioni`                                     |
| `pull`     | Trazioni di fila: `{ d: data, n: numero }`                                         |
| `weights`  | Pesate: `{ d: data, kg }`                                                          |
| `wgoal`    | Peso obiettivo                                                                     |
| `acts`     | Sport: `{ id, k: sport, date, min }`                                               |
| `act`      | Allenamento in corso, oppure `null`                                                |
| `set`      | Impostazioni: `sound`, `hint` (invito nascosto), `lastBk` e `bkSnooze` (backup), `since` (primo avvio), `mig1` (aggiornamento già fatto) |
| `cfg`      | Serie e ripetizioni cambiate nelle prime versioni; serve solo per i backup vecchi  |

Le date sono testo `AAAA-MM-GG`, gli orari sono millisecondi.

## Scheda (`plan.w.A`)

`name` nome, `sub` descrizione, `ic` icona, `c` colore, `arc` archiviata, `ex` esercizi.

Ogni esercizio della scheda: `u` codice unico della voce, `id` esercizio, `s` serie,
`r` ripetizioni, `min` minuti (al posto di serie e ripetizioni, per il cardio), `rest` recupero in
secondi se non è 90, `n` nome diverso solo in questa scheda, `note` nota iniziale.

## Carico (`loads`)

`kg` peso scritto, `d` dettaglio (`"a lato · + 1,3"`), `ps` peso di ogni serie se non è lo stesso.

## Allenamento fatto (`sessions`)

`id`, `w` scheda, `date`, `start`, `end`, `dur` durata, `sets` serie, `vol` kg sollevati,
`manual` aggiunto a mano dal calendario, `ex` esercizi.

Ogni esercizio: `id`, `n` nome, `kg`, `d` e `ps` come nei carichi, `done` serie fatte, `s` serie
previste, `r` ripetizioni previste, `rp` ripetizioni fatte se diverse, `min` e `km` per la cyclette.

## Allenamento in corso (`act`)

È descritto all'inizio di [`js/domain/workout.js`](../js/domain/workout.js).

## Il peso in comune tra IRON e YOLK

Due app della schermata Home non possono leggere i dati l'una dell'altra. Il punto d'incontro è `peso.json` in un repository **privato** di GitHub, con `{ count, days: { data: kg }, goal }`. Il codice è in `js/stormo`, identico nelle due app: se si cambia in una va copiato nell'altra, insieme a `tests/stormo.test.js`.

Repository, chiave e ultima versione concordata stanno nel `localStorage` con la chiave `iron-link`, fuori dai dati: così la chiave non finisce nei backup. Confrontando la versione concordata con le due copie si capisce chi ha cambiato cosa. Chi perde i dati o ripristina un backup vecchio non cancella le pesate dell'altra app.
