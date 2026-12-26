import { prefersReducedMotion } from './dom.js';

const PIECES = 140;
const DURATION_S = 3.3;
const FADE_S = 3.2;
const GRAVITY = 0.45;
const AIR_DRAG = 0.99;

const spread = (amount) => (Math.random() - 0.5) * amount;

const createPiece = (width, height, scale, colors) => ({
  x: width / 2 + spread(width * 0.3),
  y: height * 0.32,
  speedX: spread(16) * scale,
  speedY: (-Math.random() * 16 - 6) * scale,
  angle: Math.random() * Math.PI,
  spin: spread(0.3),
  width: (6 + Math.random() * 7) * scale,
  height: (10 + Math.random() * 10) * scale,
  color: colors[Math.floor(Math.random() * colors.length)],
});

export function throwConfetti(canvas, color) {
  if (prefersReducedMotion()) return;
  const context = canvas.getContext('2d');
  const scale = devicePixelRatio || 1;
  const width = (canvas.width = innerWidth * scale);
  const height = (canvas.height = innerHeight * scale);
  const colors = [color, '#0A0A0B', '#FFFFFF', color];
  const pieces = Array.from({ length: PIECES }, () => createPiece(width, height, scale, colors));
  const startTime = performance.now();

  const drawPiece = (piece, opacity) => {
    piece.speedY += GRAVITY * scale;
    piece.speedX *= AIR_DRAG;
    piece.x += piece.speedX;
    piece.y += piece.speedY;
    piece.angle += piece.spin;
    const visibleHeight = piece.height * Math.abs(Math.cos(piece.angle * 2));
    context.save();
    context.globalAlpha = opacity;
    context.translate(piece.x, piece.y);
    context.rotate(piece.angle);
    context.fillStyle = piece.color;
    context.fillRect(-piece.width / 2, -piece.height / 2, piece.width, visibleHeight);
    context.restore();
  };

  const drawFrame = (now) => {
    const age = (now - startTime) / 1000;
    context.clearRect(0, 0, width, height);
    if (age >= DURATION_S || !canvas.isConnected) return;
    pieces.forEach((piece) => drawPiece(piece, Math.max(0, 1 - age / FADE_S)));
    requestAnimationFrame(drawFrame);
  };
  requestAnimationFrame(drawFrame);
}
