/**
 * Regalo · carta
 * En el jardín: el sobre crema con sello de corazón sale de la caja y flota.
 * Después se convierte en el elemento principal: el sello salta, la solapa se abre,
 * el papel sube y se despliega rodeado de una corona de rosas rosadas, peonías y
 * tulipanes que florecen, con pétalos que caen, destellos cálidos y corazones discretos.
 *
 * Legibilidad: el texto es HTML (accesible, con desplazamiento vertical propio) y está
 * POR ENCIMA del lienzo; flores, pétalos y partículas viven en el lienzo,
 * detrás del papel, así que nunca pueden tapar el texto.
 * No se cierra sola: «Continuar» aparece con discreción tras unos segundos.
 * Texto definitivo en config/texts.ts → carta.
 */
import { glow } from '../../../core/engine/draw';
import { clamp, ease, ramp, rng } from '../../../core/engine/math';
import { SpriteSheet, type SheetMeta } from '../../../core/engine/sprites';
import type { LogicalSize } from '../../../core/pixel-view';
import type { SceneContext } from '../../../core/types';
import type { AppConfig } from '../../../config';
import { el } from '../../../ui';
import type { GiftPiece } from '../gift-view';
import png from './assets/carta.png';
import meta from './assets/carta.json';
import decoPng from './assets/deco.png';
import decoMeta from './assets/deco.json';
import styles from './carta.module.css';

/** Línea de tiempo de la apertura (segundos desde que la carta pasa a primer plano). */
const T = { seal: 0.9, flap: 1.15, rise: 1.6, unfold: 2.2, bloom: 2.6, ready: 5.0 };
const REDUCED = { seal: 0.1, flap: 0.15, rise: 0.2, unfold: 0.3, bloom: 0.3, ready: 1.0 };

export interface LetterHost {
  readonly ctx: SceneContext;
  /** Capa DOM donde se coloca el papel (cubre la escena). */
  readonly layer: HTMLElement;
  readonly reducedMotion: boolean;
  /** Convierte coordenadas de pantalla (CSS) a píxeles lógicos del lienzo. */
  toView(cssX: number, cssY: number): { x: number; y: number };
  /** El papel ya se puede leer con calma: la escena muestra «Continuar». */
  onReady(): void;
}

interface Rect {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}
interface Deco {
  frame: string;
  /** > 0: flor que florece por etapas hasta el fotograma indicado; 0: hoja o capullo. */
  stages: number;
  x: number;
  y: number;
  delay: number;
  phase: number;
}
interface Petal {
  x: number;
  y: number;
  vy: number;
  sway: number;
  phase: number;
  color: number;
}
interface Mote {
  x: number;
  y: number;
  vy: number;
  phase: number;
  heart: boolean;
}

export interface Carta extends GiftPiece {
  open(host: LetterHost): void;
  readonly isOpen: boolean;
  update(dt: number): void;
  /** Dibuja la composición de la carta sobre la escena (en coordenadas de pantalla). */
  drawLetter(g: CanvasRenderingContext2D, view: LogicalSize, t: number): void;
  close(): void;
}

