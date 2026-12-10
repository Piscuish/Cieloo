import { describe, expect, it } from 'vitest';
import { runLifecycle } from '../../../core/testing';
import def from '..';

describe('08-muelle', () => {
  it('cumple el contrato y limpia todo al desmontar', async () => {
    const f = await runLifecycle(def, def.devState ?? {}, 4);
    expect(def.id).toBe('08-muelle');
    expect(f.ticker.size).toBe(0);
    expect(f.bag.size).toBe(0);
    expect(document.querySelectorAll('section').length).toBe(0);
  });
});
