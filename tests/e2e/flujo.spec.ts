/**
 * Recorrido completo con teclado y ratón, sin errores de consola:
 *  - «Siii ♡» de principio a fin (carta automática y su lectura completa → final del columpio);
 *  - «Obvio siii ♡» hasta los regalos;
 *  - «Prefiero hablarlo contigo» está visible pero al pulsarlo no pasa nada.
 */
import { expect, test, type Page } from '@playwright/test';
import { trackErrors, waitScene } from './helpers';

const scene = (page: Page) => page.evaluate(() => document.documentElement.dataset.scene);

async function hastaPregunta(page: Page): Promise<void> {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/?nopanel');
  await waitScene(page, '01-bienvenida');
  await expect(page.getByRole('heading', { name: 'Hola, Cielo.' })).toBeVisible();
  await page.getByRole('button', { name: /Corazón rosa/ }).click();
  await waitScene(page, '02-introduccion');
  await page.getByRole('button', { name: 'Toca para continuar' }).click({ timeout: 20_000 });
  await waitScene(page, '03-declaracion');
  // 03: título y avance por teclado (Enter sobre «Siguiente»)
  for (let i = 0; i < 24; i++) {
    if ((await scene(page)) !== '03-declaracion') break;
    const btn = page.locator('[data-scene="03-declaracion"] button').filter({ hasText: /Siguiente|Continuar/ });
    await btn.focus();
    await page.keyboard.press('Enter');
    await page.waitForTimeout(250);
  }
  await waitScene(page, '04-pregunta');
  await expect(page.getByRole('heading', { name: 'Cielo, ¿te gustaría ser mi novia?' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Siii ♡', exact: true })).toBeVisible({ timeout: 5000 });
  await expect(page.getByRole('button', { name: 'Obvio siii ♡', exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Prefiero hablarlo contigo' })).toBeVisible();
  // sin elección explícita no se avanza
  await page.waitForTimeout(1500);
  expect(await scene(page)).toBe('04-pregunta');
}

async function celebracion(page: Page): Promise<void> {
  await waitScene(page, '05-celebracion');
  const s5 = page.locator('[data-scene="05-celebracion"]');
  await expect(s5.getByText('Me siento muy bien cuando estoy contigo, Cielo.')).toBeVisible({ timeout: 20_000 });
  for (let i = 0; i < 12; i++) {
    if ((await scene(page)) !== '05-celebracion') break;
    await s5.getByRole('button', { name: /Siguiente|Continuar/ }).click({ timeout: 2000 }).catch(() => undefined);
    await page.waitForTimeout(300);
  }
  await waitScene(page, '06-regalos');
}

test.describe('flujo completo', () => {
  test('«Siii ♡»: de principio a fin, con regalos automáticos, carta legible y final del columpio', async ({ page }) => {
    test.setTimeout(240_000);
    const errors = trackErrors(page);
    await hastaPregunta(page);
    await page.getByRole('button', { name: 'Siii ♡', exact: true }).click();
    await celebracion(page);
    const s6 = page.locator('[data-scene="06-regalos"]');
    // sin tocar nada: los regalos salen solos y la carta pasa a primer plano
    const carta = s6.getByRole('article', { name: 'Carta de Sergio para Cielo' });
    await expect(carta).toBeVisible({ timeout: 25_000 });
    await expect(carta.getByText('Para ti, Cielo. ♡')).toBeVisible({ timeout: 5000 });
    // legibilidad: el papel cabe en pantalla, letra ≥ 16 px y se puede leer hasta la firma
    const box = await carta.boundingBox();
    expect(box && box.x >= 0 && box.y >= 0 && box.x + box.width <= 390 && box.y + box.height <= 844).toBeTruthy();
    const fs = await carta.locator('p').nth(1).evaluate((p) => parseFloat(getComputedStyle(p).fontSize));
    expect(fs).toBeGreaterThanOrEqual(16);
    await carta.evaluate((el) => el.scrollTo(0, el.scrollHeight));
    await expect(carta.getByText('Con cariño, Sergio. ♡')).toBeInViewport({ timeout: 5000 });
    // no se cierra sola; «Continuar» aparece con discreción
    const cont = s6.getByRole('button', { name: 'Continuar' });
    await expect(cont).toBeVisible({ timeout: 10_000 });
    await page.waitForTimeout(4000);
    expect(await scene(page)).toBe('06-regalos');
    await expect(carta).toBeVisible();
    // «Continuar» no se mueve al pasar el ratón (antes saltaba media anchura) y está centrado
    await page.waitForTimeout(1300);
    const before = await cont.boundingBox();
    await cont.hover();
    await page.waitForTimeout(300);
    const after = await cont.boundingBox();
    expect(before && after && Math.abs(before.x - after.x) < 1).toBeTruthy();
    expect(before && Math.abs(before.x + before.width / 2 - 195) < 2).toBeTruthy();
    await cont.click();
    // directamente al final del columpio (sin farolillos, muelle ni bote)
    await waitScene(page, '07-columpio', 15_000);
    const fin = page.locator('[data-scene="07-columpio"]');
    await expect(fin.getByRole('heading', { name: 'Cielo y Sergio' })).toBeVisible({ timeout: 15_000 });
    await expect(fin.getByText('Estoy feliz de haberte conocido.', { exact: true })).toBeVisible({ timeout: 15_000 });
    // sin botones de continuar ni mensajes de fin; no termina ni vuelve al inicio
    await expect(page.locator('section[data-scene="07-columpio"]').getByRole('button')).toHaveCount(0);
    // de los controles globales solo queda el de audio
    await expect(page.getByRole('button', { name: 'Volver a empezar' })).toHaveCount(0);
    await expect(page.getByRole('button', { name: /Silenciar|Activar sonido/ })).toBeVisible();
    await page.waitForTimeout(12_000);
    expect(await scene(page)).toBe('07-columpio');
    const stored = await page.evaluate(() => JSON.stringify(localStorage));
    expect(stored).not.toMatch(/afirmativa|hablar/);
    expect(errors).toEqual([]);
  });

  test('«Obvio siii ♡» también continúa a la celebración y los regalos', async ({ page }) => {
    test.setTimeout(180_000);
    const errors = trackErrors(page);
    await hastaPregunta(page);
    await page.getByRole('button', { name: 'Obvio siii ♡', exact: true }).click();
    await celebracion(page);
    await expect(page.getByRole('article', { name: 'Carta de Sergio para Cielo' })).toBeVisible({ timeout: 25_000 });
    expect(errors).toEqual([]);
  });

  test('«Prefiero hablarlo contigo» se ve pero al pulsarlo no pasa nada', async ({ page }) => {
    test.setTimeout(180_000);
    const errors = trackErrors(page);
    await hastaPregunta(page);
    const talk = page.getByRole('button', { name: 'Prefiero hablarlo contigo' });
    await talk.click();
    await talk.click();
    await page.waitForTimeout(3000);
    expect(await scene(page)).toBe('04-pregunta');
    await expect(talk).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Cielo, ¿te gustaría ser mi novia?' })).toBeVisible();
    // después se puede responder con normalidad
    await page.getByRole('button', { name: 'Siii ♡', exact: true }).click();
    await waitScene(page, '05-celebracion');
    expect(errors).toEqual([]);
  });

  test('recarga vuelve al inicio sin errores y el reinicio funciona', async ({ page }) => {
    const errors = trackErrors(page);
    await page.goto('/?nopanel');
    await waitScene(page, '01-bienvenida');
    await page.getByRole('button', { name: /Corazón rosa/ }).click();
    await waitScene(page, '02-introduccion');
    await page.reload();
    await waitScene(page, '01-bienvenida');
    await page.getByRole('button', { name: /Corazón rosa/ }).click();
    await waitScene(page, '02-introduccion');
    await page.getByRole('button', { name: 'Volver a empezar' }).click();
    await page.getByRole('dialog').getByRole('button', { name: 'Volver a empezar' }).click();
    await waitScene(page, '01-bienvenida');
    await page.getByRole('button', { name: 'Silenciar sonido' }).click().catch(() => undefined);
    expect(errors).toEqual([]);
  });
});
