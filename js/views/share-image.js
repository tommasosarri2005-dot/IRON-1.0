/** L'immagine 1080x1350 con il riepilogo di un allenamento, da mandare o pubblicare. */
import { FAILED, shareFile } from '../device/share-file.js';
import { plans } from '../domain/plans.js';
import { doneLoads, hasDifferentLoads, timeRange } from '../domain/sessions.js';
import { onClick } from '../ui/dom.js';
import { closeSheet, openSheet } from '../ui/sheet.js';
import { toast } from '../ui/toast.js';
import { durationText, fullDate, weekdayName } from '../utils/dates.js';
import { formatInteger, formatNumber } from '../utils/numbers.js';

const WIDTH = 1080;
const HEIGHT = 1350;
const MAX_ROWS = 8;
const FONT = '-apple-system,BlinkMacSystemFont,"Helvetica Neue",Arial,sans-serif';
const ROUNDED_FONT = 'ui-rounded,"SF Pro Rounded",-apple-system,sans-serif';
const COLOR = {
  background: '#0A0A0B',
  surface: '#141417',
  line: '#2A2A31',
  text: '#F5F5F6',
  muted: '#8C8C96',
};

function createPainter(context) {
  const setFont = (size, weight, family = FONT) => {
    context.font = `${weight} ${size}px ${family}`;
  };
  return {
    box(x, y, width, height, radius, color) {
      context.fillStyle = color;
      context.beginPath();
      if (context.roundRect) context.roundRect(x, y, width, height, radius);
      else context.rect(x, y, width, height);
      context.fill();
    },
    text(text, x, y, { size, weight = 600, color, family, align = 'left' }) {
      setFont(size, weight, family);
      context.fillStyle = color;
      context.textAlign = align;
      context.fillText(text, x, y);
    },
    /** La dimensione più grande con cui il testo sta nella larghezza. */
    fitSize(text, maxWidth, { from, to, step, weight }) {
      let size = from;
      setFont(size, weight);
      while (size > to && context.measureText(text).width > maxWidth) {
        size -= step;
        setFont(size, weight);
      }
      return size;
    },
    /** Accorcia il testo con i puntini se è troppo lungo. */
    truncate(text, maxWidth, { size, weight }) {
      setFont(size, weight);
      let short = text;
      while (short.length > 4 && context.measureText(short).width > maxWidth) {
        short = short.slice(0, -2);
      }
      return short === text ? text : `${short}…`;
    },
  };
}

function drawHeader(paint, session, plan) {
  const time = session.manual ? '' : ` · ${timeRange(session)}`;
  const date = `${weekdayName(session.date)} ${fullDate(session.date)}${time}`;
  const nameSize = paint.fitSize(plan.name, 880, { from: 150, to: 54, step: 6, weight: 800 });
  const dark = COLOR.background;
  paint.box(48, 48, 984, 470, 48, plan.c);
  paint.text(session.w, 1060, 500, {
    size: 520,
    weight: 900,
    color: 'rgba(10,10,11,.12)',
    align: 'right',
  });
  paint.text('IRON', 96, 128, { size: 34, weight: 800, color: dark });
  paint.text(date, 96, 178, { size: 32, color: dark });
  paint.text(plan.name, 90, 380, { size: nameSize, weight: 800, color: dark });
  paint.text(plan.sub, 96, 450, { size: 36, color: 'rgba(10,10,11,.65)' });
}

function drawTotals(paint, session) {
  const totals = [
    [session.manual ? '—' : durationText(session.dur), 'durata'],
    [String(session.sets), 'serie'],
    [formatInteger(session.vol), 'kg sollevati'],
  ];
  totals.forEach(([value, label], index) => {
    const x = 48 + index * 336;
    paint.box(x, 548, 312, 190, 36, COLOR.surface);
    paint.text(value, x + 32, 650, {
      size: 64,
      weight: 800,
      color: COLOR.text,
      family: ROUNDED_FONT,
    });
    paint.text(label, x + 32, 700, { size: 28, color: COLOR.muted });
  });
}

function rowLoadText(entry) {
  if (entry.kg == null) return '—';
  const lowest = hasDifferentLoads(entry) ? `${formatNumber(Math.min(...doneLoads(entry)))}–` : '';
  return `${lowest}${formatNumber(entry.kg)} kg`;
}

function drawExercises(paint, session, color) {
  const all = session.ex.filter((entry) => !entry.min);
  const rows = all.slice(0, all.length > MAX_ROWS ? MAX_ROWS - 1 : MAX_ROWS);
  let y = 810;
  rows.forEach((entry) => {
    const name = paint.truncate(entry.n, 640, { size: 34, weight: 600 });
    paint.text(name, 60, y, { size: 34, color: COLOR.text });
    paint.text(rowLoadText(entry), 1020, y, {
      size: 34,
      weight: 800,
      color,
      family: ROUNDED_FONT,
      align: 'right',
    });
    paint.text(`${entry.done}×${entry.r}`, 820, y, {
      size: 26,
      color: COLOR.muted,
      align: 'right',
    });
    paint.box(60, y + 22, 960, 2, 0, COLOR.line);
    y += 62;
  });
  const hidden = all.length - rows.length;
  if (hidden) paint.text(`+ altri ${hidden} esercizi`, 60, y, { size: 30, color: COLOR.muted });
}

function drawSession(session) {
  const canvas = document.createElement('canvas');
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  const paint = createPainter(canvas.getContext('2d'));
  const plan = plans()[session.w];
  paint.box(0, 0, WIDTH, HEIGHT, 0, COLOR.background);
  drawHeader(paint, session, plan);
  drawTotals(paint, session);
  drawExercises(paint, session, plan.c);
  paint.text('Allenamento registrato con IRON', 60, 1300, { size: 26, color: COLOR.muted });
  return canvas;
}

function showImage(blob) {
  openSheet(`
    <h3>Il tuo allenamento</h3>
    <div class="sheet-subtitle">Tieni premuto sull'immagine per salvarla o condividerla.</div>
    <img class="share-preview" src="${URL.createObjectURL(blob)}" alt="Riepilogo allenamento">
    <button class="button" id="image-close">Chiudi</button>`);
  onClick('#image-close', closeSheet);
}

export function shareSessionImage(session) {
  drawSession(session).toBlob(async (blob) => {
    if (!blob) {
      toast('Immagine non riuscita');
      return;
    }
    const result = await shareFile(blob, `IRON-${session.date}.png`);
    if (result === FAILED) showImage(blob);
  }, 'image/png');
}
