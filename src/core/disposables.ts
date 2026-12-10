/** Bolsa de limpiezas: cada escena tiene la suya y se vacía en dispose(). */
export class DisposableBag {
  private fns: Array<() => void> = [];

  add(fn: () => void): () => void {
    let done = false;
    const wrapped = () => {
      if (done) return;
      done = true;
      this.fns = this.fns.filter((f) => f !== wrapped);
      fn();
    };
    this.fns.push(wrapped);
    return wrapped;
  }

  get size(): number {
    return this.fns.length;
  }

  dispose(): void {
    const fns = this.fns.slice().reverse();
    this.fns = [];
    for (const fn of fns) {
      try {
        fn();
      } catch (err) {
        console.error('[dispose]', err);
      }
    }
  }
}
