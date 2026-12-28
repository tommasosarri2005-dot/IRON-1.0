/** Grafico a linea su una scala di tempo reale. Usato per peso, carichi e trazioni. */
import { DAY_MS, LIME } from '../config.js';
import { fullDate, SHORT_MONTHS, weekStart } from '../utils/dates.js';
import { formatDecimal, sum } from '../utils/numbers.js';
import { lastItem } from '../utils/objects.js';
import { $ } from './dom.js';
import { smoothPath } from './smooth-path.js';

const MARGIN = { left: 34, right: 16, top: 22, bottom: 30 };
const DARK = '#0A0A0B';
const LIGHT = '#F5F5F6';
const GRID = '#1E1E24';
const WEEK_GRID = '#17171C';
const YEAR_GRID = '#3A3A44';
const GAP_MS = 35 * DAY_MS; // oltre questa pausa la linea diventa tratteggiata
const WEEKLY_GRID_UP_TO_MS = 75 * DAY_MS;
const AVERAGE_WINDOW_DAYS = 42;
const AVERAGE_SPREAD_DAYS = 14;
const TOOLTIP_MS = 1500;
// Larghezza di un carattere delle scritte sotto il grafico (11 px), per non farle sovrapporre.
const MONTH_CHAR_PX = 6.2;
const YEAR_CHAR_PX = 7;
const LABEL_GAP_PX = 4;

/**
 * @typedef {{date: string, time: number, value: number}} Point
 * @param {SVGElement} svg
 * @param {object} options
 * @param {Point[]} options.points ordinati per data
 * @param {number} options.from inizio del periodo
 * @param {number} options.to fine del periodo
 * @param {number} [options.goal] linea dell'obiettivo
 * @param {number} options.height
 * @param {boolean} [options.showAverage] aggiunge l'andamento medio
 * @param {boolean} [options.wholeNumbers] per i conteggi, come le trazioni
 * @param {string} [options.unit]
 */
export function drawLineChart(svg, options) {
  const width = svg?.clientWidth;
  if (!width) return;
  const chart = createChart(width, svg.id, options);
  svg.setAttribute('viewBox', `0 0 ${width} ${chart.height}`);
  svg.innerHTML = [
    defsSvg(chart),
    valueGridSvg(chart),
    weekGridSvg(chart),
    monthGridSvg(chart),
    goalSvg(chart),
    chart.line.length ? curveSvg(chart) + valueLabelsSvg(chart) : '',
    chart.visible.length ? '' : emptySvg(chart),
    `<g data-tooltip></g>`,
    `<rect x="${chart.left}" y="0" width="${chart.plotWidth}" height="${chart.height}" fill="transparent" data-touch-area/>`,
  ].join('');
  bindTooltip(svg, chart);
}

/* ---------- Scale ---------- */

function gridStep(range, wholeNumbers) {
  if (range <= 2.5) return wholeNumbers ? 1 : 0.5;
  if (range <= 7) return 1;
  if (range <= 14) return 2;
  if (range <= 35) return 5;
  return range <= 70 ? 10 : 20;
}

function valueScale(values, wholeNumbers) {
  const min = Math.min(...values);
  const max = Math.max(...values);
  const step = gridStep(max - min, wholeNumbers);
  const padding = Math.max(0.35, (max - min) * 0.08);
  return {
    step,
    min: Math.max(0, Math.floor((min - padding) / step) * step),
    max: Math.ceil((max + padding * 1.3) / step) * step,
  };
}

