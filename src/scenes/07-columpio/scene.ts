/**
 * 07 · Columpio al amanecer (final definitivo, bucle permanente)
 *
 * Cámara fija detrás de la pareja: Sergio y Cielo, de espaldas, sentados juntos en un
 * columpio de madera que cuelga de la rama de un gran árbol. Él la rodea con el brazo
 * y ella apoya la cabeza en su hombro. Delante, un amanecer sobre montañas y un lago.
 *
 * Todo se anima con bucles independientes de distinta duración (sin estado que crezca):
 *   columpio 7,4 s · respiración 5,2 s / 4,4 s · melena 6 fotogramas · falda · copas del
 *   árbol · flores y hierba · nubes · pájaros · ondas y destellos del lago · pétalos y
 *   motas de luz (cantidad fija). El sol se queda en el horizonte: el amanecer no avanza.
 * Textos «Cielo y Sergio» / «Estoy feliz de haberte conocido.» arriba, permanentes.
 * Sin botones ni cierre: solo el control de audio global.
 */
import { glow } from '../../core/engine/draw';
import { rng } from '../../core/engine/math';
import { SpriteSheet, type SheetMeta } from '../../core/engine/sprites';
import { PixelStage } from '../../core/engine/stage';
import type { SceneContext, SceneModule } from '../../core/types';
import dawnMeta from './assets/dawn.json';
import dawnPng from './assets/dawn.png';
import hillPng from './assets/hill.png';
import lakePng from './assets/lake.png';
import mountainsPng from './assets/mountains.png';
import skyPng from './assets/sky.png';
import styles from './columpio.module.css';
import { ROPE_DX, SUN, branchCenter, layout, pivotY, type Layout } from './layout';

const TAU = Math.PI * 2;
const IMG_X = -480;
const SKY_TOP = '#6f7fc8';
const HILL_Y = 54;

/** Duraciones de los bucles (s): primos entre sí para que nunca coincidan. */
export const LOOPS = { swing: 7.4, breathS: 5.2, breathC: 4.4, hair: 3.3, skirt: 2.9, head: 6.1 } as const;

interface Petal {
  x: number;
  speed: number;
  sway: number;
  freq: number;
  ph: number;
  col: number;
  off: number;
}
interface Mote {
  x: number;
  y: number;
  r: number;
  f: number;
  ph: number;
}
interface Cloud {
  i: number;
  x: number;
  y: number;
  v: number;
}

