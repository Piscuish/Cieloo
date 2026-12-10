/**
 * Hojas de sprites generadas por tools/art (PNG + JSON).
 * Cada fotograma tiene un ancla (ax, ay) — normalmente los pies o el centro —
 * que se coloca exactamente en la coordenada pedida.
 */
export interface FrameRect {
  x: number;
  y: number;
  w: number;
  h: number;
  ax: number;
  ay: number;
}

export interface AnimDef {
  frames: string[];
  fps: number;
  loop?: boolean;
}

export interface SheetMeta {
  image: string;
  frames: Record<string, FrameRect>;
  anims?: Record<string, AnimDef>;
  /** Puntos de referencia por fotograma (manos, cuello...) relativos al ancla. */
  points?: Record<string, Record<string, [number, number]>>;
}

export interface DrawOpts {
  flip?: boolean;
  alpha?: number;
  /** Escala entera opcional (2 = doble). */
  scale?: number;
}

export class SpriteSheet {
  constructor(
    readonly image: CanvasImageSource,
    readonly meta: SheetMeta,
  ) {}

  has(frame: string): boolean {
    return frame in this.meta.frames;
  }

  rect(frame: string): FrameRect {
    const f = this.meta.frames[frame];
    if (!f) throw new Error(`Fotograma inexistente: ${frame}`);
    return f;
  }

  /** Punto de referencia (p. ej. 'handR') del fotograma, relativo al ancla. */
  point(frame: string, name: string): [number, number] | null {
    return this.meta.points?.[frame]?.[name] ?? null;
  }

  draw(ctx: CanvasRenderingContext2D, frame: string, x: number, y: number, opts: DrawOpts = {}): void {
    const f = this.rect(frame);
    const s = opts.scale ?? 1;
    const alpha = opts.alpha ?? 1;
    if (alpha <= 0) return;
    const prevA = ctx.globalAlpha;
    ctx.globalAlpha = prevA * alpha;
    const rx = Math.round(x);
    const ry = Math.round(y);
    if (opts.flip) {
      ctx.save();
      ctx.translate(rx, ry);
      ctx.scale(-1, 1);
      ctx.drawImage(this.image, f.x, f.y, f.w, f.h, -f.ax * s, -f.ay * s, f.w * s, f.h * s);
      ctx.restore();
    } else {
      ctx.drawImage(this.image, f.x, f.y, f.w, f.h, rx - f.ax * s, ry - f.ay * s, f.w * s, f.h * s);
    }
    ctx.globalAlpha = prevA;
  }

  /** Fotograma de una animación en el tiempo t (segundos). */
  frameAt(anim: string, t: number): string {
    const a = this.meta.anims?.[anim];
    if (!a) return anim;
    const n = a.frames.length;
    let i = Math.floor(t * a.fps);
    i = a.loop === false ? Math.min(n - 1, i) : ((i % n) + n) % n;
    return a.frames[i];
  }

  animDuration(anim: string): number {
    const a = this.meta.anims?.[anim];
    return a ? a.frames.length / a.fps : 0;
  }
}

/** Carga una hoja a partir de la URL de la imagen y sus metadatos importados. */
export async function loadSheet(
  load: (url: string) => Promise<HTMLImageElement>,
  imageUrl: string,
  meta: SheetMeta,
): Promise<SpriteSheet> {
  const img = await load(imageUrl);
  return new SpriteSheet(img, meta);
}
