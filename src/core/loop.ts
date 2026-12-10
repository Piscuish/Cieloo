import type { LoopFn } from './types';

/**
 * Bucle único de requestAnimationFrame compartido por toda la aplicación.
 * dt en segundos, limitado para evitar saltos tras pestañas en segundo plano.
 */
export class Ticker {
  private fns = new Set<LoopFn>();
  private raf = 0;
  private last = 0;
  private time = 0;
  private running = false;

  add(fn: LoopFn): () => void {
    this.fns.add(fn);
    if (!this.running) this.start();
    return () => {
      this.fns.delete(fn);
    };
  }

  get size(): number {
    return this.fns.size;
  }

  /** Avance manual (pruebas). */
  step(dt: number): void {
    this.time += dt;
    for (const fn of [...this.fns]) fn(dt, this.time);
  }

  private start(): void {
    if (typeof requestAnimationFrame === 'undefined') return;
    this.running = true;
    this.last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0, (now - this.last) / 1000));
      this.last = now;
      this.time += dt;
      for (const fn of [...this.fns]) {
        try {
          fn(dt, this.time);
        } catch (err) {
          console.error('[frame]', err);
        }
      }
      this.raf = requestAnimationFrame(tick);
    };
    this.raf = requestAnimationFrame(tick);
  }

  stop(): void {
    cancelAnimationFrame(this.raf);
    this.running = false;
  }
}
