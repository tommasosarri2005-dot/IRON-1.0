/** Disegna l'uomo, il bilanciere, il rack e il telefono. */
import { add, mixPoint, pointAt } from './geometry.js';
import { PHONE, PLATE_RADIUS, RACK_BAR } from './timeline.js';

const COLOR = {
  skin: ['#E3A97F', '#B9774F'],
  shirt: ['#3A3D45', '#15161A'],
  shorts: ['#5B606B', '#30333B'],
  sock: ['#FFFFFF', '#C9CCD2'],
  hair: '#2A1B14',
  shoe: ['#FFFFFF', '#D3D6DC'],
  sole: '#17181C',
  steel: ['#4B4F58', '#1C1E23'],
};

/** Braccio e gamba dall'altra parte: gli stessi colori, in ombra. */
const FAR_COLOR = {
  skin: ['#B27F5B', '#8C5A3B'],
  shirt: ['#26282E', '#0E0F12'],
  shorts: ['#3D414A', '#22242A'],
  sock: ['#C3C7CE', '#9DA1A9'],
  shoe: ['#C9CDD4', '#A2A6AE'],
  sole: '#0E0F12',
};

/** Sfumatura di traverso rispetto al segmento: dà volume a braccia e gambe. */
function shade(context, a, b, width, [light, dark]) {
  const length = Math.hypot(b.x - a.x, b.y - a.y) || 1;
  const nx = (-(b.y - a.y) / length) * width;
  const ny = ((b.x - a.x) / length) * width;
  const gradient = context.createLinearGradient(a.x - nx, a.y - ny, a.x + nx, a.y + ny);
  gradient.addColorStop(0, light);
  gradient.addColorStop(1, dark);
  return gradient;
}

/** Un segmento arrotondato, più largo da una parte. */
function limb(context, a, b, startRadius, endRadius, colors) {
  const angle = Math.atan2(b.y - a.y, b.x - a.x);
  const distance = Math.hypot(b.x - a.x, b.y - a.y) || 0.01;
  const slope = Math.acos(Math.min(1, Math.max(-1, (startRadius - endRadius) / distance)));
  context.fillStyle = shade(context, a, b, Math.max(startRadius, endRadius), colors);
  context.beginPath();
  context.arc(a.x, a.y, startRadius, angle + slope, angle - slope + Math.PI * 2);
  context.arc(b.x, b.y, endRadius, angle - slope, angle + slope);
  context.closePath();
  context.fill();
}

function drawShoe(context, ankle, palette) {
  context.save();
  context.translate(ankle.x, ankle.y);
  context.rotate(Math.min(0.5, Math.max(0, (-8 - ankle.y) * 0.05)));
  context.fillStyle = palette.sole;
  context.beginPath();
  context.roundRect(-7.5, 5.4, 25, 2.8, 1.4);
  context.fill();
  const upper = context.createLinearGradient(0, -5, 0, 6);
  upper.addColorStop(0, palette.shoe[0]);
  upper.addColorStop(1, palette.shoe[1]);
  context.fillStyle = upper;
  context.beginPath();
  context.moveTo(-6.8, 5.8);
  context.bezierCurveTo(-8.2, 0, -6.5, -4.6, -5, -5);
  context.lineTo(4.6, -4.6);
  context.bezierCurveTo(7, -1, 15.6, -0.4, 17, 5.8);
  context.closePath();
  context.fill();
  context.restore();
}

function drawLeg(context, { hip, knee, ankle }, palette = COLOR) {
  limb(context, knee, ankle, 6.4, 3.9, palette.skin);
  const calf = mixPoint(knee, ankle, 0.32);
  limb(context, calf, mixPoint(knee, ankle, 0.75), 6.3, 4.2, palette.skin);
  limb(context, mixPoint(knee, ankle, 0.76), ankle, 4.6, 4.4, palette.sock);
  drawShoe(context, ankle, palette);
  limb(context, hip, knee, 9.6, 6.6, palette.skin);
  limb(context, hip, mixPoint(hip, knee, 0.66), 10.8, 9.2, palette.shorts);
}

