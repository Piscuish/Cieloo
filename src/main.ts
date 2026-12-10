import './styles/base.css';
import { WebAudioService } from './audio/audio-service';
import { CharacterLibrary } from './characters';
import { config } from './config';
import { AssetLoader } from './core/assets';
import { TypedEmitter } from './core/events';
import { Ticker } from './core/loop';
import { Orchestrator } from './core/orchestrator';
import { Shell } from './core/shell';
import { StoryStore } from './core/store';
import type { AppEvents } from './core/types';
import { EnvironmentLibrary } from './environments';
import { registry } from './scenes';

const prefersReduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
// Solo en desarrollo: ?motion=full fuerza movimiento completo y ?motion=reduced lo reduce.
const motion = import.meta.env.DEV ? new URLSearchParams(location.search).get('motion') : null;
const reducedMotion = motion === 'full' ? false : motion === 'reduced' ? true : prefersReduced;
const app = document.getElementById('app')!;
const assets = new AssetLoader();
const audio = new WebAudioService(config.audio);
const events = new TypedEmitter<AppEvents>();
const store = new StoryStore();
const ticker = new Ticker();
const characters = new CharacterLibrary(assets, reducedMotion);
const environments = new EnvironmentLibrary(assets);

let orchestrator: Orchestrator;
const shell = new Shell(app, config, audio, () => void orchestrator.restart());
orchestrator = new Orchestrator({
  stage: shell.stage,
  registry,
  config,
  store,
  events,
  audio,
  assets,
  characters,
  environments,
  ticker,
  reducedMotion,
  onLoading: (on) => shell.setLoading(on),
});
events.on('audio:muted', () => shell.revealControls());
// el final permanente solo conserva el control discreto de audio
events.on('scene:enter', ({ id }) => shell.setRestartAllowed(id !== '07-columpio'));

async function boot() {
  if (import.meta.env.DEV) {
    const { devStart } = await import('./core/dev-preview');
    if (await devStart(orchestrator, registry)) return;
  }
  await orchestrator.start('01-bienvenida');
}
void boot();