function createChart(width, id, options) {
  const { points, from, to, goal, height, wholeNumbers = false } = options;
  const visible = points.filter((point) => point.time >= from);
  const hidden = points.slice(0, points.length - visible.length);
  // Il punto prima del periodo serve a far entrare la linea dal bordo.
  const line = visible.length && hidden.length ? [lastItem(hidden), ...visible] : visible;

  const shown = visible.length ? visible : points.slice(-1);
  const values = shown.map((point) => point.value);
  if (goal != null) values.push(goal);
  const scale = valueScale(values, wholeNumbers);

  const plotWidth = width - MARGIN.left - MARGIN.right;
  const plotHeight = height - MARGIN.top - MARGIN.bottom;
  return {
    ...options,
    id,
    width,
    visible,
    line,
    scale,
    plotWidth,
    last: lastItem(points),
    unit: options.unit ?? ' kg',
    format: wholeNumbers ? (value) => String(Math.round(value)) : formatDecimal,
    left: MARGIN.left,
    right: width - MARGIN.right,
    top: MARGIN.top,
    bottom: MARGIN.top + plotHeight,
    x: (time) => MARGIN.left + ((time - from) / (to - from)) * plotWidth,
    y: (value) => MARGIN.top + ((scale.max - value) / (scale.max - scale.min)) * plotHeight,
    placedLabels: [],
  };
}

/* ---------- Sfondo ---------- */

const defsSvg = ({ id, left, plotWidth, height }) => `
  <defs>
    <clipPath id="${id}-clip"><rect x="${left}" y="0" width="${plotWidth}" height="${height}"/></clipPath>
    <linearGradient id="${id}-area" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="${LIME}" stop-opacity=".22"/>
      <stop offset=".7" stop-color="${LIME}" stop-opacity=".04"/>
      <stop offset="1" stop-color="${LIME}" stop-opacity="0"/>
    </linearGradient>
    <linearGradient id="${id}-line" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="#9BD11E"/><stop offset="1" stop-color="#D8FF5A"/>
    </linearGradient>
    <filter id="${id}-glow" x="-20%" y="-20%" width="140%" height="140%">
      <feGaussianBlur stdDeviation="4"/>
    </filter>
  </defs>`;

function valueGridSvg({ scale, left, right, y, format }) {
  let svg = '';
  for (let value = scale.min; value <= scale.max + 1e-9; value += scale.step) {
    const isWhole = Math.abs(value - Math.round(value)) < 1e-9;
    const label = scale.step < 1 ? format(value) : Math.round(value);
    svg += `<line x1="${left}" x2="${right}" y1="${y(value)}" y2="${y(value)}" stroke="${GRID}" stroke-dasharray="${isWhole ? '' : '2 4'}"/>`;
    svg += `<text x="${left - 8}" y="${y(value) + 4}" text-anchor="end">${label}</text>`;
  }
  return svg;
}

const verticalLine = ({ top, bottom }, x, color, width = 1) =>
  `<line x1="${x}" x2="${x}" y1="${top}" y2="${bottom}" stroke="${color}" stroke-width="${width}"/>`;

/** Nei periodi brevi segna anche i lunedì, saltando le scritte troppo vicine ai mesi. */
function weekGridSvg(chart) {
  const { from, to, bottom, x } = chart;
  if (to - from > WEEKLY_GRID_UP_TO_MS) return '';
  let svg = '';
  const monday = new Date(weekStart(from));
  monday.setDate(monday.getDate() + 7);
  for (; monday.getTime() <= to; monday.setDate(monday.getDate() + 7)) {
    if (monday.getDate() === 1) continue;
    const position = x(monday.getTime());
    const monthStart = x(new Date(monday.getFullYear(), monday.getMonth(), 1).getTime());
    const nextMonth = x(new Date(monday.getFullYear(), monday.getMonth() + 1, 1).getTime());
    // La scritta dell'anno, a gennaio, è più larga di quella del mese.
    const roomAfterMonth = monday.getMonth() === 0 ? 40 : 26;
    const isNearMonth =
      Math.abs(position - monthStart) < roomAfterMonth || Math.abs(nextMonth - position) < 26;
    svg += verticalLine(chart, position, WEEK_GRID);
    svg += `<text x="${position}" y="${bottom + 18}" text-anchor="middle">${isNearMonth ? '' : monday.getDate()}</text>`;
  }
  return svg;
}

