/**
 * Capa fija de la aplicación: botón de sonido (aparece tras la primera interacción),
 * reinicio discreto con confirmación, indicador de carga y región de anuncios.
 */
import type { AudioService } from '../audio/audio-service';
import type { AppConfig } from '../config';
import { modal, pixelButton, el } from '../ui';
import styles from './shell.module.css';

const ICON_ON =
  '<svg viewBox="0 0 12 12" width="20" height="20" shape-rendering="crispEdges" aria-hidden="true"><path fill="currentColor" d="M1 4h2l3-3h1v10H6L3 8H1zM8 4h1v4H8zM10 2h1v8h-1z"/></svg>';
const ICON_OFF =
  '<svg viewBox="0 0 12 12" width="20" height="20" shape-rendering="crispEdges" aria-hidden="true"><path fill="currentColor" d="M1 4h2l3-3h1v10H6L3 8H1zM8 4h1v1H8zM11 4h1v1h-1zM9 5h2v2H9zM8 7h1v1H8zM11 7h1v1h-1z"/></svg>';
const ICON_RESTART =
  '<svg viewBox="0 0 12 12" width="18" height="18" shape-rendering="crispEdges" aria-hidden="true"><path fill="currentColor" d="M5 1h3v1h1v1h1v1H7V3H5v1H4v1H3v2h1v1h1v1h2V8h1V7h2v1H9v1H8v1H7v1H4v-1H3V9H2V8H1V4h1V3h1V2h2z"/></svg>';

export class Shell {
  readonly stage: HTMLElement;
  private bar: HTMLDivElement;
  private mute: HTMLButtonElement;
  private restartBtn: HTMLButtonElement;
  private revealed = false;
  private restartAllowed = true;
  private loader: HTMLDivElement;

  constructor(
    app: HTMLElement,
    private config: AppConfig,
    private audio: AudioService,
    onRestart: () => void,
  ) {
    this.stage = el('div', styles.stage);
    this.stage.id = 'stage';
    const live = el('div', styles.srOnly);
    live.id = 'sr-live';
    live.setAttribute('aria-live', 'polite');
    this.bar = el('div', styles.bar);
    this.mute = el('button', styles.iconBtn);
    this.mute.type = 'button';
    this.mute.hidden = true;
    this.restartBtn = el('button', styles.iconBtn);
    this.restartBtn.type = 'button';
    this.restartBtn.innerHTML = ICON_RESTART;
    this.restartBtn.setAttribute('aria-label', config.texts.ui.reiniciar);
    this.restartBtn.title = config.texts.ui.reiniciar;
    this.restartBtn.hidden = true;
    this.bar.append(this.restartBtn, this.mute);
    this.loader = el('div', styles.loader);
    this.loader.setAttribute('role', 'status');
    this.loader.innerHTML = `<span class="${styles.loaderHeart}" aria-hidden="true"></span><span class="${styles.srOnly}">${config.texts.ui.cargando}</span>`;
    this.loader.hidden = true;

    // confirmación de reinicio
    const body = el('div', styles.confirm);
    const yes = pixelButton(config.texts.ui.reiniciar, 'primary');
    body.append(el('p', undefined, config.texts.ui.reiniciarConfirm), yes);
    const m = modal({ title: config.texts.ui.reiniciar, body, closeLabel: config.texts.ui.no });
    yes.addEventListener('click', () => {
      m.close();
      onRestart();
    });
    this.restartBtn.addEventListener('click', () => m.open());

    app.append(this.stage, this.bar, this.loader, live, m.root);

    this.mute.addEventListener('click', () => this.audio.setMuted(!this.audio.muted));
    this.audio.onChange(() => this.refresh());
    this.refresh();
  }

  /** Muestra los controles discretos (tras la primera interacción). */
  revealControls(): void {
    this.revealed = true;
    this.mute.hidden = false;
    this.restartBtn.hidden = !this.restartAllowed;
  }

  /** El final (07-columpio) conserva solo el control de audio: sin «Volver a empezar». */
  setRestartAllowed(on: boolean): void {
    this.restartAllowed = on;
    this.restartBtn.hidden = !(on && this.revealed);
  }

  setLoading(on: boolean): void {
    this.loader.hidden = !on;
  }

  private refresh(): void {
    const m = this.audio.muted;
    this.mute.innerHTML = m ? ICON_OFF : ICON_ON;
    const label = m ? this.config.texts.ui.activarSonido : this.config.texts.ui.silenciar;
    this.mute.setAttribute('aria-label', label);
    this.mute.title = label;
    this.mute.setAttribute('aria-pressed', String(m));
    if (this.audio.unlocked) this.revealControls();
  }
}
