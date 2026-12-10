/**
 * 08 · Muelle
 * Caminan de la mano por el muelle de madera (pasos sobre tablas). Al final, Sergio
 * baja primero al bote y se sienta; luego baja Cielo y se sienta frente a él.
 * El casco delantero tapa las piernas (oclusión correcta); el bote se balancea.
 */
import type { Character, CoupleSprite } from '../../characters';
import { ease, lerp, quad, ramp } from '../../core/engine/math';
import { PixelStage, contactShadow } from '../../core/engine/stage';
import type { SceneContext, SceneModule } from '../../core/types';
import type { LogicalSize } from '../../core/pixel-view';
import type { Lake } from '../../environments';
import { seatedFeet } from './layout';
import styles from './muelle.module.css';

const DECK = 30;
const PIER_X = 150;
const WATER = 60;
const BOAT_X = 610;
const HALF = 13;
const X0 = 90;
const STOP = BOAT_X - 4;
/** Fin del prado (el muelle empieza en PIER_X y apoya sobre la orilla). */
const SHORE_END = PIER_X + 36;

export function createMuelle(): SceneModule {
  let ctx!: SceneContext;
  let st!: PixelStage;
  let lake!: Lake;
  let couple!: CoupleSprite;
  let sergio!: Character;
  let cielo!: Character;
  let bump = -10;
  let done = false;
  const fired = new Set<string>();

  const once = (k: string, fn: () => void) => {
    if (!fired.has(k)) {
      fired.add(k);
      fn();
    }
  };

  return {
    async mount(c) {
      ctx = c;
      await Promise.all([c.characters.load(), c.environments.load('lake')]);
      st = new PixelStage(c, styles.overlay);
      lake = c.environments.lake();
      couple = c.characters.couple();
      sergio = c.characters.create('sergio');
      cielo = c.characters.create('cielo');
      const d = document.createElement('p');
      d.className = styles.srOnly;
      d.textContent = c.config.texts.muelle.descripcion;
      st.overlay.append(d);
    },

    enter() {
      const tm = ctx.config.timings.muelle;
      const reduced = ctx.reducedMotion;
      ctx.audio.music('farolillos');
      ctx.audio.ambience('lago');

      st.run(
        (dt, t) => {
          const v = st.view;
          st.cam.zoom = Math.max(1, Math.min(3, Math.floor(Math.min(v.w / 96, v.h / 140))));
          const mid = lerp(X0, STOP, ramp(t, 0, tm.caminar, ease.inOutSine));
          st.cam.x = Math.round(Math.min(mid, BOAT_X));
          st.cam.y = Math.round(DECK - 4 + (v.h * 0.06) / st.cam.zoom);
          if (t > 1.2) once('pasos1', () => ctx.audio.sfx('pasos'));
          if (t > 4.8) once('pasos2', () => ctx.audio.sfx('pasos'));
          if (t >= tm.sube1 + 0.7) once('bote1', () => ((bump = t), ctx.audio.sfx('subirBote')));
          if (t >= tm.sube2 + 0.7) once('bote2', () => ((bump = t), ctx.audio.sfx('subirBote', { rate: 1.08 })));
          if (!done && t >= tm.fin) {
            done = true;
            ctx.complete({ transition: 'crossfade' });
          }
          couple.update(dt);
          sergio.update(dt);
          cielo.update(dt);
          void reduced;
        },
        (g, t) => {
          const v = st.view;
          const cam = st.cam;
          const tm = ctx.config.timings.muelle;
          lake.drawBack(g, v, cam, t, { still: ctx.reducedMotion, islandX: 680 });
          cam.apply(g, v);
          // orilla: el prado (continuo hasta el borde izquierdo de la pantalla) termina en
          // un talud de tierra que entra en el agua bajo el inicio del muelle
          drawShore(g, v);
          cam.apply(g, v);
          lake.drawPier(g, v, cam, PIER_X, DECK, t, ctx.reducedMotion);
          // balanceo del bote (más fuerte al subir alguien)
          const k = t - bump;
          const rock = ctx.reducedMotion ? 0 : Math.round(Math.sin(t * 1.7) * 0.8 + (k >= 0 && k < 1.6 ? Math.sin(k * 9) * 2 * (1 - k / 1.6) : 0));
          const wy = WATER + rock;
          // personajes
          const walking = t < tm.caminar;
          const mid = lerp(X0, STOP, ramp(t, 0, tm.caminar, ease.inOutSine));
          lake.drawBoat(g, 'back', BOAT_X, wy);
          // reflejo oscuro del bote
          g.globalAlpha = 0.25;
          g.fillStyle = '#020611';
          g.fillRect(BOAT_X - 38, wy + 5, 76, 3);
          g.globalAlpha = 1;
          if (walking) {
            contactShadow(g, mid, DECK, 44, 0.3);
            couple.draw(g, 'walk', Math.round(mid), DECK, ctx.reducedMotion ? { index: 0 } : {});
          } else {
            drawPerson(g, sergio, t, tm.sube1, STOP - HALF, 'L', wy, false);
            drawPerson(g, cielo, t, tm.sube2, STOP + HALF, 'R', wy, true);
          }
          lake.drawBoat(g, 'front', BOAT_X, wy);
          // superficie del agua por delante: pilotes, casco y talud quedan sumergidos
          lake.drawWaterFront(g, v, cam, WATER + 1, t, ctx.reducedMotion);
          lake.drawReeds(g, v, cam, WATER + 70, 1.4);
        },
      );
    },

    exit() {},
    dispose() {},
  };

  /** Borde del talud de la orilla a la altura y (mundo). */
  function bankX(y: number): number {
    if (y <= DECK + 3) return SHORE_END;
    return Math.round(lerp(SHORE_END, SHORE_END - 22, (y - DECK - 3) / (WATER + 5 - DECK - 3)));
  }

  function drawShore(g: CanvasRenderingContext2D, v: LogicalSize): void {
    const cam = st.cam;
    const left = Math.floor(cam.x - v.w / 2 / cam.zoom) - 4;
    cam.apply(g, v);
    g.save();
    g.beginPath();
    g.moveTo(left, DECK - 20);
    g.lineTo(SHORE_END, DECK - 20);
    for (let y = DECK + 3; y <= WATER + 5; y++) g.lineTo(bankX(y), y);
    g.lineTo(left, WATER + 5);
    g.closePath();
    g.clip();
    lake.drawMeadow(g, v, cam, DECK - 14);
    g.restore();
    cam.apply(g, v);
    // talud de tierra con piedras
    for (let y = DECK + 3; y <= WATER + 5; y++) {
      const x = bankX(y);
      g.fillStyle = '#2b1f1a';
      g.fillRect(x - 4, y, 4, 1);
      g.fillStyle = (y - DECK) % 3 === 0 ? '#5a3f2c' : '#3d2b21';
      g.fillRect(x - 2, y, 2, 1);
    }
    g.fillStyle = '#6b6f7a';
    for (const [dx, y] of [
      [-3, DECK + 9],
      [-5, DECK + 18],
      [-2, WATER - 2],
    ] as const) {
      const x = bankX(y) + dx;
      g.fillRect(x, y, 3, 2);
      g.fillStyle = '#9aa0ad';
      g.fillRect(x, y, 1, 1);
      g.fillStyle = '#6b6f7a';
    }
  }

  /** Dibuja a un personaje en el muelle, saltando al bote o sentado. */
  function drawPerson(
    g: CanvasRenderingContext2D,
    ch: Character,
    t: number,
    start: number,
    deckX: number,
    side: 'L' | 'R',
    wy: number,
    isCielo: boolean,
  ): void {
    const seat = seatedFeet(BOAT_X, wy, side);
    const p = ramp(t, start, start + 0.7, ease.inOutQuad);
    if (p <= 0) {
      ch.flip = false;
      ch.setPose('stand_r').setExpression(isCielo ? 'smile' : 'happy');
      contactShadow(g, deckX, DECK, 22, 0.3);
      ch.draw(g, deckX, DECK);
    } else if (p < 1) {
      ch.flip = false;
      ch.setPose('step_r').setExpression('surprised');
      ch.draw(g, Math.round(lerp(deckX, seat.x, p)), Math.round(quad(DECK, DECK - 8, seat.y, p)));
    } else {
      // sentados frente a frente: Cielo mira a la izquierda
      ch.flip = isCielo;
      const after = t - (start + 0.7);
      ch.setPose('sit_r').setExpression(after < 0.8 ? 'happy' : isCielo ? 'blush' : 'soft');
      ch.draw(g, seat.x, seat.y);
    }
  }
}
