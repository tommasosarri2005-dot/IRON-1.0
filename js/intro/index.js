/**
 * L'animazione di apertura: dal disco dell'icona si passa all'uomo che fa uno squat,
 * appoggia il bilanciere, prende il telefono e si entra nell'app dal suo schermo.
 * Dentro il telefono c'è la pagina vera, rimpicciolita.
 */
import { drawLifter, drawPhone, drawPlate, phoneSize } from './figure.js';
import { mix } from './geometry.js';
import { DURATION, PHONE, PLATE_RADIUS, sceneAt } from './timeline.js';

const SCENE_WIDTH = 146;
const SCENE_CENTER = { x: 7, y: -88 };
const LOGO_WIDTH_RATIO = 0.46;
const SCREEN_CORNER_RATIO = 0.15;

function drawBackground(context, width, height) {
  const gradient = context.createLinearGradient(0, 0, width * 0.7, height);
  gradient.addColorStop(0, '#D6FF4A');
  gradient.addColorStop(1, '#AEE019');
  context.fillStyle = gradient;
  context.fillRect(0, 0, width, height);
}

/** Inquadratura: { x, y } al centro dello schermo e pixel per centimetro. */
function cameraAt(scene, width, height) {
  const wide = Math.min(width / SCENE_WIDTH, height / 260);
  const close = (width * LOGO_WIDTH_RATIO) / (PLATE_RADIUS * 2);
  if (!scene.zoom) {
    return {
      x: mix(scene.bar.x, SCENE_CENTER.x, scene.pullBack),
      y: mix(scene.bar.y, SCENE_CENTER.y, scene.pullBack),
      scale: close * (wide / close) ** scene.pullBack,
    };
  }
  const inside = width / PHONE.width;
  const scale = wide * (inside / wide) ** scene.zoom;
  // Il telefono si avvicina al centro in proporzione all'ingrandimento.
  const remaining = (1 / scale - 1 / inside) / (1 / wide - 1 / inside);
  return {
    x: mix(scene.phone.x, SCENE_CENTER.x, remaining),
    y: mix(scene.phone.y, SCENE_CENTER.y, remaining),
    scale,
  };
}

export function createIntro(canvas, page, plate) {
  const context = canvas.getContext('2d');
  const density = Math.min(3, devicePixelRatio || 1);
  // La scena appare tutta insieme: disegnata a parte, non si vedono le forme una sotto l'altra.
  const layer = document.createElement('canvas');
  const layerContext = layer.getContext('2d');
  const width = canvas.clientWidth;
  const height = canvas.clientHeight;
  canvas.width = width * density;
  canvas.height = height * density;
  layer.width = canvas.width;
  layer.height = canvas.height;

  /** Mette la pagina vera dentro lo schermo del telefono. */
  const placePage = (scene, camera) => {
    if (!scene.phone) {
      page.style.visibility = 'hidden';
      return;
    }
    const { screenWidth } = phoneSize(scene.turn, height / width);
    const scaleY = (PHONE.width * camera.scale) / width;
    const scaleX = (screenWidth * camera.scale) / width;
    const x = (scene.phone.x - camera.x) * camera.scale;
    const y = (scene.phone.y - camera.y) * camera.scale;
    const tilt = scene.phone.tilt * (1 - scene.turn);
    page.style.visibility = scaleX > 0.002 ? 'visible' : 'hidden';
    page.style.transform = `translate(${x}px,${y}px) rotate(${tilt}deg) scale(${scaleX},${scaleY})`;
    page.style.borderRadius = `${width * SCREEN_CORNER_RATIO}px`;
  };

  const aim = (target, camera) => {
    target.setTransform(density, 0, 0, density, 0, 0);
    target.translate(width / 2, height / 2);
    target.scale(camera.scale, camera.scale);
    target.translate(-camera.x, -camera.y);
  };

  const drawReveal = (scene, camera) => {
    layerContext.setTransform(1, 0, 0, 1, 0, 0);
    layerContext.clearRect(0, 0, layer.width, layer.height);
    aim(layerContext, camera);
    drawLifter(layerContext, scene)();
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.globalAlpha = scene.reveal;
    context.drawImage(layer, 0, 0);
    context.globalAlpha = 1;
    aim(context, camera);
    drawPlate(context, scene.bar, plate);
  };

  const drawScene = (scene) => {
    const drawNearArm = drawLifter(context, scene);
    if (!scene.isArmFree) drawNearArm();
    drawPlate(context, scene.bar, plate);
    if (scene.isArmFree) drawNearArm();
    if (scene.phone) drawPhone(context, scene.phone, scene.turn, height / width);
  };

  return {
    duration: DURATION,
    draw(time) {
      const scene = sceneAt(time);
      const camera = cameraAt(scene, width, height);
      context.setTransform(density, 0, 0, density, 0, 0);
      drawBackground(context, width, height);
      aim(context, camera);
      if (scene.reveal < 1) drawReveal(scene, camera);
      else drawScene(scene);
      placePage(scene, camera);
    },
  };
}
