import { describe, expect, it, vi } from 'vitest';
import { fakeContext, runLifecycle } from '../../../core/testing';
import def from '..';

describe('04-pregunta', () => {
  it('cumple el contrato y limpia todo', async () => {
    const f = await runLifecycle(def);
    expect(f.ticker.size).toBe(0);
  });

  it('nunca infiere respuesta: sin clic no hay ruta', async () => {
    vi.useFakeTimers();
    const f = fakeContext('04-pregunta');
    const m = def.create();
    await m.mount(f.ctx);
    m.enter();
    f.step(10);
    // tocar fuera de los botones no elige nada
    f.ctx.root.click();
    vi.advanceTimersByTime(5000);
    expect(f.results).toEqual([]);
    const labels = [...f.ctx.root.querySelectorAll('button')].map((b) => b.textContent);
    expect(labels).toEqual(['Siii ♡', 'Obvio siii ♡', 'Prefiero hablarlo contigo']);
    expect(f.ctx.root.querySelector('h1')?.textContent).toBe('Cielo, ¿te gustaría ser mi novia?');
    m.dispose();
    f.dispose();
    vi.useRealTimers();
  });

  for (const [label, route, transition] of [
    ['Siii ♡', 'afirmativa', 'crossfade'],
    ['Obvio siii ♡', 'afirmativa', 'crossfade'],
  ] as const) {
    it(`«${label}» elige la ruta ${route}`, async () => {
      vi.useFakeTimers();
      const f = fakeContext('04-pregunta');
      const m = def.create();
      await m.mount(f.ctx);
      m.enter();
      const b = [...f.ctx.root.querySelectorAll('button')].find((x) => x.textContent === label)!;
      b.click();
      b.click(); // doble clic no duplica
      vi.advanceTimersByTime(2000);
      expect(f.results).toEqual([{ route, transition }]);
      m.dispose();
      f.dispose();
      vi.useRealTimers();
    });
  }

  it('«Prefiero hablarlo contigo» está visible pero al pulsarlo no pasa nada', async () => {
    vi.useFakeTimers();
    const f = fakeContext('04-pregunta');
    const m = def.create();
    await m.mount(f.ctx);
    m.enter();
    const b = [...f.ctx.root.querySelectorAll('button')].find((x) => x.textContent === 'Prefiero hablarlo contigo')!;
    b.click();
    b.click();
    vi.advanceTimersByTime(5000);
    f.step(3);
    expect(f.results).toEqual([]);
    expect(b.hidden).toBe(false);
    // las otras respuestas siguen disponibles
    const yes = [...f.ctx.root.querySelectorAll('button')].find((x) => x.textContent === 'Siii ♡')!;
    expect(yes.disabled).toBe(false);
    yes.click();
    vi.advanceTimersByTime(2000);
    expect(f.results).toEqual([{ route: 'afirmativa', transition: 'crossfade' }]);
    m.dispose();
    f.dispose();
    vi.useRealTimers();
  });
});