function monthLabelInterval({ from, to, plotWidth }) {
  const pixelsPerMonth = plotWidth / ((to - from) / (30.4 * DAY_MS));
  if (pixelsPerMonth >= 26) return 1;
  return pixelsPerMonth >= 12 ? 3 : 6;
}

/**
 * Le scritte dei mesi: prima gli anni, poi i mesi che ci stanno senza toccarsi
 * e senza uscire dal bordo destro.
 */
function monthLabelsSvg({ bottom, width }, labels) {
  const placed = [];
  const fits = (start, end) =>
    end <= width - 2 &&
    placed.every(([left, right]) => end + LABEL_GAP_PX <= left || start >= right + LABEL_GAP_PX);
  const ordered = [
    ...labels.filter((label) => label.isYear),
    ...labels.filter((label) => !label.isYear),
  ];
  return ordered
    .map(({ position, text, isYear }) => {
      const start = position + 4;
      const end = start + String(text).length * (isYear ? YEAR_CHAR_PX : MONTH_CHAR_PX);
      if (!fits(start, end)) return '';
      placed.push([start, end]);
      const style = isYear ? `style="fill:${LIGHT};font-weight:700"` : '';
      return `<text x="${start}" y="${bottom + 18}" ${style}>${text}</text>`;
    })
    .join('');
}

function monthGridSvg(chart) {
  const { from, to, x } = chart;
  const interval = monthLabelInterval(chart);
  const start = new Date(from);
  const labels = [];
  let svg = '';
  let month = new Date(start.getFullYear(), start.getMonth() + 1, 1);
  while (month.getTime() <= to) {
    const isJanuary = month.getMonth() === 0;
    const position = x(month.getTime());
    svg += verticalLine(chart, position, isJanuary ? YEAR_GRID : GRID, isJanuary ? 1.5 : 1);
    if (isJanuary || month.getMonth() % interval === 0) {
      const text = isJanuary ? month.getFullYear() : SHORT_MONTHS[month.getMonth()];
      labels.push({ position, text, isYear: isJanuary });
    }
    month = new Date(month.getFullYear(), month.getMonth() + 1, 1);
  }
  return svg + monthLabelsSvg(chart, labels);
}

function goalSvg({ goal, left, right, y, format, placedLabels }) {
  if (goal == null) return '';
  const lineY = y(goal);
  const labelX = left + 6;
  const labelY = lineY + 16;
  placedLabels.push({ x: labelX - 2, y: labelY - 11, width: 78, height: 14 });
  return `
    <line x1="${left}" x2="${right}" y1="${lineY}" y2="${lineY}" stroke="${LIME}" stroke-opacity=".5" stroke-width="1.2" stroke-dasharray="5 5"/>
    <text x="${labelX}" y="${labelY}" class="goal-label">Obiettivo ${format(goal)}</text>`;
}

const emptySvg = ({ left, plotWidth, top, bottom }) =>
  `<text x="${left + plotWidth / 2}" y="${(top + bottom) / 2}" text-anchor="middle">Nessuna pesata in questo periodo</text>`;

/* ---------- Linea ---------- */

/** Divide la linea dove ci sono pause lunghe. */
function splitAtGaps(line) {
  const runs = [[line[0]]];
  const gaps = [];
  for (let i = 1; i < line.length; i++) {
    if (line[i].time - line[i - 1].time > GAP_MS) {
      gaps.push([line[i - 1], line[i]]);
      runs.push([line[i]]);
    } else {
      lastItem(runs).push(line[i]);
    }
  }
  return { runs, gaps };
}

/** Media dei giorni vicini: più un punto è lontano, meno pesa. */
function averageAt(time, points) {
  const weighted = points
    .map((point) => ({ value: point.value, days: (point.time - time) / DAY_MS }))
    .filter(({ days }) => Math.abs(days) < AVERAGE_WINDOW_DAYS)
    .map(({ value, days }) => ({
      value,
      weight: Math.exp(-(days ** 2) / (2 * AVERAGE_SPREAD_DAYS ** 2)),
    }));
  return (
    sum(weighted, ({ value, weight }) => value * weight) / sum(weighted, ({ weight }) => weight)
  );
}

