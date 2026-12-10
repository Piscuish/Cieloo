/**
 * Utilidades SOLO para pruebas (Vitest + jsdom): contexto de escena simulado.
 * Canvas, hojas de sprites y escenarios se sustituyen por objetos «comodín».
 */
import { SilentAudioService } from '../audio/audio-service';
import { config } from '../config';
import { DisposableBag } from './disposables';
import { TypedEmitter } from './events';
import { Ticker } from './loop';
import { StoryStore } from './store';
import type { AppEvents, SceneContext, SceneDefinition, SceneId, SceneResult, StoryState } from './types';

/** Objeto que acepta cualquier propiedad o llamada y devuelve otro comodín. */
export function stub(): never {
  const fn = function () {} as unknown as object;
  const p: object = new Proxy(fn, {
    get(_t, k) {
      if (k === Symbol.toPrimitive) return () => 0;
      if (k === Symbol.iterator) return function* () {};
      if (k === 'then') return undefined;
      return p;
    },
    apply: () => p,
    set: () => true,
  });
  return p as never;
}

export interface FakeScene {
  ctx: SceneContext;
  ticker: Ticker;
  bag: DisposableBag;
  events: TypedEmitter<AppEvents>;
  audio: SilentAudioService;
  results: SceneResult[];
  step(seconds: number, dt?: number): void;
  dispose(): void;
}

export function fakeContext(id: SceneId, state: Partial<StoryState> = {}): FakeScene {
  const root = document.createElement('section');
  document.body.appendChild(root);
  const ticker = new Ticker();
  const bag = new DisposableBag();
  const events = new TypedEmitter<AppEvents>();
  const audio = new SilentAudioService();
  const store = new StoryStore(state);
  const results: SceneResult[] = [];
  const size = { w: 195, h: 422, scale: 2 };
  const ctx: SceneContext = {
    id,
    root,
    config,
    state: () => store.get(),
    events,
    audio,
    assets: stub(),
    characters: stub(),
    environments: stub(),
    handoff: {},
    reducedMotion: false,
    createPixelCanvas: () => {
      const canvas = document.createElement('canvas');
      root.appendChild(canvas);
      const pc = { canvas, ctx: stub(), size, resize() {}, onResize: () => () => undefined, dispose: () => canvas.remove() };
      bag.add(pc.dispose);
      return pc;
    },
    onFrame: (fn) => bag.add(ticker.add(fn)),
    after: (ms, fn) => {
      const h = setTimeout(fn, ms);
      return bag.add(() => clearTimeout(h));
    },
    listen: (target, type, fn, opts) => {
      target.addEventListener(type, fn as EventListener, opts);
      return bag.add(() => target.removeEventListener(type, fn as EventListener, opts));
    },
    addDisposer: (fn) => void bag.add(fn),
    markGift: (g) => store.markGift(g),
    complete: (r) => void results.push(r ?? {}),
  };
  return {
    ctx,
    ticker,
    bag,
    events,
    audio,
    results,
    step(seconds, dt = 1 / 30) {
      for (let t = 0; t < seconds; t += dt) ticker.step(dt);
    },
    dispose() {
      bag.dispose();
      root.remove();
    },
  };
}

/** Ciclo de vida completo de una escena con el contexto simulado. */
export async function runLifecycle(def: SceneDefinition, state: Partial<StoryState> = {}, seconds = 3): Promise<FakeScene> {
  const f = fakeContext(def.id, state);
  const m = def.create();
  await m.mount(f.ctx);
  m.enter();
  f.step(seconds);
  await m.exit();
  m.dispose();
  f.dispose();
  return f;
}
