import type { SpriteSheet } from '../core/engine/sprites';

export type Expression = 'neutral' | 'smile' | 'nervous' | 'blush' | 'happy' | 'talk' | 'soft' | 'surprised';
export type CharacterKind = 'sergio' | 'cielo';

/** Velocidad (fps) por pose: respiración lenta, caminata a 8 fps. */
const POSE_FPS: Record<string, number> = {
  walk_r: 8,
  scratch: 3,
  wave: 4,
  release_r: 1.5,
  catch: 1.2,
};

/**
 * Personaje compuesto por capas modulares:
 * pelo trasero → brazo/pierna lejanos → cuerpo → cabeza → brazo delantero.
 * Todas las capas comparten el ancla de los pies, por lo que el giro (flip) es exacto.
 */
export class Character {
  pose = 'stand';
  expression: Expression = 'smile';
  /** Espejo horizontal: convierte las poses '_r' en mirar a la izquierda. */
  flip = false;
  /** Mueve la boca mientras es true. */
  talking = false;
  /** Multiplicador de velocidad de animación. */
  speed = 1;
  /** Fotograma fijo (null = animado). */
  holdFrame: number | null = null;

  private t = 0;
  private blinkIn = 1.8 + Math.random() * 2;
  private blinkLeft = 0;
  private mouthT = 0;
  private mouthOpen = false;

  constructor(
    readonly kind: CharacterKind,
    private sheet: SpriteSheet,
    readonly reducedMotion = false,
  ) {}

  setPose(pose: string, restart = false): this {
    if (pose !== this.pose || restart) {
      this.pose = pose;
      this.t = 0;
    }
    return this;
  }

  setExpression(e: Expression): this {
    this.expression = e;
    return this;
  }

  get facing(): 'f' | 'r' {
    return this.pose.endsWith('_r') ? 'r' : 'f';
  }

  frameCount(pose = this.pose): number {
    return this.sheet.meta.anims?.[pose]?.frames.length ?? 1;
  }

  frameIndex(): number {
    if (this.holdFrame !== null) return this.holdFrame % this.frameCount();
    const fps = POSE_FPS[this.pose] ?? 1.1;
    const n = this.frameCount();
    if (this.reducedMotion && !this.pose.startsWith('walk')) return 0;
    return Math.floor(this.t * fps) % n;
  }

  update(dt: number): void {
    this.t += dt * this.speed;
    // parpadeo natural
    if (this.blinkLeft > 0) {
      this.blinkLeft -= dt;
    } else {
      this.blinkIn -= dt;
      if (this.blinkIn <= 0) {
        this.blinkLeft = 0.12;
        this.blinkIn = 2.2 + Math.random() * 3;
      }
    }
    // boca al hablar
    if (this.talking) {
      this.mouthT -= dt;
      if (this.mouthT <= 0) {
        this.mouthOpen = !this.mouthOpen;
        this.mouthT = 0.07 + Math.random() * 0.12;
      }
    } else {
      this.mouthOpen = false;
    }
  }

  private headFrame(layer: 'b' | 'f'): string {
    const blink = this.blinkLeft > 0 && this.expression !== 'happy' ? 1 : 0;
    const e: Expression = this.mouthOpen && this.expression !== 'happy' ? 'talk' : this.expression;
    return `h.${this.facing}.${e}.${blink}.${layer}`;
  }

  /** Punto de referencia del fotograma actual en coordenadas de mundo. */
  point(name: string, x: number, y: number): { x: number; y: number } | null {
    const p = this.sheet.point(`b.${this.pose}.${this.frameIndex()}.body`, name);
    if (!p) return null;
    return { x: x + (this.flip ? -p[0] : p[0]), y: y + p[1] };
  }

  draw(ctx: CanvasRenderingContext2D, x: number, y: number, opts: { alpha?: number } = {}): void {
    const s = this.sheet;
    const fi = this.frameIndex();
    const base = `b.${this.pose}.${fi}`;
    const headPt = s.point(`${base}.body`, 'head') ?? [0, 0];
    const o = { flip: this.flip, alpha: opts.alpha ?? 1 };
    const hx = x + (this.flip ? -headPt[0] : headPt[0]);
    const hy = y + headPt[1];
    const hb = this.headFrame('b');
    if (s.has(hb)) s.draw(ctx, hb, hx, hy, o);
    if (s.has(`${base}.behind`)) s.draw(ctx, `${base}.behind`, x, y, o);
    s.draw(ctx, `${base}.body`, x, y, o);
    s.draw(ctx, this.headFrame('f'), hx, hy, o);
    if (s.has(`${base}.fore`)) s.draw(ctx, `${base}.fore`, x, y, o);
  }
}

/** Sprites de pareja (abrazo y caminar de la mano). */
export class CoupleSprite {
  private t = 0;
  private blinkIn = 2;
  private blinkLeft = 0;

  constructor(private sheet: SpriteSheet) {}

  update(dt: number): void {
    this.t += dt;
    if (this.blinkLeft > 0) this.blinkLeft -= dt;
    else if ((this.blinkIn -= dt) <= 0) {
      this.blinkLeft = 0.14;
      this.blinkIn = 2.4 + Math.random() * 2.5;
    }
  }

  frame(kind: 'hug' | 'walk', index?: number): string {
    const fps = kind === 'walk' ? 8 : 1.6;
    const i = index ?? Math.floor(this.t * fps) % 4;
    return `${kind}.${i}.${this.blinkLeft > 0 ? 1 : 0}`;
  }

  draw(ctx: CanvasRenderingContext2D, kind: 'hug' | 'walk', x: number, y: number, opts: { index?: number; alpha?: number; flip?: boolean } = {}): void {
    this.sheet.draw(ctx, this.frame(kind, opts.index), x, y, { alpha: opts.alpha, flip: opts.flip });
  }

  clasp(x: number, y: number, index?: number): { x: number; y: number } | null {
    const p = this.sheet.point(this.frame('walk', index), 'clasp');
    return p ? { x: x + p[0], y: y + p[1] } : null;
  }
}
