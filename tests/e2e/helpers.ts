import type { Page } from '@playwright/test';

export const SIZES = [
  { name: '360x640', width: 360, height: 640 },
  { name: '390x844', width: 390, height: 844 },
  { name: '768x1024', width: 768, height: 1024 },
  { name: '1440x900', width: 1440, height: 900 },
] as const;

/** Recoge errores de consola y de página. */
export function trackErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  page.on('pageerror', (e) => errors.push(String(e)));
  return errors;
}

export async function scene(page: Page): Promise<string | undefined> {
  return page.evaluate(() => document.documentElement.dataset.scene);
}

export async function waitScene(page: Page, id: string, timeout = 30_000): Promise<void> {
  await page.waitForFunction((s) => document.documentElement.dataset.scene === s, id, { timeout });
}
