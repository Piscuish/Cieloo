/**
 * Línea de tiempo simple: acumula segundos y dispara marcas una sola vez.
 * Las escenas calculan su estado visual a partir de `t` (determinista y probable).
 */
export class Timeline {
  t = 0;
  private marks: Array<{ at: number; fn: () => void; fired: boolean }> = [];
  paused = false;
  speed = 1;

  at(seconds: number, fn: () => void): this {
    this.marks.push({ at: seconds, fn, fired: false });
    return this;
  }

  update(dt: number): void {
    if (this.paused) return;
    this.t += dt * this.speed;
    for (const m of this.marks) {
      if (!m.fired && this.t >= m.at) {
        m.fired = true;
        m.fn();
      }
    }
  }

  /** Salta a un instante, disparando las marcas intermedias. */
  seek(seconds: number): void {
    this.t = seconds;
    for (const m of this.marks) {
      if (!m.fired && this.t >= m.at) {
        m.fired = true;
        m.fn();
      }
    }
  }

  reset(): void {
    this.t = 0;
    for (const m of this.marks) m.fired = false;
  }
}
