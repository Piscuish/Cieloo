/** Utilidades de dibujo compartidas (luz, estrellas, texto de apoyo). */
import { rng } from './math';

/** Halo de luz suave aditivo. */
export function glow(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  color: string,
  alpha = 1,
): void {
  if (radius <= 0 || alpha <= 0) return;
  const g = ctx.createRadialGradient(x, y, 0, x, y, radius);
  g.addColorStop(0, color);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  const prev = ctx.globalCompositeOperation;
  ctx.globalCompositeOperation = 'lighter';
  ctx.globalAlpha = alpha;
  ctx.fillStyle = g;
  ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = prev;
}

/** Halo escalonado (anillos discretos) para un aspecto más pixelado. */
export function pixelGlow(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  color: string,
  alpha = 1,
  steps = 4,
): void {
  const prev = ctx.globalCompositeOperation;
  ctx.globalCompositeOperation = 'lighter';
  ctx.fillStyle = color;
  for (let i = steps; i >= 1; i--) {
    const r = Math.round((radius * i) / steps);
    ctx.globalAlpha = (alpha * (steps - i + 1)) / (steps * 2.4);
    ctx.beginPath();
    ctx.arc(Math.round(x), Math.round(y), r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = prev;
}

export interface Star {
  x: number;
  y: number;
  b: number;
  tw: number;
  big: boolean;
  hue: string;
}

/** Campo de estrellas determinista en un rectángulo de mundo. */
export function makeStars(seed: number, w: number, h: number, count: number, x0 = 0, y0 = 0): Star[] {
  const r = rng(seed);
  const hues = ['#ffffff', '#cfe9ff', '#ffe9c4', '#f9d6ff', '#b8ecff'];
  return Array.from({ length: count }, () => ({
    x: x0 + Math.floor(r() * w),
    y: y0 + Math.floor(Math.pow(r(), 1.35) * h),
    b: 0.35 + r() * 0.65,
    tw: r() * Math.PI * 2,
    big: r() < 0.07,
    hue: hues[Math.floor(r() * hues.length)],
  }));
}

export function drawStars(ctx: CanvasRenderingContext2D, stars: Star[], time: number, alpha = 1, still = false): void {
  for (const s of stars) {
    const tw = still ? 0.85 : 0.65 + 0.35 * Math.sin(time * (1.2 + s.b) + s.tw);
    ctx.globalAlpha = Math.max(0, Math.min(1, s.b * tw * alpha));
    ctx.fillStyle = s.hue;
    ctx.fillRect(s.x, s.y, 1, 1);
    if (s.big) {
      ctx.globalAlpha *= 0.55;
      ctx.fillRect(s.x - 1, s.y, 1, 1);
      ctx.fillRect(s.x + 1, s.y, 1, 1);
      ctx.fillRect(s.x, s.y - 1, 1, 1);
      ctx.fillRect(s.x, s.y + 1, 1, 1);
    }
  }
  ctx.globalAlpha = 1;
}

/** Estrella fugaz: cabeza brillante con estela de píxeles. */
export function drawShootingStar(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  dx: number,
  dy: number,
  length: number,
  alpha = 1,
  head = '#ffffff',
  tail = '#6FD6FF',
): void {
  const len = Math.hypot(dx, dy) || 1;
  const ux = dx / len;
  const uy = dy / len;
  for (let i = length; i >= 0; i--) {
    const k = 1 - i / length;
    ctx.globalAlpha = alpha * k * k;
    ctx.fillStyle = i < 3 ? head : tail;
    ctx.fillRect(Math.round(x - ux * i), Math.round(y - uy * i), 1, 1);
  }
  ctx.globalAlpha = alpha;
  ctx.fillStyle = head;
  ctx.fillRect(Math.round(x) - 1, Math.round(y), 3, 1);
  ctx.fillRect(Math.round(x), Math.round(y) - 1, 1, 3);
  ctx.globalAlpha = 1;
  glow(ctx, x, y, 10, 'rgba(150,220,255,0.8)', alpha * 0.8);
}

/** Relleno de degradado vertical por bandas (aspecto pixel art). */
export function bandGradient(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  colors: string[],
): void {
  const n = colors.length;
  for (let i = 0; i < n; i++) {
    const y0 = Math.round(y + (h * i) / n);
    const y1 = Math.round(y + (h * (i + 1)) / n);
    ctx.fillStyle = colors[i];
    ctx.fillRect(x, y0, w, y1 - y0);
  }
}
