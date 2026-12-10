/**
 * Componentes de interfaz compartidos (accesibles) para todas las escenas:
 * botones píxel, caja de diálogo con texto progresivo y diálogo modal.
 * Estilos encapsulados en ui.module.css.
 */
import styles from './ui.module.css';

export const uiClass = styles;

export function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  cls?: string | string[],
  text?: string,
): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  if (cls) e.className = (Array.isArray(cls) ? cls : [cls]).filter(Boolean).join(' ');
  if (text !== undefined) e.textContent = text;
  return e;
}

export type ButtonVariant = 'primary' | 'secondary' | 'ghost';

export function pixelButton(label: string, variant: ButtonVariant = 'primary', extra?: string): HTMLButtonElement {
  const b = el('button', [styles.btn, styles[variant], extra ?? '']);
  b.type = 'button';
  b.textContent = label;
  return b;
}

/** Texto progresivo (máquina de escribir) que se puede completar al instante. */
export class Typewriter {
  private full = '';
  private shown = 0;
  private acc = 0;
  done = true;
  onDone?: () => void;
  onChar?: (c: string) => void;

  constructor(
    private target: HTMLElement,
    private cps: number,
  ) {}

  set(text: string, instant = false): void {
    this.full = text;
    this.shown = instant ? text.length : 0;
    this.acc = 0;
    this.done = instant;
    this.render();
    if (instant) this.onDone?.();
  }

  complete(): void {
    if (this.done) return;
    this.shown = this.full.length;
    this.done = true;
    this.render();
    this.onDone?.();
  }

  update(dt: number): void {
    if (this.done) return;
    this.acc += dt * this.cps;
    while (this.acc >= 1 && this.shown < this.full.length) {
      this.acc -= 1;
      const c = this.full[this.shown];
      this.shown++;
      this.onChar?.(c);
      // pausa natural tras puntuación
      if (',.;:!?'.includes(c)) this.acc -= this.cps * (c === ',' ? 0.12 : 0.28);
    }
    this.render();
    if (this.shown >= this.full.length) {
      this.done = true;
      this.onDone?.();
    }
  }

  private render(): void {
    // El texto completo existe siempre para lectores de pantalla; lo no revelado es invisible.
    const vis = this.full.slice(0, this.shown);
    const rest = this.full.slice(this.shown);
    this.target.replaceChildren();
    this.target.append(document.createTextNode(vis));
    if (rest) {
      const s = document.createElement('span');
      s.className = styles.hiddenText;
      s.setAttribute('aria-hidden', 'true');
      s.textContent = rest;
      this.target.append(s);
    }
  }
}

/** Caja de diálogo pixel (texto + botón continuar). */
export function dialogueBox(): {
  root: HTMLDivElement;
  name: HTMLDivElement;
  text: HTMLParagraphElement;
  actions: HTMLDivElement;
} {
  const root = el('div', styles.dialogue);
  const name = el('div', styles.speaker);
  const text = el('p', styles.dialogueText);
  const actions = el('div', styles.actions);
  root.append(name, text, actions);
  return { root, name, text, actions };
}

/** Diálogo modal accesible (trampa de foco, Escape para cerrar). */
export function modal(opts: { title: string; body: HTMLElement; closeLabel: string; onClose?: () => void }): {
  root: HTMLDivElement;
  open(): void;
  close(): void;
} {
  const backdrop = el('div', styles.backdrop);
  const box = el('div', styles.modal);
  box.setAttribute('role', 'dialog');
  box.setAttribute('aria-modal', 'true');
  const id = `m${Math.random().toString(36).slice(2, 8)}`;
  const h = el('h2', styles.modalTitle, opts.title);
  h.id = id;
  box.setAttribute('aria-labelledby', id);
  const close = pixelButton(opts.closeLabel, 'secondary');
  box.append(h, opts.body, close);
  backdrop.append(box);
  backdrop.hidden = true;
  let last: Element | null = null;
  const onKey = (e: KeyboardEvent) => {
    if (e.key === 'Escape') api.close();
    if (e.key === 'Tab') {
      const f = [...box.querySelectorAll<HTMLElement>('button, [href], [tabindex]:not([tabindex="-1"])')];
      if (!f.length) return;
      const first = f[0];
      const lastEl = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        lastEl.focus();
      } else if (!e.shiftKey && document.activeElement === lastEl) {
        e.preventDefault();
        first.focus();
      }
    }
  };
  const api = {
    root: backdrop,
    open() {
      last = document.activeElement;
      backdrop.hidden = false;
      document.addEventListener('keydown', onKey);
      close.focus();
    },
    close() {
      if (backdrop.hidden) return;
      backdrop.hidden = true;
      document.removeEventListener('keydown', onKey);
      if (last instanceof HTMLElement) last.focus();
      opts.onClose?.();
    },
  };
  close.addEventListener('click', () => api.close());
  backdrop.addEventListener('click', (e) => {
    if (e.target === backdrop) api.close();
  });
  return api;
}

/** Anuncio para lectores de pantalla. */
export function announce(text: string): void {
  const live = document.getElementById('sr-live');
  if (!live) return;
  live.textContent = '';
  window.setTimeout(() => (live.textContent = text), 30);
}
