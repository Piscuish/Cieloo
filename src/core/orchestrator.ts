/**
 * Orquestador: monta y desmonta escenas, aplica la máquina de estados (flow.ts),
 * precarga la siguiente escena y ejecuta las transiciones. Ninguna escena importa a otra.
 */
import type { AudioService } from '../audio/audio-service';
import type { CharacterLibrary } from '../characters';
import type { AppConfig } from '../config';
import type { EnvironmentLibrary } from '../environments';
import { TransitionLayer } from '../transitions';
import type { AssetLoader } from './assets';
import { DisposableBag } from './disposables';
import type { TypedEmitter } from './events';
import { likelyNext, nextScene } from './flow';
import type { Ticker } from './loop';
import { createPixelCanvas } from './pixel-view';
import type { StoryStore } from './store';
import type {
  AppEvents,
  Handoff,
  SceneContext,
  SceneDefinition,
  SceneId,
  SceneModule,
  SceneResult,
  StoryState,
  TransitionKind,
} from './types';

export interface OrchestratorDeps {
  stage: HTMLElement;
  registry: Record<SceneId, SceneDefinition>;
  config: AppConfig;
  store: StoryStore;
  events: TypedEmitter<AppEvents>;
  audio: AudioService;
  assets: AssetLoader;
  characters: CharacterLibrary;
  environments: EnvironmentLibrary;
  ticker: Ticker;
  reducedMotion: boolean;
  onLoading?: (loading: boolean) => void;
}

interface Active {
  id: SceneId;
  module: SceneModule;
  root: HTMLElement;
  bag: DisposableBag;
  completed: boolean;
}

export class Orchestrator {
  private active: Active | null = null;
  private busy = false;
  private transitions: TransitionLayer;
  private generation = 0;

  constructor(private d: OrchestratorDeps) {
    this.transitions = new TransitionLayer(document.body, d.config.timings.transition, d.reducedMotion);
  }

  get current(): SceneId | null {
    return this.active?.id ?? null;
  }

  /** Arranca (o reinicia) en una escena con un estado simulado opcional. */
  async start(id: SceneId = '01-bienvenida', state?: Partial<StoryState>, handoff: Handoff = {}): Promise<void> {
    this.d.store.reset(state);
    await this.goto(id, handoff, 'fade-black', true);
  }

  async restart(): Promise<void> {
    this.d.events.emit('story:restart', {});
    this.d.audio.music(null, { fade: 0.8 });
    this.d.audio.ambience(null, { fade: 0.8 });
    await this.start('01-bienvenida');
  }

  private async goto(id: SceneId, handoff: Handoff, kind: TransitionKind, force = false): Promise<void> {
    if (this.busy && !force) return;
    this.busy = true;
    const gen = ++this.generation;
    try {
      const def = this.d.registry[id];
      const prev = this.active;
      if (prev && kind !== 'crossfade') await this.transitions.cover(kind);
      // precarga de recursos propios de la escena
      this.d.onLoading?.(true);
      await this.d.assets.preload(def.assets).catch((e) => console.error(e));
      this.d.onLoading?.(false);
      if (gen !== this.generation) return;

      const root = document.createElement('section');
      root.className = 'scene-root';
      root.dataset.scene = id;
      root.setAttribute('aria-label', def.title);
      if (prev && kind === 'crossfade') this.d.stage.insertBefore(root, prev.root);
      else this.d.stage.appendChild(root);

      const bag = new DisposableBag();
      const module = def.create();
      const active: Active = { id, module, root, bag, completed: false };
      const ctx = this.makeContext(active, handoff);
      await module.mount(ctx);
      if (gen !== this.generation) {
        this.teardown(active);
        return;
      }

      if (prev) {
        if (kind === 'crossfade') {
          prev.root.style.zIndex = '2';
          await Promise.resolve(prev.module.exit());
          await this.transitions.crossfade(prev.root);
        } else {
          await Promise.resolve(prev.module.exit());
        }
        this.teardown(prev);
        this.d.events.emit('scene:exit', { id: prev.id });
      }
      this.active = active;
      this.d.store.visit(id);
      document.documentElement.dataset.scene = id;
      this.d.events.emit('scene:enter', { id });
      module.enter();
      await this.transitions.reveal(prev ? kind : 'fade-black');
      this.prefetch(id);
    } finally {
      if (gen === this.generation) this.busy = false;
    }
  }

  private teardown(a: Active): void {
    try {
      a.module.dispose();
    } catch (e) {
      console.error('[dispose]', e);
    }
    a.bag.dispose();
    a.root.remove();
  }

  private prefetch(id: SceneId): void {
    for (const n of likelyNext(id, this.d.store.get())) {
      void this.d.assets.preload(this.d.registry[n].assets).catch(() => undefined);
    }
  }

  private complete(active: Active, result: SceneResult = {}): void {
    if (active.completed || this.active !== active) return;
    active.completed = true;
    if (result.route) {
      this.d.store.setRoute(result.route);
      this.d.events.emit('route:chosen', { route: result.route });
    }
    const next = nextScene(active.id, this.d.store.get());
    if (!next) return;
    // volver al inicio = reinicio completo (estado, escenas, animaciones y audio)
    if (next === '01-bienvenida') {
      void this.restart();
      return;
    }
    void this.goto(next, result.handoff ?? {}, result.transition ?? 'fade-black');
  }

  private makeContext(active: Active, handoff: Handoff): SceneContext {
    const { bag, root } = active;
    const d = this.d;
    return {
      id: active.id,
      root,
      config: d.config,
      state: () => d.store.get(),
      events: d.events,
      audio: d.audio,
      assets: d.assets,
      characters: d.characters,
      environments: d.environments,
      handoff: Object.freeze({ ...handoff }),
      reducedMotion: d.reducedMotion,
      createPixelCanvas: (opts) => {
        const pc = createPixelCanvas(root, opts?.className);
        bag.add(() => pc.dispose());
        return pc;
      },
      onFrame: (fn) => bag.add(d.ticker.add(fn)),
      after: (ms, fn) => {
        const h = window.setTimeout(fn, ms);
        return bag.add(() => window.clearTimeout(h));
      },
      listen: (target, type, fn, opts) => {
        target.addEventListener(type, fn as EventListener, opts);
        return bag.add(() => target.removeEventListener(type, fn as EventListener, opts));
      },
      addDisposer: (fn) => {
        bag.add(fn);
      },
      markGift: (gift) => {
        d.store.markGift(gift);
        d.events.emit('gift:opened', { gift });
      },
      complete: (result) => this.complete(active, result),
    };
  }
}
