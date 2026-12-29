import { APP_DATE, APP_VERSION } from '../config.js';
import { GROUP_MARK } from '../data/group.js';
import { beep, unlockAudio } from '../device/sound.js';
import { CANCELLED, SHARED, shareFile } from '../device/share-file.js';
import { letScreenSleep } from '../device/wake-lock.js';
import { createBackup, eraseEverything, markBackupDone, restoreBackup } from '../domain/backup.js';
import { save, state } from '../state.js';
import { disconnect, forgetAgreement } from '../stormo/weight-link.js';
import { $, onClick } from '../ui/dom.js';
import { switchRowHtml } from '../ui/form.js';
import { render, resetTab } from '../ui/router.js';
import { askSheet, closeSheet, openSheet } from '../ui/sheet.js';
import { toast } from '../ui/toast.js';
import { fullDate, today } from '../utils/dates.js';

export function openSettings() {
  openSheet(`
    <h3>Impostazioni</h3>
    <div class="sheet-subtitle">I dati restano su questo telefono.</div>
    ${switchRowHtml('sound-switch', 'Suono a fine recupero', state.set.sound)}
    <div class="section-title">Backup</div>
    <button class="button" id="backup-export">Esporta backup</button>
    <button class="button" id="backup-import">Importa backup</button>
    <input type="file" id="backup-file" accept=".json,application/json" hidden>
    <div class="section-title">Zona pericolosa</div>
    <button class="button is-danger" id="erase-all">Cancella tutti i dati</button>
    <div class="app-version">IRON versione <b class="numeric">${APP_VERSION}</b> · ${fullDate(APP_DATE)}<br>${GROUP_MARK}</div>`);

  onClick('#sound-switch', toggleSound);
  onClick('#backup-export', exportBackup);
  onClick('#backup-import', () => $('#backup-file').click());
  $('#backup-file').onchange = (event) => importBackup(event.target.files[0]);
  onClick('#erase-all', askToErase);
}

function toggleSound(button) {
  state.set.sound = !state.set.sound;
  save();
  button.classList.toggle('is-active', state.set.sound);
  if (!state.set.sound) return;
  unlockAudio();
  beep();
}

async function copyToClipboard(text) {
  try {
    await navigator.clipboard.writeText(text);
    toast('Backup copiato negli appunti');
    return SHARED;
  } catch {
    toast('Esportazione non riuscita');
    return null;
  }
}

export async function exportBackup() {
  const now = Date.now();
  const data = createBackup(now);
  const file = new Blob([data], { type: 'application/json' });
  let result = await shareFile(file, `IRON-backup-${today()}.json`);
  if (result === CANCELLED) toast('Backup annullato');
  else if (result !== SHARED) result = await copyToClipboard(data);
  if (result === SHARED) markBackupDone(now);
}

async function importBackup(file) {
  if (!file) return;
  try {
    const text = await file.text();
    restoreBackup(text, () => {
      closeSheet();
      resetTab();
      render();
    });
    forgetAgreement();
    toast('Backup importato');
  } catch {
    render();
    toast('File non valido: non ho cambiato niente');
  }
}

function askToErase() {
  askSheet({
    title: 'Cancellare tutto?',
    text: 'Allenamenti, carichi, pesate e statistiche verranno eliminati. Fai prima un backup.',
    actions: [
      {
        label: 'Cancella tutto',
        style: 'is-danger',
        onClick: () => {
          // Prima si scollega: cancellare qui non deve cancellare le pesate di YOLK.
          disconnect();
          eraseEverything();
          letScreenSleep();
          resetTab();
          closeSheet();
          render();
          toast('Dati cancellati');
        },
      },
      { label: 'Annulla' },
    ],
  });
}
