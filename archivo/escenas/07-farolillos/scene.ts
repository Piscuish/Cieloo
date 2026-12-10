/**
 * 07 · Farolillos
 * Caminan de la mano por el prado junto al lago al anochecer (la cámara los sigue).
 * Se detienen y sueltan dos farolillos de papel con luz cálida; otros farolillos
 * virtuales se elevan a su alrededor. La cámara sube con ellos, cruza una estrella
 * fugaz y vuelve a bajar; siguen caminando hacia el muelle. Sin minijuegos.
 */
import type { Character, CoupleSprite } from '../../characters';
import { drawShootingStar, glow } from '../../core/engine/draw';
import { ease, lerp, ramp, rng } from '../../core/engine/math';
import { PixelStage, contactShadow } from '../../core/engine/stage';
import type { SceneContext, SceneModule } from '../../core/types';
import type { Lake } from '../../environments';
import styles from './farolillos.module.css';

const GROUND = 46; // línea de los pies (mundo)
const X0 = 150;
const STOP = 400;
const X1 = 640;
/** En el sprite de pareja, Sergio está 13 px a la izquierda del ancla y Cielo 13 px a la derecha. */
const HALF = 13;

interface Lantern {
  x: number;
  y: number;
  vx: number;
  vy: number;
  ph: number;
  small: boolean;
  born: number;
}

