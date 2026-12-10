import { describe, expect, it } from 'vitest';
import { runLifecycle } from '../../../core/testing';
import def from '..';

describe('07-farolillos', () => {
  it('cumple el contrato y limpia todo al desmontar', async () => {
    const f = await runLifecycle(def, def.devState ?? {}, 4);
    expect(def.id).toBe('07-farolillos');
    expect(f.ticker.size).toBe(0);
    expect(f.bag.size).toBe(0);
    expect(document.querySelectorAll('section').length).toBe(0);
  });
});
