import type { LogicalSize } from '../pixel-view';

/**
 * Cámara 2D. (x, y) es el punto del mundo en el centro de la pantalla.
 * zoom entero = píxeles nítidos; valores intermedios solo durante movimientos.
 */
export class Camera {
  x = 0;
  y = 0;
  zoom = 1;
  shakeX = 0;
  shakeY = 0;

  /** Aplica la transformación con factor de paralaje (1 = plano principal). */
  apply(ctx: CanvasRenderingContext2D, view: LogicalSize, parallax = 1): void {
    const z = this.zoom;
    const tx = Math.round(view.w / 2 - (this.x * parallax + this.shakeX) * z);
    const ty = Math.round(view.h / 2 - (this.y * parallax + this.shakeY) * z);
    ctx.setTransform(z, 0, 0, z, tx, ty);
  }

  /** Paralaje vertical independiente (cielos lejanos se mueven menos). */
  applyXY(ctx: CanvasRenderingContext2D, view: LogicalSize, px: number, py: number): void {
    const z = this.zoom;
    const tx = Math.round(view.w / 2 - this.x * px * z);
    const ty = Math.round(view.h / 2 - this.y * py * z);
    ctx.setTransform(z, 0, 0, z, tx, ty);
  }

  /** Convierte un punto del mundo a pantalla lógica. */
  toScreen(view: LogicalSize, wx: number, wy: number): { x: number; y: number } {
    return {
      x: view.w / 2 + (wx - this.x) * this.zoom,
      y: view.h / 2 + (wy - this.y) * this.zoom,
    };
  }

  reset(ctx: CanvasRenderingContext2D): void {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
  }
}
