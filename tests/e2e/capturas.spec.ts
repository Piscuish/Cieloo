/**
 * Capturas de todas las escenas en los cuatro tamaños (docs/capturas/<tamaño>/...).
 * Usa la previsualización de desarrollo (?scene=) con estado simulado.
 */
import { test, type Page } from '@playwright/test';
import { SIZES, trackErrors, waitScene } from './helpers';

interface Shot {
  name: string;
  url: string;
  scene: string;
  steps?: (p: Page) => Promise<void>;
  wait: number;
}

const R6 = '?scene=06-regalos&route=afirmativa';
const scrollLetter = async (p: Page) => {
  await p.waitForTimeout(18_000);
  await p.locator('[data-scene="06-regalos"] article').evaluate((el) => el.scrollTo(0, el.scrollHeight));
};

const SHOTS: Shot[] = [
  { name: '01a-bienvenida', url: '?scene=01-bienvenida', scene: '01-bienvenida', wait: 4500 },
  {
    name: '01b-particulas',
    url: '?scene=01-bienvenida',
    scene: '01-bienvenida',
    wait: 4000,
    steps: async (p) => {
      await p.waitForTimeout(3500);
      await p.getByRole('button', { name: /Corazón rosa/ }).click();
      await p.waitForTimeout(900);
    },
  },
  { name: '02a-descenso', url: '?scene=02-introduccion', scene: '02-introduccion', wait: 3200 },
  { name: '02b-atrapa', url: '?scene=02-introduccion', scene: '02-introduccion', wait: 9800 },
  { name: '03-declaracion', url: '?scene=03-declaracion', scene: '03-declaracion', wait: 4500 },
  {
    name: '03b-me-gustas',
    url: '?scene=03-declaracion',
    scene: '03-declaracion',
    wait: 2500,
    steps: async (p) => {
      for (let i = 0; i < 6; i++) {
        await p.locator('[data-scene="03-declaracion"] button', { hasText: /Siguiente/ }).click();
        await p.waitForTimeout(200);
      }
    },
  },
  { name: '04-pregunta', url: '?scene=04-pregunta', scene: '04-pregunta', wait: 3500 },
  { name: '05a-abrazo', url: '?scene=05-celebracion&route=afirmativa', scene: '05-celebracion', wait: 5600 },
  { name: '05b-celebracion', url: '?scene=05-celebracion&route=afirmativa', scene: '05-celebracion', wait: 10500 },
  { name: '06a-caja', url: R6, scene: '06-regalos', wait: 1900 },
  { name: '06b-flores', url: R6, scene: '06-regalos', wait: 5200 },
  { name: '06c-entrega-ramo', url: R6, scene: '06-regalos', wait: 7600 },
  { name: '06d-carta-sube', url: R6, scene: '06-regalos', wait: 9000 },
  { name: '06e-carta-abre', url: R6, scene: '06-regalos', wait: 11700 },
  { name: '06f-carta', url: R6, scene: '06-regalos', wait: 16300 },
  { name: '06g-carta-final', url: R6, scene: '06-regalos', wait: 800, steps: scrollLetter },
  { name: '07a-columpio', url: '?scene=07-columpio&route=afirmativa', scene: '07-columpio', wait: 1500 },
  { name: '07b-columpio-textos', url: '?scene=07-columpio&route=afirmativa', scene: '07-columpio', wait: 9500 },
];

for (const size of SIZES) {
  test.describe(`capturas ${size.name}`, () => {
    for (const s of SHOTS) {
      test(`${size.name} ${s.name}`, async ({ page }) => {
        const errors = trackErrors(page);
        await page.setViewportSize({ width: size.width, height: size.height });
        await page.goto(`/${s.url}&nopanel`);
        await waitScene(page, s.scene);
        await page.waitForTimeout(400);
        if (s.steps) await s.steps(page);
        await page.waitForTimeout(s.wait);
        await page.screenshot({ path: `docs/capturas/${size.name}/${s.name}.png` });
        if (errors.length) throw new Error(errors.join('\n'));
      });
    }
  });
}
