import { GROUP_MARK } from '../data/group.js';
import { ICONS } from '../data/icons.js';
import { isBackupDue, snoozeBackup } from '../domain/backup.js';
import { countSets, estimateMinutes, plans, readyPlanKeys } from '../domain/plans.js';
import { lastSession, lastSessionOf } from '../domain/sessions.js';
import { suggestPlan } from '../domain/statistics.js';
import { save, state } from '../state.js';
import { $$, onClick } from '../ui/dom.js';
import { planGlyph } from '../ui/exercise-labels.js';
import { onPressAndHold } from '../ui/press-and-hold.js';
import { render, showPage } from '../ui/router.js';
import { isInstalled } from '../ui/viewport.js';
import { clockTime, durationText, MONTHS, shortDate, WEEKDAYS } from '../utils/dates.js';
import { formatInteger } from '../utils/numbers.js';
import { plural } from '../utils/text.js';
import { exportBackup, openSettings } from './settings.js';
import { openPlanOrder, previewPlan, startPlan } from './start-workout.js';

const COMPACT_FROM = 5;

function headerHtml() {
  const now = new Date();
  return `
    <div class="page-header">
      <div>
        <h1>IRON</h1>
        <p class="header-line">${GROUP_MARK}<span>${WEEKDAYS[now.getDay()]} ${now.getDate()} ${MONTHS[now.getMonth()]}</span></p>
      </div>
      <button class="icon-button" id="open-settings" aria-label="Impostazioni">${ICONS.settings}</button>
    </div>`;
}

function installHintHtml() {
  const isEmbedded = window.top !== window.self;
  if (isInstalled() || state.set.hint || isEmbedded) return '';
  return `
    <div class="notice">
      <div><b>Mettila sulla Home</b><br>In Safari tocca Condividi, poi «Aggiungi alla schermata Home».</div>
      <button id="hide-install-hint" aria-label="Chiudi">×</button>
    </div>`;
}

function backupReminderHtml() {
  if (!isBackupDue()) return '';
  return `
    <div class="notice">
      <div>
        <b>È ora del backup</b><br>È passato più di un mese: salva una copia dei tuoi dati su iCloud.
        <div style="margin-top:10px">
          <button class="button is-primary" id="backup-now" style="min-height:44px;font-size:15px">Esporta backup</button>
        </div>
      </div>
      <button id="backup-later" aria-label="Più tardi">×</button>
    </div>`;
}

function featuredCardHtml(key, isWeekComplete) {
  const plan = plans()[key];
  const kicker = isWeekComplete ? 'Settimana completata ✓ · si riparte da' : 'Prossimo allenamento';
  return `
    <div class="plan-card is-featured" style="--tint:${plan.c}">
      <span class="plan-letter numeric">${key}</span>
      <button class="plan-card-body" data-preview="${key}" aria-label="Apri la scheda ${plan.name}">
        <span class="tag"><i></i>${kicker}</span>
        <h2>${plan.name}</h2>
        <div class="plan-subtitle">${plan.sub}</div>
        <div class="plan-meta">
          <span><b>${plan.ex.length}</b> ${plural(plan.ex.length, 'esercizio', 'esercizi')}</span>
          <span><b>${countSets(plan.ex)}</b> serie</span>
          <span><b>~${estimateMinutes(plan)}</b> min</span>
        </div>
      </button>
      <button class="start-button" data-start="${key}">Inizia${ICONS.arrowRight}</button>
    </div>`;
}

function smallCardHtml(key) {
  const plan = plans()[key];
  const last = lastSessionOf(key);
  return `
    <div class="plan-card" style="--tint:${plan.c}">
      <span class="plan-letter numeric">${key}</span>
      <button class="plan-card-body" data-preview="${key}" aria-label="Apri la scheda ${plan.name}">
        <span class="tag">${planGlyph(key)}Scheda ${key}</span>
        <h2>${plan.name}</h2>
        <div class="plan-subtitle">${plan.sub}</div>
        <div class="plan-meta"><span>Ultima<b>${last ? shortDate(last.date) : 'mai'}</b></span></div>
      </button>
      <button class="quick-start" data-start="${key}" aria-label="Inizia ${plan.name}">${ICONS.arrowRight}</button>
    </div>`;
}

function otherPlansHtml(keys) {
  if (!keys.length) return '';
  const compact = keys.length >= COMPACT_FROM ? 'is-compact' : '';
  return `<div class="plan-grid ${compact}">${keys.map(smallCardHtml).join('')}</div>`;
}

function lastWorkoutHtml() {
  const session = lastSession();
  if (!session) return '';
  const time = session.manual ? '' : ` · ${clockTime(session.start)}`;
  const duration = session.dur ? `${durationText(session.dur)} · ` : '';
  return `
    <div class="section-title">Ultimo allenamento</div>
    <div class="card last-workout">
      <div>
        <b>${plans()[session.w].name}</b> <span style="color:var(--text-muted)">· ${shortDate(session.date)}${time}</span>
        <div style="color:var(--text-muted);font-size:14px">${duration}${session.sets} serie</div>
      </div>
      <div class="numeric">${formatInteger(session.vol)} <span style="font-size:14px;color:var(--text-muted)">kg</span></div>
    </div>`;
}

function renderHome() {
  const { key, isWeekComplete } = suggestPlan();
  showPage(`
    <div class="view">
      ${headerHtml()}
      ${installHintHtml()}
      ${backupReminderHtml()}
      ${featuredCardHtml(key, isWeekComplete)}
      ${otherPlansHtml(readyPlanKeys().filter((other) => other !== key))}
      ${lastWorkoutHtml()}
    </div>`);

  onClick('[data-start]', ({ dataset }) => startPlan(dataset.start));
  $$('[data-preview]').forEach((card) =>
    onPressAndHold(card, {
      onTap: () => previewPlan(card.dataset.preview),
      onHold: openPlanOrder,
    }),
  );
  onClick('#open-settings', openSettings);
  onClick('#hide-install-hint', () => {
    state.set.hint = 1;
    save();
    render();
  });
  onClick('#backup-now', async () => {
    await exportBackup();
    render();
  });
  onClick('#backup-later', () => {
    snoozeBackup();
    render();
  });
}

export const homeView = { render: renderHome };