function dotSvg(point, { x, y, last }) {
  const center = `cx="${x(point.time)}" cy="${y(point.value)}"`;
  if (point !== last) {
    return `<circle ${center} r="3" fill="#0F0F12" stroke="${LIME}" stroke-width="1.8"/>`;
  }
  return `
    <circle ${center} r="10" fill="${LIME}" fill-opacity=".18"/>
    <circle ${center} r="5" fill="${LIME}" stroke="${DARK}" stroke-width="2"/>`;
}

function curveSvg(chart) {
  const { id, line, visible, points, bottom, x, y, showAverage } = chart;
  const toPath = (list) => smoothPath(list.map((point) => [x(point.time), y(point.value)]));
  const { runs, gaps } = splitAtGaps(line);

  const area = `${toPath(line)}L${x(lastItem(line).time)},${bottom}L${x(line[0].time)},${bottom}Z`;
  let svg = `<path d="${area}" fill="url(#${id}-area)"/>`;
  if (showAverage && line.length > 1) {
    const average = line.map(({ time }) => ({ time, value: averageAt(time, points) }));
    svg += `<path d="${toPath(average)}" fill="none" stroke="rgba(255,255,255,.22)" stroke-width="1.4"/>`;
  }
  gaps.forEach(([start, end]) => {
    svg += `<line x1="${x(start.time)}" y1="${y(start.value)}" x2="${x(end.time)}" y2="${y(end.value)}" stroke="${LIME}" stroke-opacity=".5" stroke-width="2" stroke-linecap="round" stroke-dasharray="1 6"/>`;
  });
  runs
    .filter((run) => run.length > 1)
    .forEach((run) => {
      const path = toPath(run);
      svg += `<path d="${path}" fill="none" stroke="${LIME}" stroke-opacity=".35" stroke-width="6" filter="url(#${id}-glow)"/>`;
      svg += `<path d="${path}" fill="none" stroke="url(#${id}-line)" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>`;
    });
  svg += visible.map((point) => dotSvg(point, chart)).join('');
  return `<g clip-path="url(#${id}-clip)">${svg}</g>`;
}

/* ---------- Valori accanto ai punti ---------- */

const overlaps = (a, b, gapX = 0, gapY = 0) =>
  a.x < b.x + b.width + gapX &&
  a.x + a.width + gapX > b.x &&
  a.y < b.y + b.height + gapY &&
  a.y + a.height + gapY > b.y;

/** Prima l'ultimo valore, poi massimo e minimo, poi le variazioni più forti. */
function labelPriority(index, { visible, last }, { min, max }) {
  const point = visible[index];
  if (point === last) return 1e6;
  if (point.value === max || point.value === min) return 1e5;
  if (index === 0) return 1e4;
  const before = visible[index - 1].value;
  const after = visible[index + 1]?.value;
  if (after == null) return Math.abs(point.value - before) * 100;
  const isTurningPoint = (point.value - before) * (after - point.value) < 0;
  return Math.abs(point.value - (before + after) / 2) * 100 + (isTurningPoint ? 50 : 0);
}

function neighborsAverage(index, visible) {
  const neighbors = [visible[index - 1], visible[index + 1]].filter(Boolean);
  if (!neighbors.length) return visible[index].value;
  return sum(neighbors, (point) => point.value) / neighbors.length;
}