export function createColumpio(): SceneModule {
  let ctx!: SceneContext;
  let st!: PixelStage;
  let sheet!: SpriteSheet;
  let sky!: CanvasImageSource;
  let mountains!: CanvasImageSource;
  let lakeImg!: CanvasImageSource;
  let hill!: CanvasImageSource;
  const r = rng(77);
  const petals: Petal[] = Array.from({ length: 22 }, () => ({
    x: r(),
    speed: 7 + r() * 6,
    sway: 4 + r() * 7,
    freq: 0.6 + r() * 0.9,
    ph: r() * TAU,
    col: Math.floor(r() * 3),
    off: r(),
  }));
  const motes: Mote[] = Array.from({ length: 34 }, () => ({ x: r(), y: r(), r: 8 + r() * 14, f: 0.05 + r() * 0.08, ph: r() * TAU }));
  const clouds: Cloud[] = [
    { i: 4, x: -300, y: -150, v: 1.1 },
    { i: 0, x: 120, y: -118, v: 1.6 },
    { i: 3, x: -60, y: -86, v: 2.1 },
    { i: 1, x: 260, y: -64, v: 2.6 },
    { i: 5, x: -230, y: -52, v: 3.0 },
    { i: 2, x: 40, y: -176, v: 0.8 },
    { i: 6, x: -140, y: -40, v: 3.4 },
  ];
  // flores alrededor del columpio: [tipo, x, y]; fila trasera antes de la pareja, delantera después
  const backFlowers: [string, number, number][] = [
    ['daisies', -60, 140], ['roses', -44, 143], ['lavender', 44, 141], ['tulips', 60, 144],
    ['wild', -84, 139], ['roses', 82, 140], ['grass', -12, 142], ['wild', 14, 143],
  ];
  const frontFlowers: [string, number, number][] = [
    ['roses', -70, 158], ['tulips', -40, 163], ['lavender', -96, 165], ['daisies', 36, 161],
    ['roses', 66, 159], ['wild', 98, 164], ['grass', -8, 166], ['tulips', 128, 160], ['daisies', -128, 161],
  ];

  /** Dibuja una imagen ancha centrada en x = 0 y la prolonga en espejo si la vista es más ancha. */
  function band(g: CanvasRenderingContext2D, img: CanvasImageSource, y: number, w: number, L: Layout): void {
    g.drawImage(img, IMG_X, y);
    let x = IMG_X;
    let flip = true;
    while (x > L.left) {
      x -= w;
      drawMaybeFlipped(g, img, x, y, w, flip);
      flip = !flip;
    }
    x = IMG_X + w;
    flip = true;
    while (x < L.right) {
      drawMaybeFlipped(g, img, x, y, w, flip);
      x += w;
      flip = !flip;
    }
  }
  function drawMaybeFlipped(g: CanvasRenderingContext2D, img: CanvasImageSource, x: number, y: number, w: number, flip: boolean): void {
    if (!flip) {
      g.drawImage(img, x, y);
      return;
    }
    g.save();
    g.translate(x + w, y);
    g.scale(-1, 1);
    g.drawImage(img, 0, 0);
    g.restore();
  }

  /** Fotograma en vaivén 0,1,2,1 con su propio ritmo. */
  const pingPong = (t: number, fps: number, ph: number) => [0, 1, 2, 1][Math.floor(t * fps + ph) & 3];

  function rope(g: CanvasRenderingContext2D, x0: number, y0: number, x1: number, y1: number): void {
    const n = Math.max(1, y1 - y0);
    for (let i = 0; i <= n; i++) {
      const y = y0 + i;
      const x = Math.round(x0 + ((x1 - x0) * i) / n);
      g.fillStyle = i % 3 === 0 ? '#a8865c' : '#d8b98a';
      g.fillRect(x, y, 1, 1);
      g.fillStyle = '#7a5c3e';
      g.fillRect(x + 1, y, 1, 1);
    }
  }

  return {
    async mount(c) {
      ctx = c;
      st = new PixelStage(c, styles.overlay);
      sheet = new SpriteSheet(c.assets.get(dawnPng), dawnMeta as unknown as SheetMeta);
      sky = c.assets.get(skyPng);
      mountains = c.assets.get(mountainsPng);
      lakeImg = c.assets.get(lakePng);
      hill = c.assets.get(hillPng);
      const tx = c.config.texts.columpio;
      const title = document.createElement('h1');
      title.className = styles.title;
      title.textContent = tx.titulo;
      const phrase = document.createElement('p');
      phrase.className = styles.phrase;
      phrase.textContent = tx.frase;
      const tm = c.config.timings.columpio;
      st.overlay.style.setProperty('--t-title', `${tm.titulo}s`);
      st.overlay.style.setProperty('--t-phrase', `${tm.frase}s`);
      st.overlay.append(title, phrase);
    },

    enter() {
      const still = ctx.reducedMotion;
      ctx.audio.music('columpio', { fade: 4 });
      ctx.audio.ambience('amanecer', { fade: 4 });

      st.run(
        () => {
          /* todo se deriva del tiempo: no hay estado que crezca */
        },
        (g, t) => {
          const v = st.view;
          const L = layout(v);
          const cam = st.cam;
          cam.zoom = 1;
          cam.x = L.camX;
          cam.y = L.camY;
          const T = still ? 0 : t;
          cam.apply(g, v);

          // ---------- cielo, sol, nubes, pájaros
          g.fillStyle = SKY_TOP;
          g.fillRect(Math.floor(L.left) - 1, Math.floor(L.top) - 1, v.w + 2, -320 - L.top + 2);
          band(g, sky, -320, 960, L);
          const pulse = 0.5 + 0.5 * Math.sin(T * (TAU / 9.7));
          glow(g, SUN.x, SUN.y, 120, 'rgba(255,214,150,0.35)', 0.8 + 0.2 * pulse);
          glow(g, SUN.x, SUN.y, 34, 'rgba(255,240,200,0.75)', 0.85 + 0.15 * pulse);
          sheet.draw(g, 'sun', SUN.x, SUN.y);
          const span = v.w + 420;
          for (const cl of clouds) {
            const x = ((((cl.x + T * cl.v - L.left + 210) % span) + span) % span) + L.left - 210;
            sheet.draw(g, `cloud.${cl.i}`, Math.round(x), cl.y);
          }
          for (const fl of [
            { p: 64, o: 0, y: -96, dir: -1, n: 4 },
            { p: 83, o: 37, y: -128, dir: 1, n: 3 },
          ]) {
            const k = (T + fl.o) % fl.p;
            const travel = k * 11;
            if (travel > v.w + 80) continue;
            for (let i = 0; i < fl.n; i++) {
              const bx = fl.dir < 0 ? L.right + 20 - travel + i * 9 : L.left - 20 + travel - i * 9;
              const by = fl.y + (i % 2) * 4 + i * 2 + Math.round(Math.sin(T * 1.3 + i) * 1.5);
              sheet.draw(g, `bird.${Math.floor(T * 5 + i * 1.7) % 3}`, Math.round(bx), by, { flip: fl.dir > 0 });
            }
          }

          // ---------- montañas y lago (destellos y ondas animados)
          band(g, mountains, -120, 960, L);
          band(g, lakeImg, 0, 960, L);
          g.globalCompositeOperation = 'lighter';
          for (let y = 1; y < 56; y++) {
            const half = 3 + y * 0.55;
            for (let j = 0; j < 2; j++) {
              const slot = Math.floor(T * 1.7 + y * 0.37 + j * 0.5);
              const h = Math.sin(y * 12.9898 + slot * 78.233 + j * 4.1) * 43758.5453;
              const fr = h - Math.floor(h);
              const life = (T * 1.7 + y * 0.37 + j * 0.5) % 1;
              g.globalAlpha = Math.sin(life * Math.PI) * (0.9 - y / 90);
              g.fillStyle = fr > 0.5 ? '#fff2c8' : '#ffd890';
              g.fillRect(Math.round(SUN.x + (fr * 2 - 1) * half), y, 1 + (j === 0 && y > 20 ? 1 : 0), 1);
            }
          }
          g.globalCompositeOperation = 'source-over';
          for (let k = 0; k < 46; k++) {
            const y = 2 + ((k * 7) % 52);
            const len = 3 + (k % 5);
            const sp = (k % 2 ? 1 : -1) * (1.2 + (k % 3) * 0.5);
            const w = v.w + 40;
            const x = ((((k * 97 + T * sp) % w) + w) % w) + L.left - 20;
            g.globalAlpha = 0.18 + 0.12 * Math.sin(T * 0.8 + k);
            g.fillStyle = k % 3 ? '#fff0d6' : '#cdbbf0';
            g.fillRect(Math.round(x), y, len, 1);
          }
          g.globalAlpha = 1;

          // ---------- ladera, tronco y sombra del columpio
          band(g, hill, HILL_Y, 960, L);
          if (L.bottom > HILL_Y + 140) {
            g.fillStyle = '#2f4c40';
            g.fillRect(Math.floor(L.left), HILL_Y + 140, v.w + 1, L.bottom - HILL_Y - 140 + 1);
          }
          const sw = still ? 0 : Math.sin(T * (TAU / LOOPS.swing));
          const sx = Math.round(sw * 3);
          const sy = L.seatY;
          const gy = L.groundY - 146; // desplazamiento de las flores respecto al suelo de referencia
          g.globalAlpha = 0.22;
          g.fillStyle = '#1d2f2a';
          for (let i = -30; i <= 30; i++) {
            const k = 1 - (i / 30) ** 2;
            g.fillRect(sx + i, L.groundY - (k > 0.5 ? 1 : 0), 1, k > 0.5 ? 3 : 1);
          }
          g.globalAlpha = 1;
          for (const [kind, fx, fy] of backFlowers) {
            sheet.draw(g, `fl.${kind}.${pingPong(T, 1.4 + (fx & 3) * 0.15, fx * 0.13)}`, fx, fy + gy);
          }
          sheet.draw(g, 'trunk', L.trunkX, L.groundY + 6);

          // ---------- copa trasera, rama, nudos y copa delantera
          const step = 104;
          const n = Math.ceil((v.w + 220) / step) + 1;
          const base = Math.floor((L.left - 110) / step);
          for (let i = 0; i < n; i++) {
            const id = base + i;
            const k = ((id % 6) + 6) % 6;
            const x = id * step + ((id * 37) % 23);
            const y = L.backLeafY + ((id * 13) % 11) - 5;
            sheet.draw(g, `leaf.${k}.${pingPong(T, 1.1 + k * 0.13, id * 0.7)}`, x, y);
          }
          sheet.draw(g, 'branch', L.trunkX - 4, L.branchY);
          const pl = pivotY(L, -ROPE_DX);
          const pr = pivotY(L, ROPE_DX - 1);
          rope(g, -ROPE_DX, pl, sx - ROPE_DX, sy + 6);
          rope(g, ROPE_DX - 1, pr, sx + ROPE_DX - 1, sy + 6);
          sheet.draw(g, 'ropeloop', -ROPE_DX, pl);
          sheet.draw(g, 'ropeloop', ROPE_DX - 1, pr);
          // brotes que cuelgan de la rama (nunca junto a las cuerdas)
          for (let x = L.trunkX + 44; x < L.right + 10; x += 29) {
            if (Math.abs(x + ROPE_DX) < 9 || Math.abs(x - ROPE_DX) < 9) continue;
            const k = ((x * 7) >>> 0) % 4;
            const y = Math.round(L.branchY + branchCenter(x - L.trunkX) + 4);
            sheet.draw(g, `sprig.${k}.${pingPong(T, 1.0 + k * 0.17, x * 0.05)}`, x, y);
          }
          for (let i = 0; i < n; i++) {
            const id = base + i;
            if (id % 2 === 0) continue;
            const x = id * step + 52 + ((id * 29) % 19);
            if (Math.abs(x) < 92) continue; // nunca tapar los nudos del columpio
            const k = ((id * 5) % 6 + 6) % 6;
            sheet.draw(g, `leaf.${k}.${pingPong(T, 1.3 + k * 0.11, id * 1.3)}`, x, L.frontLeafY + ((id * 7) % 9));
          }
          // copa encima del tronco
          sheet.draw(g, `leaf.2.${pingPong(T, 1.2, 3.1)}`, L.trunkX + 6, L.backLeafY + 12);

          // ---------- pareja (capas independientes) y asiento
          const bS = still ? 0 : Math.sin(T * (TAU / LOOPS.breathS)) > 0.3 ? -1 : 0;
          const bC = still ? 0 : Math.sin(T * (TAU / LOOPS.breathC) + 1.7) > 0.3 ? -1 : 0;
          const hairF = still ? 0 : Math.floor((T / LOOPS.hair) * 6) % 6;
          const skirtF = still ? 0 : Math.floor((T / LOOPS.skirt) * 6) % 6;
          const headF = still ? 0 : [0, 0, 1, 0, 0, 3][Math.floor((T / LOOPS.head) * 6) % 6];
          sheet.draw(g, 'cp.s_body', sx, sy + bS);
          sheet.draw(g, `cp.s_head.${headF}`, sx, sy + bS);
          sheet.draw(g, `cp.c_body.${skirtF}`, sx, sy + bC);
          sheet.draw(g, `cp.c_hair.${hairF}`, sx, sy + bC);
          sheet.draw(g, 'cp.s_arm', sx, sy + bS);
          sheet.draw(g, 'cp.c_head', sx, sy + bC);
          sheet.draw(g, 'seat', sx, sy);

          // ---------- primer plano: flores, hierba, pétalos y motas de luz
          for (const [kind, fx, fy] of frontFlowers) {
            sheet.draw(g, `fl.${kind}.${pingPong(T, 1.2 + (fx & 3) * 0.17, fx * 0.11)}`, fx, fy + gy);
          }
          for (let x = Math.floor(L.left / 26) * 26; x < L.right + 26; x += 26) {
            sheet.draw(g, `fl.grass.${pingPong(T, 1.5, x * 0.07)}`, x + 8, Math.round(L.bottom) + 3);
          }
          const fallTop = L.branchY - 6;
          const fallH = L.bottom + 6 - fallTop;
          for (const p of petals) {
            const k = ((T * p.speed) / fallH + p.off) % 1;
            const y = fallTop + k * fallH;
            const x = L.left + p.x * v.w + Math.sin(T * p.freq + p.ph) * p.sway + k * 18;
            const a = Math.min(1, k / 0.08, (1 - k) / 0.08);
            if (a <= 0) continue;
            sheet.draw(g, `petal.${p.col}.${Math.floor(T * 3 + p.ph) & 3}`, Math.round(x), Math.round(y), { alpha: a });
          }
          g.globalCompositeOperation = 'lighter';
          for (const m of motes) {
            const x = L.left + ((m.x * v.w + Math.sin(T * m.f * 3 + m.ph) * m.r + T * 1.5) % v.w);
            const y = -30 + m.y * 170 + Math.sin(T * m.f * 2 + m.ph * 1.3) * m.r * 0.6;
            g.globalAlpha = 0.25 + 0.5 * (0.5 + 0.5 * Math.sin(T * (0.9 + m.f * 6) + m.ph));
            g.fillStyle = m.ph > 3 ? '#fff3c8' : '#ffd6e6';
            g.fillRect(Math.round(x), Math.round(y), 1, 1);
          }
          g.globalAlpha = 1;
          g.globalCompositeOperation = 'source-over';
        },
      );
    },

    exit() {},

    dispose() {},
  };
}
