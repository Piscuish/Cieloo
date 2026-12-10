/**
 * Regalo · flores
 * Al salir de la caja crecen tres tallos y florecen por turnos una rosa rosada, una
 * peonía y un tulipán (formas y tonos distinguibles); después se juntan en un ramo
 * con papel crema y lazo rosa. La entrega a Cielo la anima la escena 06.
 */
import { clamp, ease, lerp, ramp } from '../../../core/engine/math';
import { SpriteSheet, type SheetMeta } from '../../../core/engine/sprites';
import type { GiftPiece } from '../gift-view';
import png from './assets/flores.png';
import meta from './assets/flores.json';

const KINDS = [
  { key: 'rose', dx: -8, t0: 0.15 },
  { key: 'peony', dx: 0, t0: 0.55 },
  { key: 'tulip', dx: 8, t0: 0.95 },
] as const;
/** Segundos hasta que el ramo está formado. */
export const FLORES_LISTO = 2.4;

export function createFlores(): GiftPiece & { sheet(): SpriteSheet } {
  let sheet!: SpriteSheet;
  return {
    id: 'flores',
    assets: [png],
    sfx: 'florecer',
    sheet: () => sheet,
    load(ctx) {
      sheet = new SpriteSheet(ctx.assets.get(png), meta as unknown as SheetMeta);
    },
    draw(g, x, y, _t, age) {
      const gather = ramp(age, 1.8, FLORES_LISTO, ease.inOutCubic);
      if (gather >= 1) {
        sheet.draw(g, 'bouquet_s', x, y);
        return;
      }
      for (const k of KINDS) {
        const grow = ramp(age, k.t0 - 0.15, k.t0 + 0.25, ease.outQuad);
        if (grow <= 0) continue;
        const fx = lerp(x + k.dx, x, gather);
        // tallo que crece desde la base
        const stem = sheet.rect('stem.r');
        const h = Math.max(1, Math.round(stem.h * grow * (1 - gather)));
        g.drawImage(sheet.image, stem.x, stem.y + stem.h - h, stem.w, h, Math.round(fx - stem.ax), y - h, stem.w, h);
        const stage = Math.round(clamp(ramp(age, k.t0, k.t0 + 0.7) * 4, 0, 4));
        sheet.draw(g, `${k.key}.${stage}`, fx, lerp(y - stem.h * grow, y - 12, gather), { alpha: 1 - gather * 0.6 });
      }
      if (gather > 0) sheet.draw(g, 'bouquet_s', x, y, { alpha: gather });
    },
  };
}
