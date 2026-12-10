/**
 * Escenarios compartidos (interfaz estable, no es una escena):
 *  - Jardín nocturno (02–06): cielo, colinas, árboles, arco de rosas, faroles, césped, luciérnagas.
 *  - Lago (07–09): cielo de ocaso, luna creciente, montañas, isla, agua con reflejos, prado, muelle, bote.
 * Arte generado por tools/art/environments.py. Las escenas solo llaman a draw*().
 */
import type { AssetLoader } from '../core/assets';
import type { Camera } from '../core/engine/camera';
import { glow, makeStars, drawStars, type Star } from '../core/engine/draw';
import { rng } from '../core/engine/math';
import { SpriteSheet, type SheetMeta } from '../core/engine/sprites';
import type { LogicalSize } from '../core/pixel-view';
import { fitZoom } from '../core/engine/stage';

import gardenFar from './assets/garden_far.png';
import gardenMid from './assets/garden_mid.png';
import gardenGround from './assets/garden_ground.png';
import gardenFg from './assets/garden_fg.png';
import gardenBench from './assets/garden_bench.png';
import lakeMountains from './assets/lake_mountains.png';
import lakeIsland from './assets/lake_island.png';
import lakeMeadow from './assets/lake_meadow.png';
import lakeReeds from './assets/lake_reeds.png';
import lakePier from './assets/lake_pier.png';
import boatBack from './assets/boat_back.png';
import boatFront from './assets/boat_front.png';
import boatMiniBack from './assets/boat_mini_back.png';
import boatMiniFront from './assets/boat_mini_front.png';
import propsPng from './assets/props.png';
import propsMeta from './assets/props.json';
import miniPng from './assets/couple_mini.png';
import miniMeta from './assets/couple_mini.json';
import layout from './assets/layout.json';

export const GARDEN_ASSETS = [gardenFar, gardenMid, gardenGround, gardenFg, gardenBench, propsPng] as const;
export const LAKE_ASSETS = [
  lakeMountains,
  lakeIsland,
  lakeMeadow,
  lakeReeds,
  lakePier,
  boatBack,
  boatFront,
  boatMiniBack,
  boatMiniFront,
  propsPng,
  miniPng,
] as const;

type V2 = [number, number];
const L = layout as unknown as {
  garden: { lamps: V2[]; bulbs: V2[] };
  lake: { pierLamps: V2[]; pierTop: number };
  gardenWidth: number;
  lakeWidth: number;
};

/** Transformación con paralaje anclada en (ax, ay): en la posición de reposo coincide con el plano principal. */
export function parallax(
  ctx: CanvasRenderingContext2D,
  view: LogicalSize,
  cam: Camera,
  px: number,
  py: number,
  ax: number,
  ay: number,
): void {
  const z = cam.zoom;
  const tx = view.w / 2 - (ax + (cam.x + cam.shakeX - ax) * px) * z;
  const ty = view.h / 2 - (ay + (cam.y + cam.shakeY - ay) * py) * z;
  ctx.setTransform(z, 0, 0, z, Math.round(tx), Math.round(ty));
}