/** Mette un'etichetta solo dove non copre altre etichette o altri punti. */
function valueLabelsSvg(chart) {
  const { visible, last, left, right, bottom, x, y, format, placedLabels } = chart;
  if (!visible.length) return '';
  const values = visible.map((point) => point.value);
  const extremes = { min: Math.min(...values), max: Math.max(...values) };
  const dots = visible.map((point) => ({
    x: x(point.time) - 4,
    y: y(point.value) - 4,
    width: 8,
    height: 8,
  }));

  const placeLabel = (index) => {
    const point = visible[index];
    const isLast = point === last;
    const text = format(point.value);
    const width = text.length * (isLast ? 7.6 : 6.3) + (isLast ? 14 : 2);
    const height = isLast ? 20 : 13;
    const distance = isLast ? 12 : 7;
    const boxX = Math.min(Math.max(x(point.time) - width / 2, left + 1), right - width);
    const above = y(point.value) - distance - height;
    const below = y(point.value) + distance;
    const isHigh = point.value >= neighborsAverage(index, visible);

    const box = (isHigh ? [above, below] : [below, above])
      .map((boxY) => ({ x: boxX, y: boxY, width, height }))
      .find(
        (candidate) =>
          candidate.y >= 1 &&
          candidate.y + height <= bottom - 1 &&
          !placedLabels.some((label) => overlaps(candidate, label, 3, 2)) &&
          !dots.some((dot, other) => other !== index && overlaps(candidate, dot)),
      );
    if (!box) return '';
    placedLabels.push(box);

    const center = box.x + width / 2;
    if (isLast) {
      return `
        <rect x="${box.x}" y="${box.y}" width="${width}" height="${height}" rx="10" fill="${LIME}"/>
        <text x="${center}" y="${box.y + 14}" text-anchor="middle" class="last-label">${text}</text>`;
    }
    const isExtreme = point.value === extremes.min || point.value === extremes.max;
    return `<text x="${center}" y="${box.y + 10}" text-anchor="middle" class="value-label${isExtreme ? ' is-extreme' : ''}">${text}</text>`;
  };

  return visible
    .map((_, index) => ({ index, priority: labelPriority(index, chart, extremes) }))
    .sort((a, b) => b.priority - a.priority)
    .map(({ index }) => placeLabel(index))
    .join('');
}

/* ---------- Valore sotto il dito ---------- */

function tooltipSvg(point, { left, right, top, bottom, x, y, format, unit }) {
  const width = 110;
  const pointX = x(point.time);
  const pointY = y(point.value);
  const boxX = Math.min(Math.max(pointX - width / 2, left), right - width);
  const boxY = pointY - 60 < 2 ? pointY + 16 : pointY - 60;
  const center = boxX + width / 2;
  return `
    <line x1="${pointX}" x2="${pointX}" y1="${top}" y2="${bottom}" stroke="${LIGHT}" stroke-opacity=".3"/>
    <circle cx="${pointX}" cy="${pointY}" r="6" fill="${LIGHT}" stroke="${DARK}" stroke-width="2"/>
    <rect x="${boxX}" y="${boxY}" width="${width}" height="46" rx="14" fill="${LIGHT}"/>
    <text x="${center}" y="${boxY + 20}" text-anchor="middle" style="fill:${DARK};font-weight:800;font-size:15px">${format(point.value)}${unit}</text>
    <text x="${center}" y="${boxY + 36}" text-anchor="middle" style="fill:#55555E;font-size:11px">${fullDate(point.date)}</text>`;
}

function bindTooltip(svg, chart) {
  const { visible, width, x } = chart;
  if (!visible.length) return;
  const tooltip = $('[data-tooltip]', svg);
  const touchArea = $('[data-touch-area]', svg);

  const show = (event) => {
    const box = svg.getBoundingClientRect();
    const touchX = (event.clientX - box.left) * (width / box.width);
    const distance = (point) => Math.abs(x(point.time) - touchX);
    const nearest = visible.reduce((best, point) =>
      distance(point) < distance(best) ? point : best,
    );
    tooltip.innerHTML = tooltipSvg(nearest, chart);
  };
  touchArea.addEventListener('pointerdown', show);
  touchArea.addEventListener('pointermove', (event) => {
    if (event.buttons || event.pointerType === 'mouse') show(event);
  });
  touchArea.addEventListener('pointerleave', () => {
    setTimeout(() => {
      tooltip.innerHTML = '';
    }, TOOLTIP_MS);
  });
}
