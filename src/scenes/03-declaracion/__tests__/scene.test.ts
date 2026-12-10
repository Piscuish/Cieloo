import { describe, expect, it } from 'vitest';
import { runLifecycle } from '../../../core/testing';
import def from '..';

describe('03-declaracion', () => {
  it('cumple el contrato y limpia todo al desmontar', async () => {
    const f = await runLifecycle(def, def.devState ?? {}, 4);
    expect(def.id).toBe('03-declaracion');
    expect(f.ticker.size).toBe(0);
    expect(f.bag.size).toBe(0);
    expect(document.querySelectorAll('section').length).toBe(0);
  });
});

import { fakeContext } from '../../../core/testing';
import { config } from '../../../config';
describe('03 fragmentos', () => {
  it('muestra el texto literal completo en orden y termina tras el último', async () => {
    const f = fakeContext('03-declaracion');
    const m = def.create();
    await m.mount(f.ctx);
    m.enter();
    const frags = config.texts.declaracion.fragmentos;
    const next = [...f.ctx.root.querySelectorAll('button')].find((b) => b.textContent === 'Siguiente')!;
    for (let i = 0; i < frags.length; i++) {
      f.step(8);
      expect(f.ctx.root.textContent).toContain(frags[i].text);
      next.click();
    }
    expect(f.results).toHaveLength(1);
    m.dispose();
    f.dispose();
  });
});