function hexToRgb(h: string): [number, number, number] {
  const n = parseInt(h.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
function mixHex(a: string, b: string, t: number): string {
  const A = hexToRgb(a);
  const B = hexToRgb(b);
  const c = A.map((v, i) => Math.round(v + (B[i] - v) * t));
  return `rgb(${c[0]},${c[1]},${c[2]})`;
}

/** Cielo por bandas discretas (aspecto pixel art) en pantalla, alineado con el horizonte. */
export function drawBandSky(
  ctx: CanvasRenderingContext2D,
  view: LogicalSize,
  horizonY: number,
  stops: Array<[number, string]>,
  height: number,
): void {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  const bands = 28;
  const top = horizonY - height;
  ctx.fillStyle = stops[0][1];
  ctx.fillRect(0, 0, view.w, Math.max(0, Math.ceil(top)));
  for (let i = 0; i < bands; i++) {
    const t = i / (bands - 1);
    let k = 0;
    while (k < stops.length - 2 && t > stops[k + 1][0]) k++;
    const [t0, c0] = stops[k];
    const [t1, c1] = stops[k + 1];
    const u = t1 === t0 ? 0 : Math.min(1, Math.max(0, (t - t0) / (t1 - t0)));
    ctx.fillStyle = mixHex(c0, c1, u);
    const y0 = Math.round(top + (height * i) / bands);
    const y1 = Math.round(top + (height * (i + 1)) / bands);
    ctx.fillRect(0, y0, view.w, y1 - y0 + 1);
  }
}

interface Firefly {
  x: number;
  y: number;
  ph: number;
  sp: number;
  r: number;
}

// =========================================================================== Jardín

export class Garden {
  readonly width = L.gardenWidth;
  /** Centro del arco de rosas (lugar de Sergio). */
  readonly centerX = 400;
  readonly stars: Star[];
  private flies: Firefly[];
  private img: Record<string, HTMLImageElement>;

  constructor(assets: AssetLoader, readonly props: SpriteSheet) {
    this.img = {
      far: assets.get(gardenFar),
      mid: assets.get(gardenMid),
      ground: assets.get(gardenGround),
      fg: assets.get(gardenFg),
      bench: assets.get(gardenBench),
    };
    // Cielo alto para el descenso de la cámara (escena 02).
    this.stars = makeStars(31, 1400, 1000, 700, -300, -1050);
    const r = rng(77);
    this.flies = Array.from({ length: 26 }, () => ({
      x: r() * 800,
      y: -10 - r() * 70,
      ph: r() * 10,
      sp: 0.4 + r() * 0.7,
      r: 6 + r() * 14,
    }));
  }

  /**
   * Encuadre de reposo común a las escenas del jardín (continuidad entre 02–06).
   * Los personajes quedan en el tercio superior-medio; abajo queda sitio para el texto.
   */
  restView(view: LogicalSize, focusX = 400, needW = 88, needH = 140): { x: number; y: number; zoom: number } {
    const zoom = fitZoom(view, needW, needH);
    return { x: focusX, y: Math.round(-14 + (view.h * 0.14) / zoom), zoom };
  }

  /** Cielo + estrellas + capas lejanas, medias y suelo. */
  drawBack(ctx: CanvasRenderingContext2D, view: LogicalSize, cam: Camera, t: number, still = false): void {
    const z = cam.zoom;
    // horizonte: y = -20 del mundo visto con el paralaje vertical de las colinas (0.75)
    const horizon = view.h / 2 + (-20 - (-40 + (cam.y + cam.shakeY + 40) * 0.75)) * z;
    drawBandSky(
      ctx,
      view,
      horizon,
      [
        [0, '#03081a'],
        [0.45, '#07132F'],
        [0.8, '#11285a'],
        [1, '#1f3f7c'],
      ],
      Math.max(view.h, 520 * Math.min(1, z)),
    );
    // estrellas (paralaje lento)
    parallax(ctx, view, cam, 0.35, 0.55, 400, -40);
    drawStars(ctx, this.stars, t, 1, still);
    // colinas lejanas
    parallax(ctx, view, cam, 0.5, 0.75, 400, -40);
    ctx.drawImage(this.img.far, 0, -150 + 12);
    // plano medio (árboles, arco, faroles)
    parallax(ctx, view, cam, 0.82, 0.9, 400, -40);
    ctx.drawImage(this.img.mid, 0, -250);
    this.drawLights(ctx, t, still);
    // suelo
    cam.apply(ctx, view);
    ctx.fillStyle = '#081d1e';
    ctx.fillRect(-1200, 120, 3200, 2000);
    ctx.drawImage(this.img.ground, 0, -8);
  }

  private drawLights(ctx: CanvasRenderingContext2D, t: number, still: boolean): void {
    for (const [x, y] of L.garden.lamps) {
      const f = still ? 1 : 0.92 + 0.08 * Math.sin(t * 7 + x) * Math.sin(t * 3.1 + x * 0.3);
      glow(ctx, x, y - 250, 26, 'rgba(255,190,110,0.55)', f);
      glow(ctx, x, y - 250, 9, 'rgba(255,230,170,0.9)', f);
    }
    for (const [x, y] of L.garden.bulbs) {
      const f = still ? 0.8 : 0.6 + 0.4 * Math.sin(t * 2 + x * 0.7);
      glow(ctx, x, y - 250, 5, 'rgba(255,210,130,0.8)', f);
    }
  }

  /** Luciérnagas en el plano de los personajes. */
  drawFireflies(ctx: CanvasRenderingContext2D, view: LogicalSize, cam: Camera, t: number, still = false): void {
    cam.apply(ctx, view);
    for (const f of this.flies) {
      const x = f.x + Math.sin(t * f.sp + f.ph) * f.r;
      const y = f.y + Math.cos(t * f.sp * 0.8 + f.ph * 2) * f.r * 0.5;
      const a = still ? 0.7 : Math.max(0, Math.sin(t * 1.3 + f.ph));
      if (a <= 0.02) continue;
      glow(ctx, x, y, 5, 'rgba(200,255,170,0.7)', a * 0.8);
      ctx.globalAlpha = a;
      ctx.fillStyle = '#eaffc8';
      ctx.fillRect(Math.round(x), Math.round(y), 1, 1);
      ctx.globalAlpha = 1;
    }
  }

  /** Banco de jardín (opcional, con los pies en y). */
  drawBench(ctx: CanvasRenderingContext2D, x: number, y: number): void {
    ctx.drawImage(this.img.bench, Math.round(x - 32), Math.round(y - 33));
  }

  /** Hojas a contraluz en las esquinas (primer plano). */
  drawFront(ctx: CanvasRenderingContext2D, view: LogicalSize, cam: Camera): void {
    parallax(ctx, view, cam, 1.25, 1.1, 400, -40);
    const fg = this.img.fg;
    const z = cam.zoom;
    // solo las esquinas: recorte de 80 px pegado a cada borde de la vista de reposo
    const half = view.w / 2 / z;
    const bottomWorld = -40 + view.h / 2 / z;
    const y = Math.round(bottomWorld - fg.height + 6);
    const cw = Math.min(80, Math.round(half * 0.6));
    ctx.drawImage(fg, 0, 0, cw, fg.height, Math.round(400 - half - 6), y, cw, fg.height);
    ctx.drawImage(fg, fg.width - cw, 0, cw, fg.height, Math.round(400 + half - cw + 6), y, cw, fg.height);
  }
}

// =========================================================================== Lago

export class Lake {
  readonly width = L.lakeWidth;
  readonly pierTop = L.lake.pierTop;
  readonly pierLamps = L.lake.pierLamps;
  readonly stars: Star[];
  private img: Record<string, HTMLImageElement>;

  constructor(assets: AssetLoader, readonly props: SpriteSheet) {
    this.img = {
      mountains: assets.get(lakeMountains),
      island: assets.get(lakeIsland),
      meadow: assets.get(lakeMeadow),
      reeds: assets.get(lakeReeds),
      pier: assets.get(lakePier),
      boatBack: assets.get(boatBack),
      boatFront: assets.get(boatFront),
      boatMiniBack: assets.get(boatMiniBack),
      boatMiniFront: assets.get(boatMiniFront),
    };
    this.stars = makeStars(57, 1500, 420, 520, -300, -430);
  }

  image(name: string): HTMLImageElement {
    return this.img[name];
  }

  /**
   * Cielo de ocaso, luna, montañas, isla y agua. El horizonte está en y = 0 del mundo.
   * opts.travel: desplazamiento horizontal acumulado (navegación infinita en 09). Las capas
   * lejanas se repiten en espejo, sin costuras, para que el bucle sea permanente.
   */
  drawBack(
    ctx: CanvasRenderingContext2D,
    view: LogicalSize,
    cam: Camera,
    t: number,
    opts: { still?: boolean; islandX?: number; travel?: number } = {},
  ): number {
    const still = !!opts.still;
    const z = cam.zoom;
    const bx = opts.travel ?? cam.x;
    const horizon = Math.round(view.h / 2 - (cam.y + cam.shakeY) * 0.9 * z);
    drawBandSky(
      ctx,
      view,
      horizon,
      [
        [0, '#030817'],
        [0.35, '#07132F'],
        [0.62, '#173C72'],
        [0.8, '#3b4c8c'],
        [0.9, '#8a6a8e'],
        [0.96, '#d08a7e'],
        [1, '#E6A078'],
      ],
      Math.max(220, horizon + 10),
    );
    // estrellas (se repiten cada 1500 px de mundo)
    const sx = view.w / 2 - (480 + (bx - 480) * 0.12) * z;
    const sy = Math.round(view.h / 2 - (-60 + (cam.y + 60) * 0.5) * z);
    const period = 1500 * z;
    const base = ((Math.round(sx) % period) + period) % period;
    for (const off of [base - period, base]) {
      ctx.setTransform(z, 0, 0, z, off - -300 * z, sy);
      drawStars(ctx, this.stars, t, 1, still);
    }
    // luna creciente (fija arriba a la izquierda) con halo
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    const mx = Math.round(Math.max(26, view.w * 0.17));
    const my = Math.round(Math.max(26, Math.min(view.h * 0.13, horizon - 60)));
    glow(ctx, mx, my, 34, 'rgba(255,236,190,0.35)', 1);
    this.props.draw(ctx, 'moon', mx, my);
    // montañas e isla (espejo infinito)
    const mOff = view.w / 2 - (480 + (bx - 480) * 0.18) * z;
    const iOff = view.w / 2 - (480 + (bx - 480) * 0.4) * z;
    const ix = opts.islandX ?? 560;
    this.tile(ctx, view, this.img.mountains, mOff, horizon + (-110 + 4) * z, z, 0);
    this.tile(ctx, view, this.img.island, iOff + ix * z, horizon - 86 * z, z, 700);
    this.drawWater(ctx, view, cam, t, horizon, mx, still, mOff, iOff + ix * z, bx);
    return horizon;
  }

  /** Dibuja una imagen repetida en espejo (k impar = invertida) desde x0 (pantalla). gap = hueco entre copias. */
  private tile(
    ctx: CanvasRenderingContext2D,
    view: LogicalSize,
    img: HTMLImageElement,
    x0: number,
    y: number,
    z: number,
    gap: number,
    srcY = 0,
    srcH = img.height,
    dstH = srcH * z,
  ): void {
    const w = (img.width + gap) * z;
    let k = Math.floor(-x0 / w) - 1;
    for (; x0 + k * w < view.w; k++) {
      const x = Math.round(x0 + k * w);
      if (x + img.width * z < 0) continue;
      if (k % 2 === 0) {
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.drawImage(img, 0, srcY, img.width, srcH, x, Math.round(y), img.width * z, dstH);
      } else {
        ctx.setTransform(-1, 0, 0, 1, x + img.width * z, 0);
        ctx.drawImage(img, 0, srcY, img.width, srcH, 0, Math.round(y), img.width * z, dstH);
      }
    }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
  }

  private drawWater(
    ctx: CanvasRenderingContext2D,
    view: LogicalSize,
    cam: Camera,
    t: number,
    horizon: number,
    moonX: number,
    still: boolean,
    mOff: number,
    iOff: number,
    bx: number,
  ): void {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    const h = view.h - horizon;
    if (h <= 0) return;
    const z = cam.zoom;
    // degradado del agua por bandas
    const cols = ['#c78478', '#7c5f86', '#2d3f78', '#14295a', '#0b1c45', '#071434', '#050e28'];
    const ys = [0, 2, 5, 12, 26, 50, 90].map((y) => y * Math.max(1, z * 0.75));
    for (let i = 0; i < cols.length; i++) {
      const y0 = horizon + ys[i];
      const y1 = i + 1 < ys.length ? horizon + ys[i + 1] : view.h;
      ctx.fillStyle = cols[i];
      ctx.fillRect(0, y0, view.w, Math.max(0, y1 - y0));
    }
    // reflejo de montañas e isla (invertido, ondulado, tenue)
    ctx.globalAlpha = 0.2;
    for (let row = 0; row < 40 * z; row++) {
      const wave = still ? 0 : Math.round(Math.sin(t * 1.4 + row * 0.7) * 1.2);
      const srcM = this.img.mountains.height - 4 - Math.floor(row / z);
      if (srcM > 0) this.tile(ctx, view, this.img.mountains, mOff + wave, horizon + row, z, 0, srcM, 1, 1);
      const srcI = this.img.island.height - 4 - Math.floor(row / z);
      if (srcI > 0) this.tile(ctx, view, this.img.island, iOff + wave, horizon + row, z, 700, srcI, 1, 1);
      ctx.globalAlpha = 0.2;
    }
    ctx.globalAlpha = 1;
    // camino de luz de la luna
    for (let i = 0; i < 26; i++) {
      const y = horizon + 3 + i * 3 + (i > 8 ? i : 0);
      if (y > view.h) break;
      const wv = still ? 0 : Math.sin(t * 2 + i * 1.7);
      const w = 2 + Math.round((i / 26) * 10 + wv * 2);
      ctx.globalAlpha = 0.5 - i * 0.012;
      ctx.fillStyle = i < 3 ? '#ffe9c0' : '#d9e6ff';
      ctx.fillRect(Math.round(moonX - w / 2 + wv * 3), y, w, 1);
    }
    // destellos del ocaso cerca del horizonte
    ctx.globalAlpha = 0.6;
    ctx.fillStyle = '#ffc89a';
    const r = rng(3);
    for (let i = 0; i < 40; i++) {
      const x = Math.floor(r() * view.w);
      const y = horizon + 1 + Math.floor(r() * 6);
      const on = still || Math.sin(t * 3 + i) > 0.2;
      if (on) ctx.fillRect(x, y, 2 + Math.floor(r() * 3), 1);
    }
    // ondas horizontales del agua
    ctx.globalAlpha = 0.35;
    ctx.fillStyle = '#4f78b8';
    const r2 = rng(9);
    const span = view.w + 40;
    for (let i = 0; i < 90; i++) {
      const depth = r2();
      const y = horizon + 6 + Math.floor(depth * depth * h);
      const drift = still ? 0 : t * (2 + depth * 3);
      const x = (((r2() * 1200 + drift - bx * (0.3 + depth) * z) % span) + span) % span - 20;
      ctx.fillRect(Math.round(x), y, 3 + Math.floor(depth * 9), 1);
    }
    ctx.globalAlpha = 1;
  }

  /**
   * Prado junto al lago. (y) = borde superior de la imagen; el suelo firme empieza en y + 14.
   * Se repite en espejo a lo ancho de TODO lo visible (sin bordes, a cualquier resolución) y
   * por debajo continúa con el mismo tramado del suelo hasta el borde inferior de la pantalla.
   */
  drawMeadow(ctx: CanvasRenderingContext2D, view: LogicalSize, cam: Camera, y: number): void {
    cam.apply(ctx, view);
    const img = this.img.meadow;
    const half = view.w / 2 / cam.zoom + 2;
    const left = cam.x - half;
    const right = cam.x + half;
    const w = img.width;
    for (let k = Math.floor(left / w); k * w < right; k++) {
      const x = k * w;
      if (k % 2 === 0) ctx.drawImage(img, x, y);
      else {
        ctx.save();
        ctx.translate(x + w, 0);
        ctx.scale(-1, 1);
        ctx.drawImage(img, 0, y);
        ctx.restore();
      }
    }
    const bottom = cam.y + view.h / 2 / cam.zoom + 2;
    if (bottom > y + img.height) {
      ctx.fillStyle = this.groundPattern(ctx);
      ctx.fillRect(Math.floor(left), y + img.height, Math.ceil(right - left) + 2, Math.ceil(bottom - y - img.height));
    }
  }

  private pattern?: CanvasPattern | string;
  /** Tramado de 2×2 tomado de la última fila del prado (continuidad exacta). */
  private groundPattern(ctx: CanvasRenderingContext2D): CanvasPattern | string {
    if (this.pattern) return this.pattern;
    const img = this.img.meadow;
    const c = document.createElement('canvas');
    c.width = 2;
    c.height = 2;
    const g = c.getContext('2d');
    if (g) g.drawImage(img, 0, img.height - 2, 2, 2, 0, 0, 2, 2);
    this.pattern = (g && ctx.createPattern(c, 'repeat')) || '#0e2c2b';
    return this.pattern;
  }

  /**
   * Agua por delante (vista lateral): todo lo que queda bajo la superficie (pilotes, casco,
   * orilla) se ve sumergido, con una línea de superficie brillante. (y) = superficie en el mundo.
   */
  drawWaterFront(ctx: CanvasRenderingContext2D, view: LogicalSize, cam: Camera, y: number, t: number, still = false): void {
    cam.apply(ctx, view);
    const half = view.w / 2 / cam.zoom + 2;
    const left = Math.floor(cam.x - half);
    const width = Math.ceil(half * 2) + 2;
    const bottom = cam.y + view.h / 2 / cam.zoom + 2;
    if (bottom <= y) return;
    ctx.globalAlpha = 0.62;
    ctx.fillStyle = '#0a1d4a';
    ctx.fillRect(left, y + 1, width, bottom - y);
    ctx.globalAlpha = 0.35;
    ctx.fillStyle = '#050e28';
    ctx.fillRect(left, y + 8, width, bottom - y);
    // superficie: línea clara discontinua que se mueve despacio
    ctx.globalAlpha = 0.75;
    ctx.fillStyle = '#8fb6e6';
    const off = still ? 0 : Math.floor(t * 6) % 9;
    for (let x = left - (left % 9) - 9 + off; x < left + width; x += 9) ctx.fillRect(x, y, 5, 1);
    ctx.globalAlpha = 0.35;
    ctx.fillStyle = '#e6a078';
    for (let x = left - (left % 13) - 13 + ((off * 2) % 13); x < left + width; x += 13) ctx.fillRect(x, y + 2, 2, 1);
    ctx.globalAlpha = 1;
  }

  drawReeds(ctx: CanvasRenderingContext2D, view: LogicalSize, cam: Camera, y: number, px = 1.3): void {
    parallax(ctx, view, cam, px, 1, cam.x, y);
    ctx.drawImage(this.img.reeds, 0, y - this.img.reeds.height);
  }

  /** Muelle: (x, deckY) = esquina izquierda a la altura de la tablazón. */
  drawPier(ctx: CanvasRenderingContext2D, view: LogicalSize, cam: Camera, x: number, deckY: number, t: number, still = false): void {
    cam.apply(ctx, view);
    ctx.drawImage(this.img.pier, Math.round(x), Math.round(deckY - this.pierTop));
    for (const [lx, ly] of this.pierLamps) {
      const f = still ? 1 : 0.9 + 0.1 * Math.sin(t * 6 + lx);
      glow(ctx, x + lx, deckY - this.pierTop + ly, 22, 'rgba(255,190,110,0.5)', f);
      glow(ctx, x + lx, deckY - this.pierTop + ly, 7, 'rgba(255,235,180,0.9)', f);
    }
  }

  /** Bote normal en dos capas; (x, y) = centro de la línea de flotación. */
  drawBoat(ctx: CanvasRenderingContext2D, layer: 'back' | 'front', x: number, y: number, mini = false): void {
    const img = mini ? (layer === 'back' ? this.img.boatMiniBack : this.img.boatMiniFront) : layer === 'back' ? this.img.boatBack : this.img.boatFront;
    const ax = img.width / 2;
    const ay = mini ? 10 : 22;
    ctx.drawImage(img, Math.round(x - ax), Math.round(y - ay));
  }
}

// =========================================================================== Biblioteca

export class EnvironmentLibrary {
  private props?: SpriteSheet;
  private mini?: SpriteSheet;
  private gardenInst?: Garden;
  private lakeInst?: Lake;

  constructor(private assets: AssetLoader) {}

  async load(which: 'garden' | 'lake' | 'props'): Promise<void> {
    const urls = which === 'garden' ? GARDEN_ASSETS : which === 'lake' ? LAKE_ASSETS : [propsPng];
    await this.assets.preload(urls);
    if (!this.props) this.props = new SpriteSheet(this.assets.get(propsPng), propsMeta as unknown as SheetMeta);
    if (which === 'lake' && !this.mini) this.mini = new SpriteSheet(this.assets.get(miniPng), miniMeta as unknown as SheetMeta);
  }

  /** Corazón, farolillos, medusas, luna y estrellas. */
  propSheet(): SpriteSheet {
    if (!this.props) throw new Error('props no cargados');
    return this.props;
  }

  coupleMini(): SpriteSheet {
    if (!this.mini) throw new Error('pareja mini no cargada');
    return this.mini;
  }

  garden(): Garden {
    if (!this.gardenInst) this.gardenInst = new Garden(this.assets, this.propSheet());
    return this.gardenInst;
  }

  lake(): Lake {
    if (!this.lakeInst) this.lakeInst = new Lake(this.assets, this.propSheet());
    return this.lakeInst;
  }
}

/** Tamaños de corazón disponibles en la hoja de utilería. */
export const HEART_SIZES = [7, 9, 11, 13, 15, 17, 19, 21, 23, 25, 29, 33] as const;
export function heartFrame(w: number): string {
  let best: number = HEART_SIZES[0];
  for (const s of HEART_SIZES) if (Math.abs(s - w) < Math.abs(best - w)) best = s;
  return `heart.${best}`;
}
