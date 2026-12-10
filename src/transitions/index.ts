/**
 * Transiciones entre escenas. El orquestador las usa; las escenas solo las sugieren
 * con SceneResult.transition. Respetan prefers-reduced-motion (duración corta).
 */
import type { TransitionKind } from '../core/types';
import styles from './transitions.module.css';

export interface TransitionTimings {
  fade: number;
  crossfade: number;
  reduced: number;
}

export class TransitionLayer {
  readonly el: HTMLDivElement;

  constructor(
    parent: HTMLElement,
    private t: TransitionTimings,
    private reduced: boolean,
  ) {
    this.el = document.createElement('div');
    this.el.className = styles.veil;
    this.el.setAttribute('aria-hidden', 'true');
    parent.appendChild(this.el);
  }

  duration(kind: TransitionKind): number {
    if (kind === 'cut') return 0;
    if (this.reduced) return this.t.reduced;
    return kind === 'crossfade' ? this.t.crossfade : this.t.fade;
  }

  /** Cubre la pantalla (fundido a negro/blanco). */
  async cover(kind: TransitionKind): Promise<void> {
    if (kind === 'cut' || kind === 'crossfade') return;
    this.el.dataset.color = kind === 'fade-white' ? 'white' : 'black';
    await this.animate(this.el, 0, 1, this.duration(kind));
  }

  async reveal(kind: TransitionKind): Promise<void> {
    if (kind === 'cut' || kind === 'crossfade') {
      this.el.style.opacity = '0';
      return;
    }
    await this.animate(this.el, 1, 0, this.duration(kind));
  }

  /** Fundido cruzado: la escena vieja (encima) se desvanece revelando la nueva. */
  async crossfade(oldRoot: HTMLElement): Promise<void> {
    await this.animate(oldRoot, 1, 0, this.duration('crossfade'));
  }

  private animate(el: HTMLElement, from: number, to: number, seconds: number): Promise<void> {
    el.style.opacity = String(from);
    if (seconds <= 0 || typeof el.animate !== 'function') {
      el.style.opacity = String(to);
      return Promise.resolve();
    }
    return new Promise((resolve) => {
      const a = el.animate([{ opacity: from }, { opacity: to }], {
        duration: seconds * 1000,
        easing: 'ease-in-out',
        fill: 'forwards',
      });
      const done = () => {
        el.style.opacity = String(to);
        a.cancel();
        resolve();
      };
      a.onfinish = done;
      a.oncancel = () => resolve();
    });
  }
}
