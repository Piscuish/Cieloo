/** Emisor de eventos tipado y mínimo. */
export class TypedEmitter<E extends object> {
  private map = new Map<keyof E, Set<(p: never) => void>>();

  on<K extends keyof E>(type: K, fn: (payload: E[K]) => void): () => void {
    let set = this.map.get(type);
    if (!set) this.map.set(type, (set = new Set()));
    set.add(fn as (p: never) => void);
    return () => this.off(type, fn);
  }

  off<K extends keyof E>(type: K, fn: (payload: E[K]) => void): void {
    this.map.get(type)?.delete(fn as (p: never) => void);
  }

  emit<K extends keyof E>(type: K, payload: E[K]): void {
    const set = this.map.get(type);
    if (!set) return;
    for (const fn of [...set]) (fn as (p: E[K]) => void)(payload);
  }

  listenerCount(type?: keyof E): number {
    if (type) return this.map.get(type)?.size ?? 0;
    let n = 0;
    for (const s of this.map.values()) n += s.size;
    return n;
  }

  clear(): void {
    this.map.clear();
  }
}