/** Corona de flores alrededor del papel (determinista para un tamaño dado). */
function buildWreath(r: Rect): Deco[] {
  const R = rng(7);
  const out: Deco[] = [];
  const cx = (r.x0 + r.x1) / 2;
  const w = r.x1 - r.x0;
  const h = r.y1 - r.y0;
  // florece del centro superior hacia los lados y hacia abajo
  const delay = (x: number, y: number) => (Math.abs(x - cx) / Math.max(1, w)) * 1.0 + (Math.max(0, y - r.y0) / Math.max(1, h)) * 0.9 + R() * 0.15;
  const add = (frame: string, stages: number, x: number, y: number) =>
    out.push({ frame, stages, x: Math.round(x), y: Math.round(y), delay: delay(x, y), phase: R() * 6.28 });
  const kinds = ['rose', 'peony', 'tulip'] as const;

  // hojas de fondo en las esquinas
  for (const [x, y, sx, sy] of [
    [r.x0, r.y0, -1, -1],
    [r.x1, r.y0, 1, -1],
    [r.x0, r.y1, -1, 1],
    [r.x1, r.y1, 1, 1],
  ] as const) {
    const diag = sx < 0 ? (sy < 0 ? 5 : 3) : sy < 0 ? 7 : 1;
    add(`leaf.${diag}`, 0, x + sx * 9, y + sy * 8);
    add(`leaf.${sx < 0 ? 4 : 0}`, 0, x + sx * 12, y + sy * -4);
    add(`leaf.${sy < 0 ? 6 : 2}`, 0, x + sx * -6, y + sy * 12);
  }
  // laterales: hojas, capullos y flores medianas asomando por detrás del papel
  for (const [x, dir] of [
    [r.x0, -1],
    [r.x1, 1],
  ] as const) {
    const n = Math.max(2, Math.round(h / 26));
    for (let i = 1; i < n; i++) {
      const y = r.y0 + (h * i) / n + (R() - 0.5) * 4;
      add(`leaf.${dir < 0 ? (i % 2 ? 4 : 3) : i % 2 ? 0 : 1}`, 0, x + dir * 6, y - 3);
      if (i % 2) add(`bud.${i % 4 === 1 ? 0 : 1}`, 0, x + dir * 3, y + 5);
      else add(`${i % 4 === 0 ? 'rose' : 'peony'}.2`, 3, x + dir * 2, y);
    }
  }
  // bordes superior e inferior
  for (const [y, dir] of [
    [r.y0, -1],
    [r.y1, 1],
  ] as const) {
    const n = Math.max(3, Math.round(w / 21));
    for (let i = 1; i < n; i++) {
      const x = r.x0 + (w * i) / n + (R() - 0.5) * 3;
      add(`leaf.${dir < 0 ? (i % 2 ? 5 : 7) : i % 2 ? 3 : 1}`, 0, x + w / n / 2, y + dir * 4);
      const kind = kinds[(i + (dir > 0 ? 1 : 0)) % 3];
      if (kind === 'tulip') add('tulip.2', 3, x, dir < 0 ? y + 4 : y + 16);
      else add(`${kind}.3`, 4, x, y + dir * 2);
    }
  }
  // ramilletes de las esquinas: peonía grande + rosa + capullo
  for (const [x, y, sx, sy] of [
    [r.x0, r.y0, -1, -1],
    [r.x1, r.y0, 1, -1],
    [r.x0, r.y1, -1, 1],
    [r.x1, r.y1, 1, 1],
  ] as const) {
    add(`bud.${sy < 0 ? 0 : 1}`, 0, x - sx * 16, y + sy * 7);
    add('rose.3', 4, x - sx * 12, y + sy * 5);
    add('peony.3', 4, x + sx * 3, y + sy * 3);
  }
  // hojas primero; después flores de arriba abajo
  return out.sort((a, b) => (a.stages ? 1 : 0) - (b.stages ? 1 : 0) || a.y - b.y);
}

