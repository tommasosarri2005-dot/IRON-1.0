/**
 * Cosa succede in ogni istante. Le misure sono in centimetri: il pavimento è y = 0,
 * l'alto è negativo e l'uomo guarda verso destra.
 */
import { add, joint, mix, mixPoint, phase, pointAt } from './geometry.js';

export const DURATION = 5.8;
export const PLATE_RADIUS = 20;
export const PHONE = { width: 9.6, thickness: 1.1 };

const SHIN = 43;
const THIGH = 44;
const TORSO = 49;
const UPPER_ARM = 28;
const FOREARM = 25;
const ANKLE_HEIGHT = 8;
const STANDING_HIP = -94;
const STEP = 30;
const STEP_BACK = 54;

/** Il bilanciere sta dietro il collo, un po' sopra le spalle. */
const barOnBack = (shoulder, lean) => pointAt(pointAt(shoulder, lean, 1), lean - 90, 7);

const standingShoulder = pointAt({ x: 0, y: STANDING_HIP }, 5, TORSO);
const STANDING_BAR = barOnBack(standingShoulder, 5);
const HOME_X = -STANDING_BAR.x;
export const RACK_BAR = { x: STEP, y: STANDING_BAR.y + 3.5 };

/** Un passo: il piede si alza, avanza e si posa. */
function stepFoot(progress, from, to) {
  return { x: mix(from, to, progress), y: -ANKLE_HEIGHT - Math.sin(progress * Math.PI) * 7 };
}

function feet(time) {
  const forward = [phase(time, 2.42, 2.76), phase(time, 2.62, 2.96)];
  const back = [phase(time, 3.3, 3.62), phase(time, 3.46, 3.8)];
  return forward.map((progress, index) => {
    const spread = index ? 5 : -5;
    if (!back[index]) return stepFoot(progress, spread, spread + STEP);
    return stepFoot(back[index], spread + STEP, spread + STEP - STEP_BACK);
  });
}

function body(time) {
  const squat = phase(time, 1.05, 1.68) - phase(time, 1.8, 2.36);
  const walk = phase(time, 2.42, 2.96);
  const rack = phase(time, 2.94, 3.14);
  const duck = phase(time, 3.12, 3.4) - phase(time, 3.5, 3.84);
  const back = phase(time, 3.3, 3.8);

  const lean = 5 + squat * 37 + rack * 1 + duck * 13 - back * 3;
  const hipY = STANDING_HIP + squat * 50 + rack * 3.5 - back * 3.5 + duck * 24;
  // Nello squat il bilanciere scende dritto: è il bacino che va indietro.
  const reach = barOnBack(pointAt({ x: 0, y: 0 }, lean, TORSO), lean).x;
  const balanced = mix(HOME_X, -reach, squat);
  const hip = { x: balanced + walk * STEP - back * STEP_BACK - duck * 4, y: hipY };
  const shoulder = pointAt(hip, lean, TORSO);
  return { lean, hip, shoulder, rack, back };
}

const isRacked = (time) => time >= 3.12;

/** Sul bilanciere il gomito punta in basso; poi si piega seguendo la mano. */
function arm(shoulder, hand, lean, release) {
  const gripping = pointAt(shoulder, lean + 194, 25);
  const free = joint(shoulder, hand, UPPER_ARM, FOREARM, 1);
  return { shoulder, elbow: mixPoint(gripping, free, release), hand };
}

/** La mano destra lascia il bilanciere, va in tasca e porta il telefono davanti al viso. */
function phoneHand(time, { shoulder, hip }, bar) {
  const pocket = add(hip, 5, 10);
  const reading = add(shoulder, 24, 5);
  const toPocket = phase(time, 3.3, 3.72);
  const toFace = phase(time, 3.84, 4.4);
  const down = mixPoint(bar, pocket, toPocket);
  const path = mixPoint(down, reading, toFace);
  return add(path, Math.sin(toFace * Math.PI) * 9, 0);
}

export function sceneAt(time) {
  const { lean, hip, shoulder } = body(time);
  const bar = isRacked(time) ? RACK_BAR : barOnBack(shoulder, lean);
  const legs = feet(time).map((ankle) => ({
    hip,
    knee: joint(hip, ankle, THIGH, SHIN, -1),
    ankle,
  }));
  const release = phase(time, 3.24, 3.62);
  const relaxed = add(hip, 3, 0);
  const nearHand = phoneHand(time, { shoulder, hip }, bar);
  const isHolding = time > 3.78;
  return {
    bar,
    lean,
    hip,
    shoulder,
    legs,
    nearArm: arm(shoulder, nearHand, lean, release),
    farArm: arm(shoulder, mixPoint(bar, relaxed, release), lean, release),
    isArmFree: time > 3.6,
    headTilt:
      phase(time, 3.95, 4.4) * 24 + (phase(time, 1.05, 1.68) - phase(time, 1.8, 2.36)) * -14,
    phone: isHolding
      ? { x: nearHand.x + 1.5, y: nearHand.y - 7, tilt: mix(-60, 22, phase(time, 3.84, 4.4)) }
      : null,
    /** 0 = solo il disco, come l'icona; 1 = tutta la scena. */
    reveal: phase(time, 0.45, 0.95),
    pullBack: phase(time, 0.35, 1.1),
    /** Il telefono si gira verso chi guarda e si entra nello schermo. */
    turn: phase(time, 4.4, 5.05),
    zoom: phase(time, 4.5, DURATION),
  };
}
