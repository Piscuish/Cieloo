import type { GiftId, Route, SceneId, StoryState } from './types';

/**
 * Estado de la historia en memoria. No se guarda en localStorage ni se envía a ningún sitio:
 * la respuesta de Cielo es privada.
 */
export class StoryStore {
  private state: StoryState;
  private subs = new Set<(s: StoryState) => void>();

  constructor(initial?: Partial<StoryState>) {
    this.state = { ...StoryStore.empty(), ...initial };
  }

  static empty(): StoryState {
    return { route: null, giftsOpened: [], visited: [] };
  }

  get(): StoryState {
    return this.state;
  }

  setRoute(route: Exclude<Route, null>): void {
    this.patch({ route });
  }

  markGift(gift: GiftId): void {
    if (this.state.giftsOpened.includes(gift)) return;
    this.patch({ giftsOpened: [...this.state.giftsOpened, gift] });
  }

  visit(id: SceneId): void {
    if (this.state.visited.includes(id)) return;
    this.patch({ visited: [...this.state.visited, id] });
  }

  reset(initial?: Partial<StoryState>): void {
    this.state = { ...StoryStore.empty(), ...initial };
    this.notify();
  }

  subscribe(fn: (s: StoryState) => void): () => void {
    this.subs.add(fn);
    return () => this.subs.delete(fn);
  }

  private patch(p: Partial<StoryState>): void {
    this.state = Object.freeze({ ...this.state, ...p });
    this.notify();
  }

  private notify(): void {
    for (const fn of [...this.subs]) fn(this.state);
  }
}
