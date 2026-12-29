/** Diario del peso: `state.weights` è una lista di { d: data, kg }, una pesata al giorno. */
import { state } from '../state.js';
import { byKey } from '../utils/objects.js';

export const weighIns = () => state.weights.slice().sort(byKey('d'));

/** `previousDate` è la data di prima, quando si corregge una pesata esistente. */
export function saveWeighIn(date, kg, previousDate) {
  state.weights = state.weights.filter(({ d }) => d !== date && d !== previousDate);
  state.weights.push({ d: date, kg: Math.round(kg * 10) / 10 });
}

export function deleteWeighIn(date) {
  state.weights = state.weights.filter(({ d }) => d !== date);
}

/** Le pesate nel formato comune con YOLK: `{ days: { data: kg }, goal }`. */
export const sharedWeights = () => ({
  days: Object.fromEntries(state.weights.map(({ d, kg }) => [d, kg])),
  goal: state.wgoal,
});

export function applySharedWeights({ days, goal }) {
  state.weights = Object.entries(days).map(([d, kg]) => ({ d, kg }));
  if (goal) state.wgoal = goal;
}

export const isValidWeight = (kg) => kg >= 20 && kg <= 400;