function drawArm(context, { shoulder, elbow, hand }, palette = COLOR) {
  limb(context, elbow, hand, 4.4, 2.9, palette.skin);
  limb(context, shoulder, elbow, 5.6, 4.2, palette.skin);
  limb(context, shoulder, mixPoint(shoulder, elbow, 0.52), 7, 6.3, palette.shirt);
  context.fillStyle = palette.skin[0];
  context.beginPath();
  context.arc(hand.x, hand.y, 3.9, 0, Math.PI * 2);
  context.fill();
}

function drawTorso(context, { hip, lean }) {
  context.save();
  context.translate(hip.x, hip.y);
  context.rotate((lean * Math.PI) / 180);
  const gradient = context.createLinearGradient(12, 0, -12, 0);
  gradient.addColorStop(0, COLOR.shirt[0]);
  gradient.addColorStop(1, COLOR.shirt[1]);
  context.fillStyle = gradient;
  context.beginPath();
  context.moveTo(-10, 3);
  context.bezierCurveTo(-8, -14, -13.5, -30, -11, -44);
  context.bezierCurveTo(-9.5, -53, -3, -55.5, 3, -54);
  context.bezierCurveTo(12, -52, 14, -42, 12.6, -33);
  context.bezierCurveTo(11.4, -22, 9, -14, 9.8, 3);
  context.closePath();
  context.fill();
  context.restore();
}

function drawHead(context, shoulder, lean, tilt) {
  const neck = pointAt(shoulder, lean + 8, 5);
  const center = pointAt(neck, lean * 0.45 + 14, 17);
  limb(context, neck, mixPoint(neck, center, 0.7), 5.6, 5, COLOR.skin);
  context.save();
  context.translate(center.x, center.y);
  context.rotate(((lean * 0.45 + tilt) * Math.PI) / 180);

  const face = context.createLinearGradient(9, 0, -9, 0);
  face.addColorStop(0, COLOR.skin[0]);
  face.addColorStop(1, COLOR.skin[1]);
  context.fillStyle = face;
  context.beginPath();
  context.moveTo(-8, -4);
  context.bezierCurveTo(-8, -14, 8.6, -14, 8.8, -4);
  context.bezierCurveTo(8.9, -2.6, 9.2, -1.6, 11, 1.2);
  context.bezierCurveTo(11.3, 2.2, 10, 2.5, 9, 2.7);
  context.bezierCurveTo(9.7, 5, 9.2, 6, 8.6, 6.8);
  context.bezierCurveTo(8.6, 11, 4, 11.6, 1, 10);
  context.bezierCurveTo(-5, 8, -8, 4, -8, -4);
  context.closePath();
  context.fill();

  context.fillStyle = COLOR.hair;
  context.beginPath();
  context.moveTo(-6.4, 5);
  context.bezierCurveTo(-11.6, -1, -11.4, -14.6, 0, -15);
  context.bezierCurveTo(7, -15.4, 11.4, -11.6, 9.4, -6.6);
  context.bezierCurveTo(6, -8.6, 3, -7.6, 1.4, -6.6);
  context.bezierCurveTo(0.6, -3, 0.4, -1, -0.8, 0);
  context.bezierCurveTo(-3, 0.4, -4, 2.6, -6.4, 5);
  context.closePath();
  context.fill();

  context.fillStyle = COLOR.skin[1];
  context.beginPath();
  context.ellipse(-1.6, 0.8, 1.7, 2.6, 0.2, 0, Math.PI * 2);
  context.fill();
  context.fillStyle = COLOR.hair;
  context.beginPath();
  context.ellipse(6.3, -1.4, 0.8, 1.1, 0, 0, Math.PI * 2);
  context.fill();
  context.beginPath();
  context.roundRect(4.4, -4.6, 4.2, 1.1, 0.5);
  context.fill();
  context.restore();
}

