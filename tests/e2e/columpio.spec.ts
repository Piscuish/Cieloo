/**
 * Final 07-columpio como «fondo de pantalla» de larga duración:
 * sin cierre ni botones, ritmo de fotogramas estable y sin crecimiento de memoria ni de DOM.
 */
import { expect, test } from '@playwright/test';
import { trackErrors, waitScene } from './helpers';

test.use({ launchOptions: { args: ['--autoplay-policy=no-user-gesture-required', '--js-flags=--expose-gc'] } });

test('el columpio se mantiene estable durante minutos (memoria, DOM y fotogramas)', async ({ page }) => {
  test.setTimeout(240_000);
  const errors = trackErrors(page);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/?scene=07-columpio&route=afirmativa&nopanel&motion=full');
  await waitScene(page, '07-columpio');
  await page.waitForTimeout(8000);
  const sample = () =>
    page.evaluate(async () => {
      (window as unknown as { gc?: () => void }).gc?.();
      const heap = (performance as unknown as { memory?: { usedJSHeapSize: number } }).memory?.usedJSHeapSize ?? 0;
      const frames = await new Promise<number[]>((res) => {
        const ts: number[] = [];
        const tick = (t: number) => {
          ts.push(t);
          if (ts.length < 181) requestAnimationFrame(tick);
          else res(ts);
        };
        requestAnimationFrame(tick);
      });
      const d = frames.slice(1).map((t, i) => t - frames[i]);
      d.sort((a, b) => a - b);
      return { heap, nodes: document.getElementsByTagName('*').length, median: d[Math.floor(d.length / 2)], p95: d[Math.floor(d.length * 0.95)] };
    });
  const a = await sample();
  await page.waitForTimeout(150_000);
  const b = await sample();
  console.log('columpio', JSON.stringify({ a, b }));
  expect(await page.evaluate(() => document.documentElement.dataset.scene)).toBe('07-columpio');
  expect(b.nodes).toBe(a.nodes);
  expect(b.heap - a.heap).toBeLessThan(3 * 1024 * 1024);
  expect(b.median).toBeLessThan(20);
  expect(errors).toEqual([]);
});
