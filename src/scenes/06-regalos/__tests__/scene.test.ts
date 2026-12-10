import { describe, expect, it } from 'vitest';
import { config } from '../../../config';
import { fakeContext, runLifecycle } from '../../../core/testing';
import { GIFT_IDS } from '../../../core/types';
import def from '..';

describe('06-regalos', () => {
  it('cumple el contrato y limpia todo', async () => {
    const f = await runLifecycle(def, { route: 'afirmativa' });
    expect(f.ticker.size).toBe(0);
    expect(f.bag.size).toBe(0);
  });

  it('presenta los regalos solos, abre la carta y no se cierra sola', async () => {
    const f = fakeContext('06-regalos', { route: 'afirmativa' });
    const m = def.create();
    await m.mount(f.ctx);
    m.enter();
    // sin ningún clic: salen los cuatro regalos y la carta pasa a primer plano
    f.step(14);
    expect([...f.ctx.state().giftsOpened].sort()).toEqual([...GIFT_IDS].sort());
    const article = f.ctx.root.querySelector('article')!;
    expect(article).not.toBeNull();
    // texto literal y completo de la carta, en orden
    const c = config.texts.carta;
    const ps = [...article.querySelectorAll('p')].map((p) => p.textContent);
    expect(article.querySelector('h2')?.textContent).toBe(c.encabezado);
    expect(ps).toEqual([...c.parrafos, c.firma]);
    // «Continuar» aparece; la escena no termina por sí sola
    f.step(10);
    const cont = [...f.ctx.root.querySelectorAll('button')].find((b) => b.textContent === 'Continuar')!;
    expect(cont.hidden).toBe(false);
    expect(f.results).toEqual([]);
    cont.click();
    expect(f.results).toHaveLength(1);
    m.dispose();
    f.dispose();
  });
});
