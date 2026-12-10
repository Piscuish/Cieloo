import { describe, expect, it } from 'vitest';
import { runLifecycle } from '../../../core/testing';
import def from '..';

describe('01-bienvenida', () => {
  it('cumple el contrato y limpia todo al desmontar', async () => {
    const f = await runLifecycle(def, def.devState ?? {}, 4);
    expect(def.id).toBe('01-bienvenida');
    expect(f.ticker.size).toBe(0);
    expect(f.bag.size).toBe(0);
    expect(document.querySelectorAll('section').length).toBe(0);
  });
});

import { fakeContext } from '../../../core/testing';
describe('01 interacción', () => {
  it('no arranca la música hasta tocar el corazón', async () => {
    const f = fakeContext('01-bienvenida');
    const m = def.create();
    await m.mount(f.ctx);
    m.enter();
    f.step(3);
    expect(f.audio.currentMusic).toBeNull();
    (f.ctx.root.querySelector('button') as HTMLButtonElement).click();
    await Promise.resolve();
    await Promise.resolve();
    expect(f.audio.currentMusic).toBe('jardin');
    f.step(5.2);
    expect(f.results.length).toBe(1);
    m.dispose();
    f.dispose();
  });
});
