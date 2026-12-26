/** Trazioni di fila: `state.pull` è una lista di { d: data, n: numero }, una al giorno. */
import { state } from '../state.js';
import { byKey } from '../utils/objects.js';

export const PULL_UPS_GOAL = 'trazioni';

export const pullUpRecords = () => state.pull.slice().sort(byKey('d'));

export function savePullUps(date, count, previousDate) {
  state.pull = state.pull.filter(({ d }) => d !== date && d !== previousDate);
  state.pull.push({ d: date, n: count });
}

export function deletePullUps(date) {
  state.pull = state.pull.filter(({ d }) => d !== date);
}