/** Il disco è quello dell'icona. */
export function drawPlate(context, { x, y }, plate) {
  context.save();
  context.shadowColor = 'rgba(30,40,0,.35)';
  context.shadowBlur = 14;
  context.shadowOffsetY = 6;
  context.drawImage(plate, x - PLATE_RADIUS, y - PLATE_RADIUS, PLATE_RADIUS * 2, PLATE_RADIUS * 2);
  context.restore();
}

function drawRack(context) {
  const x = RACK_BAR.x + 9;
  const steel = context.createLinearGradient(x - 3.5, 0, x + 3.5, 0);
  steel.addColorStop(0, COLOR.steel[0]);
  steel.addColorStop(1, COLOR.steel[1]);
  context.fillStyle = steel;
  context.beginPath();
  context.roundRect(x - 3.5, -186, 7, 186, 2);
  context.roundRect(x - 34, -5, 66, 5, 2);
  context.fill();
  context.fillStyle = 'rgba(198,244,50,.55)';
  for (let y = -174; y < -24; y += 12) {
    context.beginPath();
    context.arc(x, y, 1, 0, Math.PI * 2);
    context.fill();
  }
  // Il gancio dove si appoggia il bilanciere.
  context.fillStyle = COLOR.steel[1];
  context.beginPath();
  context.roundRect(RACK_BAR.x - 5, RACK_BAR.y + 1.6, 14, 4, 1.4);
  context.roundRect(RACK_BAR.x - 6, RACK_BAR.y - 5, 3, 10.6, 1.4);
  context.fill();
}

function drawFloor(context, scene) {
  const center = (scene.legs[0].ankle.x + scene.legs[1].ankle.x) / 2 + 4;
  const shadow = (x, width, opacity) => {
    context.save();
    context.translate(x, 0.8);
    context.scale(1, 0.09);
    const gradient = context.createRadialGradient(0, 0, 0, 0, 0, width);
    gradient.addColorStop(0, `rgba(40,54,0,${opacity})`);
    gradient.addColorStop(1, 'rgba(40,54,0,0)');
    context.fillStyle = gradient;
    context.beginPath();
    context.arc(0, 0, width, 0, Math.PI * 2);
    context.fill();
    context.restore();
  };
  shadow(center, 46, 0.55);
  shadow(RACK_BAR.x + 8, 44, 0.4);
}

/** Il telefono visto di taglio, finché non si gira verso chi guarda. */
export function phoneSize(turn, aspect) {
  const angle = (1 - turn) * (Math.PI / 2);
  return {
    screenWidth: PHONE.width * Math.cos(angle),
    sideWidth: PHONE.thickness * Math.sin(angle),
    height: PHONE.width * aspect,
  };
}

export function drawPhone(context, { x, y, tilt }, turn, aspect) {
  const { screenWidth, sideWidth, height } = phoneSize(turn, aspect);
  const border = 0.42;
  const width = screenWidth + sideWidth + border * 2;
  context.save();
  context.translate(x, y);
  context.rotate((tilt * (1 - turn) * Math.PI) / 180);
  context.fillStyle = '#7C818B';
  context.beginPath();
  context.roundRect(
    -width / 2,
    -height / 2 - border,
    width,
    height + border * 2,
    Math.min(width / 2, 1.7),
  );
  context.fill();
  context.fillStyle = '#0A0A0B';
  context.beginPath();
  context.roundRect(
    -screenWidth / 2 - 0.2,
    -height / 2 - 0.2,
    screenWidth + 0.4,
    height + 0.4,
    Math.min(screenWidth / 2, 1.5),
  );
  context.fill();
  context.restore();
}

/** Tutto tranne il disco e il telefono, dal più lontano al più vicino. */
export function drawLifter(context, scene) {
  const { shoulder, lean, headTilt, legs, nearArm, farArm } = scene;
  drawFloor(context, scene);
  drawRack(context);
  drawArm(context, farArm, FAR_COLOR);
  drawLeg(context, legs[1], FAR_COLOR);
  drawLeg(context, legs[0]);
  drawTorso(context, scene);
  drawHead(context, shoulder, lean, headTilt);
  return () => drawArm(context, { ...nearArm, shoulder: add(nearArm.shoulder, 0, 1) });
}
