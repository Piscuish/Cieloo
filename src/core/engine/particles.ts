import { rng } from './math';

export type ParticleKind = 'dot' | 'spark' | 'heart' | 'petal' | 'ember';

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  max: number;
  color: string;
  size: number;
  gravity: number;
  drag: number;
  kind: ParticleKind;
  phase: number;
}

const HEART_3 = [
  [1, 0, 1],
  [1, 1, 1],
  [0, 1, 0],
];
const HEART_5 = [
  [0, 1, 0, 1, 0],
  [1, 1, 1, 1, 1],
  [1, 1, 1, 1, 1],
  [0, 1, 1, 1, 0],
  [0, 0, 1, 0, 0],
];

/** Sistema de partículas de píxeles con piscina fija. */
export class Particles {
  list: Particle[] = [];
  private rand: () => number;

  constructor(
    public max = 600,
    seed = 7,
  ) {
    this.rand = rng(seed);
  }

  r(): number {
    return this.rand();
  }

  spawn(p: Partial<Particle> & { x: number; y: number }): Particle | null {
    if (this.list.length >= this.max) return null;
    const life = p.life ?? 1;
    const part: Particle = {
      vx: 0,
      vy: 0,
      color: '#ffffff',
      size: 1,
      gravity: 0,
      drag: 0,
      kind: 'dot',
      phase: this.rand() * Math.PI * 2,
      ...p,
      life,
      max: p.max ?? life,
    };
    this.list.push(part);
    return part;
  }

  update(dt: number): void {
    const out: Particle[] = [];
    for (const p of this.list) {
      p.life -= dt;
      if (p.life <= 0) continue;
      p.vy += p.gravity * dt;
      const d = Math.max(0, 1 - p.drag * dt);
      p.vx *= d;
      p.vy *= d;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.phase += dt * 6;
      out.push(p);
    }
    this.list = out;
  }

  draw(ctx: CanvasRenderingContext2D): void {
    for (const p of this.list) {
      const k = p.life / p.max;
      const alpha = Math.min(1, k * 2.2);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.color;
      const x = Math.round(p.x);
      const y = Math.round(p.y);
      switch (p.kind) {
        case 'heart': {
          const m = p.size >= 2 ? HEART_5 : HEART_3;
          const o = Math.floor(m.length / 2);
          for (let j = 0; j < m.length; j++)
            for (let i = 0; i < m[j].length; i++) if (m[j][i]) ctx.fillRect(x + i - o, y + j - o, 1, 1);
          break;
        }
        case 'spark': {
          const tw = Math.sin(p.phase) > 0;
          ctx.fillRect(x, y, 1, 1);
          if (tw && p.size > 1) {
            ctx.globalAlpha = alpha * 0.6;
            ctx.fillRect(x - 1, y, 1, 1);
            ctx.fillRect(x + 1, y, 1, 1);
            ctx.fillRect(x, y - 1, 1, 1);
            ctx.fillRect(x, y + 1, 1, 1);
          }
          break;
        }
        case 'petal': {
          const s = Math.sin(p.phase) > 0 ? 2 : 1;
          ctx.fillRect(x, y, s, 1);
          break;
        }
        default:
          ctx.fillRect(x, y, p.size, p.size);
      }
    }
    ctx.globalAlpha = 1;
  }

  clear(): void {
    this.list = [];
  }
}
