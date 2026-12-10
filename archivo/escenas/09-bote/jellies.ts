/** Medusas bioluminiscentes a varias profundidades (lejanas: pequeñas y tenues). */
import { glow } from '../../core/engine/draw';
import { rng } from '../../core/engine/math';
import type { SpriteSheet } from '../../core/engine/sprites';

export interface Jelly {
  x: number;
  depth: number; // 0 superficie lejana … 1 cerca y profunda
  y: number;
  ph: number;
  speed: number;
  size: 's' | 'm' | 'l';
}

export function makeJellies(count: number, seed = 42): Jelly[] {
  const r = rng(seed);
  return Array.from({ length: count }, () => {
    const depth = r();
    return {
      x: r() * 1000,
      depth,
      y: 0,
      ph: r() * 10,
      speed: 0.6 + r() * 0.8,
      size: depth < 0.35 ? 's' : depth < 0.72 ? 'm' : 'l',
    };
  });
}

/**
 * Dibuja en coordenadas de pantalla. `waterY` = línea del agua en pantalla;
 * `travel` = avance del bote (las medusas quedan atrás); `z` = zoom.
 */
export function drawJellies(
  g: CanvasRenderingContext2D,
  sheet: SpriteSheet,
  list: Jelly[],
  viewW: number,
  viewH: number,
  waterY: number,
  travel: number,
  t: number,
  z: number,
  still: boolean,
): void {
  const span = viewW + 80;
  for (const j of [...list].sort((a, b) => a.depth - b.depth)) {
    const px = 0.35 + j.depth * 0.9;
    const x = ((((j.x - travel * px) * Math.max(1, z * 0.6)) % span) + span) % span - 40;
    const bob = still ? 0 : Math.sin(t * j.speed + j.ph) * (3 + j.depth * 4);
    const y = waterY + 10 + j.depth * Math.max(30, viewH - waterY - 26) + bob;
    if (y > viewH + 20) continue;
    const pulse = still ? 0 : Math.floor((t * (1.6 + j.speed) + j.ph) % 4);
    const a = 0.35 + j.depth * 0.6;
    const r = j.size === 'l' ? 20 : j.size === 'm' ? 13 : 8;
    glow(g, x, y, r * (1 + 0.15 * Math.sin(t * 2 + j.ph)), 'rgba(80,200,255,0.55)', a);
    g.globalAlpha = a;
    sheet.draw(g, `jelly.${j.size}.${pulse}`, Math.round(x), Math.round(y));
    g.globalAlpha = 1;
  }
}
