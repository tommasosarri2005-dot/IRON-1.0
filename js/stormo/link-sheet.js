/** La finestra per collegare il peso di IRON e YOLK. Questa cartella è identica nelle due app. */
import { $, $$, onClick } from '../ui/dom.js';
import { closeSheet, openSheet } from '../ui/sheet.js';
import { toast } from '../ui/toast.js';
import {
  connect,
  createLinkCode,
  disconnect,
  linkInfo,
  readCredentials,
  readLinkCode,
  syncWeights,
} from './weight-link.js';

const NEW_REPOSITORY = 'https://github.com/new?name=stormo-dati&visibility=private';
const NEW_TOKEN =
  'https://github.com/settings/personal-access-tokens/new?name=STORMO&description=Peso+di+IRON+e+YOLK&expires_in=366&contents=write';

const PROBLEMS = {
  offline: 'Senza rete: si aggiorna appena torna',
  denied: 'La chiave non vale o è scaduta: creane una nuova',
  missing: 'Non trovo il repo: controlla il nome e che la chiave lo comprenda',
  public: 'Il repo è pubblico: chiunque vedrebbe il tuo peso. Rendilo privato',
  broken: 'Il file comune è rovinato: cancella peso.json dal repo',
};

const clock = (time) =>
  new Date(time).toLocaleString('it-IT', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });

/** Lo stato in poche parole, per la schermata del peso e per la finestra. */
export function linkStatusText() {
  const info = linkInfo();
  if (!info) return 'Scrivi il peso in una e lo trovi nell’altra';
  if (info.status === 'syncing') return 'Aggiorno…';
  if (info.status === 'ready') return `Aggiornato: ${clock(info.syncedAt)}`;
  return PROBLEMS[info.status] || 'GitHub non risponde: riprovo più tardi';
}

export const linkTitle = () => (linkInfo() ? 'IRON e YOLK collegate' : 'Collega IRON e YOLK');

export function showLinkStatus() {
  $$('[data-link-title]').forEach((element) => {
    element.textContent = linkTitle();
  });
  $$('[data-link-status]').forEach((element) => {
    element.textContent = linkStatusText();
  });
}

export function openWeightLink() {
  if (linkInfo()) openLinked();
  else openSetup();
}

/* ---------- Collegata ---------- */

function openLinked() {
  openSheet(`
    <h3>${linkTitle()}</h3>
    <div class="sheet-subtitle"><span data-link-status>${linkStatusText()}</span><br>Peso e obiettivo passano da un’app all’altra quando le apri.</div>
    <button class="button is-primary" id="link-copy">Copia il codice per l’altra app</button>
    <button class="button" id="link-sync">Aggiorna adesso</button>
    <button class="button is-danger" id="link-remove">Scollega questa app</button>
    <div class="section-title">Il codice contiene la tua chiave: incollalo solo nell’altra app, non mandarlo a nessuno.</div>`);
  onClick('#link-copy', async () => {
    try {
      await navigator.clipboard.writeText(createLinkCode());
      toast('Codice copiato');
    } catch {
      toast('Non riesco a copiare');
    }
  });
  onClick('#link-sync', syncWeights);
  onClick('#link-remove', () => {
    disconnect();
    closeSheet();
    toast('Scollegata: le pesate restano qui');
  });
}

/* ---------- Da collegare ---------- */

const stepHtml = (address, label) =>
  `<a class="button" style="color:inherit;text-decoration:none" href="${address}" target="_blank" rel="noopener">${label}</a>`;

function openSetup() {
  openSheet(`
    <h3>${linkTitle()}</h3>
    <div class="sheet-subtitle">Le due app si parlano tramite un tuo repo privato su GitHub. Si fa una volta sola.</div>
    <div class="section-title">Hai già collegato l’altra app?</div>
    <input id="link-code" placeholder="Incolla il codice" aria-label="Codice dell’altra app" autocomplete="off" autocapitalize="off" spellcheck="false">
    <div style="height:10px"></div>
    <button class="button is-primary" id="link-with-code">Collega con il codice</button>
    <div class="section-title">Se è la prima</div>
    ${stepHtml(NEW_REPOSITORY, '1. Crea il repo privato')}
    ${stepHtml(NEW_TOKEN, '2. Crea la chiave')}
    <div class="section-title">Nella chiave scegli «Only select repositories» e solo quel repo, poi copiala qui.</div>
    <input id="link-repo" placeholder="utente/stormo-dati" aria-label="Repo" autocomplete="off" autocapitalize="off" spellcheck="false">
    <div style="height:10px"></div>
    <input id="link-token" type="password" placeholder="github_pat_…" aria-label="Chiave" autocomplete="off">
    <div style="height:10px"></div>
    <button class="button" id="link-first">3. Collega</button>`);
  onClick('#link-with-code', (button) => {
    const credentials = readLinkCode($('#link-code').value);
    tryToConnect(credentials, button, 'Codice non valido: ricopialo dall’altra app');
  });
  onClick('#link-first', (button) => {
    const credentials = readCredentials($('#link-repo').value, $('#link-token').value);
    tryToConnect(credentials, button, 'Scrivi utente/repo e incolla la chiave');
  });
}

/** Sotto il pulsante, perché alcune spiegazioni sono troppo lunghe per un avviso breve. */
function showProblem(button, text) {
  $('#link-problem')?.remove();
  button.insertAdjacentHTML(
    'afterend',
    '<p class="warning" id="link-problem" role="alert" style="margin:10px 0 0"></p>',
  );
  $('#link-problem').textContent = text;
}

async function tryToConnect(credentials, button, invalidText) {
  if (!credentials) {
    showProblem(button, invalidText);
    return;
  }
  button.disabled = true;
  try {
    await connect(credentials);
    openLinked();
    if (linkInfo().status === 'ready') toast('Collegate');
  } catch (error) {
    showProblem(button, PROBLEMS[error.reason] || 'Collegamento non riuscito: riprova');
  }
  button.disabled = false;
}
