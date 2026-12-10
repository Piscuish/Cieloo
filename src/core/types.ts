/**
 * Contrato público compartido entre el orquestador y las escenas.
 * Cambiar este archivo es cambiar el contrato: justificar en ESTADO.md y
 * ejecutar la regresión completa (npm test && npm run e2e).
 */
import type { AppConfig } from '../config';
import type { AudioService } from '../audio/audio-service';
import type { CharacterLibrary } from '../characters';
import type { EnvironmentLibrary } from '../environments';
import type { AssetLoader } from './assets';
import type { TypedEmitter } from './events';
import type { PixelCanvas } from './pixel-view';

export const SCENE_IDS = [
  '01-bienvenida',
  '02-introduccion',
  '03-declaracion',
  '04-pregunta',
  '05-celebracion',
  '06-regalos',
  // v1.4: el final es el columpio al amanecer. 07-farolillos, 08-muelle y 09-bote
  // quedan desconectados y guardados en archivo/escenas/ (no se compilan ni se cargan).
  '07-columpio',
] as const;
export type SceneId = (typeof SCENE_IDS)[number];

/** Ruta narrativa. `null` hasta que Cielo responde de forma explícita en 04-pregunta. */
export type Route = 'afirmativa' | 'hablar' | null;

/** Regalos de la escena 06 (v1.2: se quitaron los peluches a petición de Sergio). */
export type GiftId = 'flores' | 'carta';
export const GIFT_IDS: readonly GiftId[] = ['flores', 'carta'];

/** Estado de la historia. Vive solo en memoria: no se persiste ni se transmite. */
export interface StoryState {
  readonly route: Route;
  readonly giftsOpened: readonly GiftId[];
  readonly visited: readonly SceneId[];
}

/** Datos opcionales que una escena deja a la siguiente para la continuidad visual. */
export interface Handoff {
  /** Posición normalizada (0..1) de la estrella al salir de cuadro. */
  starExit?: { x: number; y: number };
  [key: string]: unknown;
}

/** Resultado que una escena entrega al terminar. El orquestador decide la siguiente. */
export interface SceneResult {
  route?: Exclude<Route, null>;
  handoff?: Handoff;
  /** Transición sugerida hacia la siguiente escena. */
  transition?: TransitionKind;
}

export type TransitionKind = 'cut' | 'fade-black' | 'crossfade' | 'fade-white';

/** Eventos tipados del bus global. */
export interface AppEvents {
  'scene:enter': { id: SceneId };
  'scene:exit': { id: SceneId };
  'route:chosen': { route: Exclude<Route, null> };
  'gift:opened': { gift: GiftId };
  'audio:muted': { muted: boolean };
  'story:restart': Record<string, never>;
}

export interface LoopFn {
  (dt: number, time: number): void;
}

/** Contexto que recibe cada escena. Todo lo registrado aquí se limpia en dispose(). */
export interface SceneContext {
  readonly id: SceneId;
  /** Contenedor DOM propiedad exclusiva de la escena. */
  readonly root: HTMLElement;
  readonly config: AppConfig;
  readonly state: () => StoryState;
  readonly events: TypedEmitter<AppEvents>;
  readonly audio: AudioService;
  readonly assets: AssetLoader;
  readonly characters: CharacterLibrary;
  readonly environments: EnvironmentLibrary;
  readonly handoff: Handoff;
  readonly reducedMotion: boolean;
  /** Crea un lienzo pixel-perfect que se redimensiona y se elimina con la escena. */
  createPixelCanvas(opts?: { className?: string }): PixelCanvas;
  /** Registra una función por fotograma. Devuelve su cancelación. */
  onFrame(fn: LoopFn): () => void;
  /** Temporizador que se cancela automáticamente con la escena. */
  after(ms: number, fn: () => void): () => void;
  /** Listener DOM que se elimina automáticamente con la escena. */
  listen<K extends keyof HTMLElementEventMap>(
    target: HTMLElement | Window | Document,
    type: K,
    fn: (ev: HTMLElementEventMap[K]) => void,
    opts?: AddEventListenerOptions,
  ): () => void;
  /** Registra cualquier limpieza adicional. */
  addDisposer(fn: () => void): void;
  /** Marca un regalo como descubierto. */
  markGift(gift: GiftId): void;
  /** Señala que la escena terminó; el orquestador elige la siguiente por la máquina de estados. */
  complete(result?: SceneResult): void;
}

/** Ciclo de vida obligatorio de cada escena. */
export interface SceneModule {
  /** Construye DOM, lienzos y estado. Puede esperar recursos. */
  mount(ctx: SceneContext): void | Promise<void>;
  /** La escena ya es visible: arranca animaciones, audio e interacción. */
  enter(): void;
  /** Salida: detiene interacción; puede animar antes de resolver. */
  exit(): void | Promise<void>;
  /** Libera todo lo propio (el contexto limpia además lo registrado en él). */
  dispose(): void;
}

/** Entrada pública de una escena (su index.ts exporta esto por defecto). */
export interface SceneDefinition {
  readonly id: SceneId;
  readonly title: string;
  /** URLs de imágenes a precargar antes de montar. */
  readonly assets: readonly string[];
  /** Estado simulado para la previsualización en desarrollo. */
  readonly devState?: Partial<StoryState>;
  create(): SceneModule;
}