export function createCarta(config: AppConfig): Carta {
  let sheet!: SpriteSheet;
  let deco!: SpriteSheet;
  let host: LetterHost | null = null;
  let k = 0;
  let tl = T;
  let paper!: HTMLElement;
  let more!: HTMLElement;
  let rect: Rect | null = null;
  let rectKey = '';
  let wreath: Deco[] = [];
  let petals: Petal[] = [];
  let motes: Mote[] = [];
  let view = { x: 200, y: 400 };
  let sealed = false;
  let unfolded = false;
  let ready = false;
  const rand = rng(31);

  function measure(): void {
    if (!host || !paper.isConnected) return;
    const lr = host.layer.getBoundingClientRect();
    // offset*: medidas sin la transformación de la animación de despliegue
    const a = host.toView(lr.left + paper.offsetLeft, lr.top + paper.offsetTop);
    const b = host.toView(lr.left + paper.offsetLeft + paper.offsetWidth, lr.top + paper.offsetTop + paper.offsetHeight);
    const v = host.toView(lr.right, lr.bottom);
    view = { x: v.x, y: v.y };
    const r = { x0: Math.round(a.x), y0: Math.round(a.y), x1: Math.round(b.x), y1: Math.round(b.y) };
    const key = `${r.x0},${r.y0},${r.x1},${r.y1}`;
    if (key !== rectKey) {
      rectKey = key;
      rect = r;
      wreath = buildWreath(r);
    }
  }

  function updateMore(): void {
    const scrollable = paper.scrollHeight > paper.clientHeight + 4;
    const atEnd = paper.scrollTop + paper.clientHeight >= paper.scrollHeight - 6;
    more.hidden = !scrollable || atEnd;
  }

  return {
    id: 'carta',
    assets: [png, decoPng],
    sfx: 'sobre',
    get isOpen() {
      return host !== null;
    },
    load(ctx) {
      sheet = new SpriteSheet(ctx.assets.get(png), meta as unknown as SheetMeta);
      deco = new SpriteSheet(ctx.assets.get(decoPng), decoMeta as unknown as SheetMeta);
    },
    /** Sobre en el jardín: sale de la caja y flota con un brillo suave. */
    draw(g, x, y, t, age) {
      const bob = Math.round(Math.sin(t * 2.2) * 1.2);
      glow(g, x, y - 8, 18, 'rgba(255,230,190,0.55)', clamp(age * 2));
      sheet.draw(g, 'icon', x, y + bob);
    },
    open(h) {
      host = h;
      tl = h.reducedMotion ? REDUCED : T;
      k = 0;
      sealed = unfolded = ready = false;
      rect = null;
      rectKey = '';
      petals = [];
      motes = [];
      const c = config.texts.carta;
      paper = el('article', styles.paper);
      paper.setAttribute('aria-label', c.regionEtiqueta);
      paper.tabIndex = 0;
      const inner = el('div', styles.inner);
      const divider = el('div', styles.divider);
      divider.setAttribute('aria-hidden', 'true');
      inner.append(el('h2', styles.head, c.encabezado), divider, ...c.parrafos.map((p) => el('p', styles.body, p)), el('p', styles.sign, c.firma));
      more = el('div', styles.more);
      more.setAttribute('aria-hidden', 'true');
      more.hidden = true;
      paper.append(inner, more);
      paper.addEventListener('scroll', updateMore, { passive: true });
      h.layer.append(paper);
    },
    update(dt) {
      if (!host) return;
      k += dt;
      if (!sealed && k >= tl.seal) {
        sealed = true;
        host.ctx.audio.sfx('sobre');
      }
      if (!unfolded && k >= tl.unfold) {
        unfolded = true;
        paper.classList.add(styles.open);
        host.ctx.audio.sfx('florecer', { volume: 0.45, delay: 0.4 });
      }
      if (!ready && k >= tl.ready) {
        ready = true;
        host.onReady();
      }
      measure();
      if (unfolded) updateMore();
      if (k < tl.bloom) return;
      // pétalos que caen despacio (detrás del papel)
      if (!host.reducedMotion) {
        if (petals.length < 34 && rand() < dt * 2.6)
          petals.push({ x: rand() * view.x, y: -4, vy: 7 + rand() * 6, sway: 4 + rand() * 6, phase: rand() * 6.28, color: Math.floor(rand() * 3) });
        for (const p of petals) p.y += p.vy * dt;
        petals = petals.filter((p) => p.y < view.y + 6);
      }
      // destellos cálidos y corazones discretos que suben lentamente
      if (motes.length < (host.reducedMotion ? 10 : 24) && (host.reducedMotion || rand() < dt * 6)) {
        const heart = rand() < 0.22;
        motes.push({ x: rand() * view.x, y: view.y * (0.25 + rand() * 0.75), vy: heart ? 5 : 3 + rand() * 3, phase: rand() * 6.28, heart });
      }
      if (!host.reducedMotion) for (const m of motes) m.y -= m.vy * dt;
      motes = motes.filter((m) => m.y > -6);
    },
    drawLetter(g, v, t) {
      if (!host) return;
      const still = host.reducedMotion;
      g.setTransform(1, 0, 0, 1, 0, 0);
      // fondo: el jardín se oscurece hacia un azul ciruela nocturno con luz cálida
      const dim = ramp(k, 0, 0.7, ease.outQuad);
      g.globalAlpha = 0.8 * dim;
      g.fillStyle = '#0d0a26';
      g.fillRect(0, 0, v.w, v.h);
      g.globalAlpha = 1;
      const r = rect ?? { x0: v.w * 0.1, y0: v.h * 0.15, x1: v.w * 0.9, y1: v.h * 0.75 };
      const cx = Math.round((r.x0 + r.x1) / 2);
      const cy = Math.round((r.y0 + r.y1) / 2);
      const big = Math.max(r.x1 - r.x0, r.y1 - r.y0);
      glow(g, cx, cy, big * 0.95, 'rgba(230,160,120,0.40)', dim);
      glow(g, cx, r.y0, big * 0.55, 'rgba(243,165,196,0.32)', dim);
      // destellos y corazones (al fondo)
      for (const m of motes) {
        const tw = 0.5 + 0.5 * Math.sin(t * 3 + m.phase);
        if (m.heart) deco.draw(g, 'heart.0', m.x + Math.sin(t + m.phase) * 2, m.y, { alpha: 0.5 });
        else deco.draw(g, `spark.${Math.min(2, Math.floor(tw * 3))}`, m.x, m.y, { alpha: 0.3 + tw * 0.55 });
      }
      // sobre: se abre y deja salir el papel
      if (k < tl.unfold + 0.7) {
        const z = Math.max(1, Math.min(3, Math.floor(Math.min(v.w / 80, v.h / 120))));
        let f = 'closed';
        if (k >= tl.seal) f = 'seal_off';
        if (k >= tl.flap) f = 'flap.0';
        if (k >= tl.flap + 0.2) f = 'flap.1';
        if (k >= tl.rise) f = 'letter.0';
        if (k >= tl.rise + 0.2) f = 'letter.1';
        if (k >= tl.rise + 0.4) f = 'letter.2';
        const a = 1 - ramp(k, tl.unfold, tl.unfold + 0.6);
        const ey = cy + 24 * z;
        glow(g, cx, ey - 20 * z, 40 * z, 'rgba(255,236,200,0.35)', a);
        const wob = k < tl.seal && !still ? Math.round(Math.sin(t * 18) * 0.6) : 0;
        sheet.draw(g, f, cx + wob, ey, { scale: z, alpha: a });
        if (k >= tl.seal && k < tl.seal + 0.9) {
          const p = ramp(k, tl.seal, tl.seal + 0.9, ease.outQuad);
          sheet.draw(g, 'seal', cx + (8 + p * 16) * z, ey - (36 + p * 22 - p * p * 18) * z, { scale: z, alpha: 1 - p });
        }
      }
      // corona de flores: florecen alrededor del papel
      for (const d of wreath) {
        const kk = k - tl.bloom - (still ? 0 : d.delay);
        if (!(kk >= 0)) continue;
        const sway = still ? 0 : Math.round(Math.sin(t * 0.9 + d.phase) * 0.7);
        if (d.stages === 0) {
          deco.draw(g, d.frame, d.x + sway, d.y, { alpha: clamp(kk / 0.35) });
        } else {
          const dot = d.frame.lastIndexOf('.');
          const last = Number(d.frame.slice(dot + 1));
          const stage = still ? last : Math.min(last, Math.floor(kk / 0.13));
          deco.draw(g, `${d.frame.slice(0, dot)}.${stage}`, d.x + sway, d.y, { alpha: clamp(kk / 0.15) });
        }
      }
      // pétalos (detrás del papel: el texto queda siempre limpio)
      for (const p of petals) {
        const x = p.x + Math.sin(t * 1.3 + p.phase) * p.sway;
        deco.draw(g, `petal.${p.color}.${Math.floor(t * 4 + p.phase) % 4}`, x, p.y, { alpha: 0.9 });
      }
    },
    close() {
      host = null;
      petals = [];
      motes = [];
      wreath = [];
    },
  };
}
