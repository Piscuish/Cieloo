/**
 * Lienzo pixel-perfect: resolución lógica baja escalada por un entero con
 * image-rendering: pixelated. Alto objetivo ~360 px lógicos.
 */
export interface LogicalSize {
  w: number;
  h: number;
  scale: number;
}

export const TARGET_H = 360;
export const MIN_W = 176;

export function computeLogical(vw: number, vh: number, target = TARGET_H): LogicalSize {
  let scale = Math.max(2, Math.round(vh / target));
  while (scale > 1 && vw / scale < MIN_W) scale--;
  scale = Math.max(1, scale);
  return { w: Math.ceil(vw / scale), h: Math.ceil(vh / scale), scale };
}

export interface PixelCanvas {
  readonly canvas: HTMLCanvasElement;
  readonly ctx: CanvasRenderingContext2D;
  readonly size: LogicalSize;
  /** Ajusta al tamaño de la ventana. Llamado automáticamente al redimensionar. */
  resize(): void;
  onResize(fn: (s: LogicalSize) => void): () => void;
  dispose(): void;
}

export function viewportSize(): { vw: number; vh: number } {
  const vv = window.visualViewport;
  const vw = Math.max(1, Math.round(vv?.width ?? window.innerWidth));
  const vh = Math.max(1, Math.round(vv?.height ?? window.innerHeight));
  return { vw, vh };
}

export function createPixelCanvas(parent: HTMLElement, className?: string): PixelCanvas {
  const canvas = document.createElement('canvas');
  canvas.className = ['pixel-canvas', className].filter(Boolean).join(' ');
  canvas.setAttribute('aria-hidden', 'true');
  parent.appendChild(canvas);
  const ctx = canvas.getContext('2d', { alpha: true }) as CanvasRenderingContext2D;
  const size: LogicalSize = { w: 1, h: 1, scale: 1 };
  const subs = new Set<(s: LogicalSize) => void>();

  const resize = () => {
    const { vw, vh } = viewportSize();
    const s = computeLogical(vw, vh);
    const changed = s.w !== size.w || s.h !== size.h || s.scale !== size.scale;
    Object.assign(size, s);
    if (canvas.width !== s.w) canvas.width = s.w;
    if (canvas.height !== s.h) canvas.height = s.h;
    canvas.style.width = `${s.w * s.scale}px`;
    canvas.style.height = `${s.h * s.scale}px`;
    canvas.style.left = `${Math.floor((vw - s.w * s.scale) / 2)}px`;
    canvas.style.top = `${Math.floor((vh - s.h * s.scale) / 2)}px`;
    if (ctx) ctx.imageSmoothingEnabled = false;
    if (changed) for (const fn of [...subs]) fn(size);
  };
  resize();
  const onWin = () => resize();
  window.addEventListener('resize', onWin);
  window.visualViewport?.addEventListener('resize', onWin);

  return {
    canvas,
    ctx,
    size,
    resize,
    onResize(fn) {
      subs.add(fn);
      return () => subs.delete(fn);
    },
    dispose() {
      window.removeEventListener('resize', onWin);
      window.visualViewport?.removeEventListener('resize', onWin);
      subs.clear();
      canvas.remove();
    },
  };
}

/** Convierte coordenadas de puntero a píxeles lógicos del lienzo. */
export function toLogical(pc: PixelCanvas, clientX: number, clientY: number): { x: number; y: number } {
  const r = pc.canvas.getBoundingClientRect();
  return {
    x: ((clientX - r.left) / r.width) * pc.size.w,
    y: ((clientY - r.top) / r.height) * pc.size.h,
  };
}
