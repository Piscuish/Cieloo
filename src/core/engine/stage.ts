/**
 * Kit de escena compartido (motor): lienzo pixel + cámara + bucle + capa DOM.
 * Las escenas lo usan para no duplicar infraestructura.
 */
import type { PixelCanvas, LogicalSize } from '../pixel-view';
import type { SceneContext } from '../types';
import { Camera } from './camera';

/** Zoom entero máximo que deja ver al menos needW × needH píxeles de mundo. */
export function fitZoom(view: LogicalSize, needW: number, needH: number, max = 3): number {
  return Math.max(1, Math.min(max, Math.floor(Math.min(view.w / needW, view.h / needH))));
}

export class PixelStage {
  readonly pc: PixelCanvas;
  readonly ctx: CanvasRenderingContext2D;
  readonly cam = new Camera();
  /** Capa DOM accesible por encima del lienzo. */
  readonly overlay: HTMLDivElement;
  time = 0;

  constructor(
    private sc: SceneContext,
    overlayClass: string,
  ) {
    this.pc = sc.createPixelCanvas();
    this.ctx = this.pc.ctx;
    this.overlay = document.createElement('div');
    this.overlay.className = overlayClass;
    sc.root.appendChild(this.overlay);
  }

  get view(): LogicalSize {
    return this.pc.size;
  }

  /** Registra el bucle de la escena (actualiza tiempo y dibuja). */
  run(update: (dt: number, t: number) => void, draw: (ctx: CanvasRenderingContext2D, t: number) => void): void {
    this.sc.onFrame((dt) => {
      this.time += dt;
      update(dt, this.time);
      const ctx = this.ctx;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'source-over';
      ctx.imageSmoothingEnabled = false;
      draw(ctx, this.time);
    });
  }

  /** Coordenadas CSS (px de ventana) de un punto del mundo, para colocar botones DOM. */
  worldToCss(wx: number, wy: number): { x: number; y: number } {
    const s = this.cam.toScreen(this.view, wx, wy);
    const r = this.pc.canvas.getBoundingClientRect();
    return { x: r.left + (s.x / this.view.w) * r.width, y: r.top + (s.y / this.view.h) * r.height };
  }
}

/** Sombra de contacto elíptica bajo personajes y objetos. */
export function contactShadow(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, alpha = 0.35): void {
  ctx.globalAlpha = alpha;
  ctx.fillStyle = '#020611';
  const rx = Math.round(w / 2);
  for (let i = -rx; i <= rx; i++) {
    const k = 1 - (i / rx) ** 2;
    const h = k > 0.6 ? 2 : 1;
    ctx.fillRect(Math.round(x) + i, Math.round(y) - (h > 1 ? 1 : 0), 1, h);
  }
  ctx.globalAlpha = 1;
}
