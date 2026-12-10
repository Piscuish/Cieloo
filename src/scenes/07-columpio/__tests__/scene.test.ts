import { describe, expect, it } from 'vitest';
import { runLifecycle } from '../../../core/testing';
import { LEAF_HALF, layout, pivotY, ropeLength, ROPE_DX, SUN } from '../layout';
import { LOOPS } from '../scene';
import def from '..';

const sizes = [
  { w: 195, h: 422, scale: 2 }, // móvil vertical
  { w: 422, h: 195, scale: 2 }, // móvil horizontal
  { w: 384, h: 512, scale: 2 }, // tableta
  { w: 480, h: 300, scale: 3 }, // portátil
  { w: 640, h: 360, scale: 3 }, // escritorio 1920×1080
  { w: 854, h: 360, scale: 3 }, // panorámico
];

describe('07-columpio', () => {
  it('cumple el contrato, no termina sola y limpia todo al desmontar', async () => {
    const f = await runLifecycle(def, def.devState ?? {}, 120);
    expect(def.id).toBe('07-columpio');
    expect(f.results).toEqual([]);
    expect(f.ticker.size).toBe(0);
    expect(f.bag.size).toBe(0);
    expect(document.querySelectorAll('button').length).toBe(0);
  });

  it('composición: cuerdas sujetas a la rama, sol visible y pareja en la mitad inferior', () => {
    for (const v of sizes) {
      const l = layout(v);
      expect(ropeLength(l)).toBeGreaterThan(80);
      expect(l.branchY).toBeGreaterThanOrEqual(l.top + 16);
      // el sol queda por debajo de la rama y de la copa colgante, dentro de la vista
      expect(SUN.y - 11).toBeGreaterThan(l.branchY + 4);
      // la copa trasera (racimos de hasta 104 px de alto) no baja hasta el sol
      expect(SUN.y - 11).toBeGreaterThan(l.backLeafY + 6 + LEAF_HALF * 0.9);
      expect(SUN.y + 11).toBeLessThan(l.bottom);
      // la pareja (de la cabeza al asiento) cabe y queda en la mitad inferior
      const headTop = l.seatY - 56;
      expect(headTop - l.top).toBeGreaterThan(v.h * 0.45);
      expect(l.seatY + 12).toBeLessThanOrEqual(l.bottom);
      // ambas cuerdas se atan a la rama (por debajo de su ancla, nunca en el aire)
      for (const x of [-ROPE_DX, ROPE_DX]) expect(Math.abs(pivotY(l, x) - (l.branchY + 5))).toBeLessThanOrEqual(5);
      // el tronco se ve al menos en parte
      expect(l.trunkX + 14).toBeGreaterThan(l.left);
    }
  });

  it('bucles con duraciones distintas para que no coincidan', () => {
    const d = Object.values(LOOPS);
    expect(new Set(d).size).toBe(d.length);
  });
});
