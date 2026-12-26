/** Il suono di fine recupero. iOS lo permette solo se il primo avvio parte da un tocco. */
import { state } from '../state.js';

const NOTES = [
  { delay: 0, frequency: 880 },
  { delay: 0.18, frequency: 880 },
  { delay: 0.36, frequency: 1320 },
];
let audio;

function getAudio() {
  audio = audio || new (window.AudioContext || window.webkitAudioContext)();
  return audio;
}

export function unlockAudio() {
  if (!state.set.sound) return;
  try {
    getAudio().resume();
  } catch {
    // Senza audio l'app funziona lo stesso.
  }
}

function playNote({ delay, frequency }) {
  const oscillator = audio.createOscillator();
  const gain = audio.createGain();
  const start = audio.currentTime + delay;
  oscillator.frequency.value = frequency;
  oscillator.connect(gain);
  gain.connect(audio.destination);
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(0.4, start + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.15);
  oscillator.start(start);
  oscillator.stop(start + 0.16);
}

export function beep() {
  if (!state.set.sound) return;
  try {
    getAudio();
    NOTES.forEach(playNote);
  } catch {
    // Senza audio l'app funziona lo stesso.
  }
}