export function createFarolillos(): SceneModule {
  let ctx!: SceneContext;
  let st!: PixelStage;
  let lake!: Lake;
  let couple!: CoupleSprite;
  let sergio!: Character;
  let cielo!: Character;
  let lanterns: Lantern[] = [];
  let released = false;
  let done = false;
  let starPlayed = false;
  const r = rng(808);
  let mid = X0;

  function spawnSky(n: number, t: number): void {
    for (let i = 0; i < n; i++) {
      lanterns.push({
        x: STOP + (r() - 0.5) * 520,
        y: GROUND + 10 - r() * 60,
        vx: (r() - 0.5) * 3,
        vy: -(6 + r() * 7),
        ph: r() * 10,
        small: r() < 0.55,
        born: t + r() * 3,
      });
    }
  }

  return {
    async mount(c) {
      ctx = c;
      await Promise.all([c.characters.load(), c.environments.load('lake')]);
      st = new PixelStage(c, styles.overlay);
      lake = c.environments.lake();
      couple = c.characters.couple();
      sergio = c.characters.create('sergio');
      cielo = c.characters.create('cielo');
      sergio.setPose('release_r').setExpression('happy');
      cielo.setPose('release_r').setExpression('happy');
      const d = document.createElement('p');
      d.className = styles.srOnly;
      d.textContent = c.config.texts.farolillos.descripcion;
      st.overlay.append(d);
    },

    enter() {
      const tm = ctx.config.timings.farolillos;
      const reduced = ctx.reducedMotion;
      ctx.audio.music('farolillos', { fade: 2.5 });
      ctx.audio.ambience('lago', { fade: 3 });

      st.run(
        (dt, t) => {
          const v = st.view;
          const z = Math.max(1, Math.min(3, Math.floor(Math.min(v.w / 88, v.h / 140))));
          st.cam.zoom = z;
          // caminar → parar a soltar → seguir
          const walk1 = ramp(t, 0, tm.caminar, ease.inOutSine);
          const walk2 = ramp(t, tm.fin - 4.2, tm.fin, ease.inQuad);
          mid = t < tm.fin - 4.2 ? lerp(X0, STOP, reduced ? 1 : walk1) : lerp(STOP, X1, walk2);
          // cámara: sigue a la pareja y sube con los farolillos
          const up = ramp(t, tm.soltar + 0.5, tm.subir, ease.inOutCubic) - ramp(t, tm.estrella + 0.6, tm.fin - 3.6, ease.inOutCubic);
          st.cam.x = Math.round(mid);
          st.cam.y = Math.round(lerp(GROUND - 28 + (v.h * 0.1) / z, -150, reduced ? 0 : up));
          if (!released && t >= tm.soltar) {
            released = true;
            ctx.audio.sfx('farolillo');
            const hs = sergio.point('hold', STOP - HALF, GROUND)!;
            const hc = cielo.point('hold', STOP + HALF, GROUND)!;
            for (const h of [hs, hc]) lanterns.push({ x: h.x, y: h.y, vx: 0, vy: -9, ph: r() * 6, small: false, born: t });
            spawnSky(reduced ? 10 : 26, t);
          }
          if (!starPlayed && t >= tm.estrella) {
            starPlayed = true;
            ctx.audio.sfx('estrella', { volume: 0.45 });
          }
          for (const l of lanterns) {
            if (t < l.born) continue;
            l.x += (l.vx + Math.sin(t * 0.7 + l.ph) * 2) * dt;
            l.y += l.vy * dt * (reduced ? 0.6 : 1);
          }
          couple.update(dt);
          sergio.update(dt);
          cielo.update(dt);
          if (!done && t >= tm.fin) {
            done = true;
            ctx.complete({ transition: 'crossfade' });
          }
        },
        (g, t) => {
          const v = st.view;
          const cam = st.cam;
          const tm = ctx.config.timings.farolillos;
          lake.drawBack(g, v, cam, t, { still: ctx.reducedMotion, islandX: 520 });
          // estrella fugaz (pantalla)
          if (t >= tm.estrella && t < tm.estrella + 1.4) {
            const p = (t - tm.estrella) / 1.4;
            g.setTransform(1, 0, 0, 1, 0, 0);
            drawShootingStar(g, v.w * (0.85 - p * 0.6), v.h * (0.08 + p * 0.18), -1, 0.32, 22, 1 - p * 0.6);
          }
          // farolillos lejanos (detrás del prado)
          cam.apply(g, v);
          drawLanterns(g, t, true);
          g.fillStyle = '#0b2424';
          g.fillRect(cam.x - 2000, GROUND + 90, 4000, 2000);
          lake.drawMeadow(g, v, cam, GROUND - 14);
          const stopped = t >= tm.caminar && t < tm.fin - 4.2;
          if (stopped) {
            contactShadow(g, STOP - HALF, GROUND, 22);
            contactShadow(g, STOP + HALF, GROUND, 22);
            sergio.setPose(t < tm.soltar ? 'release_r' : 'stand_r');
            cielo.setPose(t < tm.soltar ? 'release_r' : 'stand_r');
            sergio.setExpression(t < tm.soltar ? 'happy' : 'soft');
            cielo.setExpression(t < tm.soltar ? 'happy' : 'soft');
            sergio.draw(g, STOP - HALF, GROUND);
            cielo.draw(g, STOP + HALF, GROUND);
            if (t < tm.soltar) {
              for (const ch of [
                [sergio, STOP - HALF],
                [cielo, STOP + HALF],
              ] as const) {
                const h = ch[0].point('hold', ch[1], GROUND)!;
                glow(g, h.x, h.y, 16, 'rgba(255,190,110,0.7)', 1);
                lake.props.draw(g, `lantern.${Math.floor(t * 4) % 3}`, h.x, h.y + 6);
              }
            }
          } else {
            contactShadow(g, mid, GROUND, 44);
            couple.draw(g, 'walk', Math.round(mid), GROUND, ctx.reducedMotion ? { index: 0 } : {});
          }
          drawLanterns(g, t, false);
          lake.drawReeds(g, v, cam, GROUND + 70);
        },
      );
    },

    exit() {},

    dispose() {
      lanterns = [];
    },
  };

  function drawLanterns(g: CanvasRenderingContext2D, t: number, far: boolean): void {
    for (const l of lanterns) {
      if (t < l.born || l.small !== far) continue;
      const fl = 0.85 + 0.15 * Math.sin(t * 9 + l.ph);
      glow(g, l.x, l.y, l.small ? 8 : 16, 'rgba(255,180,100,0.65)', fl);
      lake.props.draw(g, `${l.small ? 'lantern_s' : 'lantern'}.${Math.floor(t * 4 + l.ph) % 3}`, l.x, l.y);
    }
  }
}
