/**
 * 02 · Introducción
 * La cámara empieza en el cielo (continúa la estrella de 01), baja siguiendo a la
 * estrella y revela el jardín nocturno. Sergio, nervioso y sonriente, la atrapa:
 * se convierte en el corazón. Se ruboriza y lo lleva al pecho.
 */
import type { Character } from '../../characters';
import { glow } from '../../core/engine/draw';
import { ease, lerp, quad, ramp } from '../../core/engine/math';
import { Particles } from '../../core/engine/particles';
import { PixelStage, contactShadow } from '../../core/engine/stage';
import type { SceneContext, SceneModule } from '../../core/types';
import { heartFrame, type Garden } from '../../environments';
import styles from './introduccion.module.css';

const SX = 400;
const SY = 22;
const SKY_Y = -640;

export function createIntroduccion(): SceneModule {
  let ctx!: SceneContext;
  let st!: PixelStage;
  let garden!: Garden;
  let sergio!: Character;
  const parts = new Particles(400, 11);
  let star = { x: 0, y: 0 };
  let caught = false;
  let reacted = false;
  let finished = false;
  let hint!: HTMLButtonElement;
  let startPt = { x: 0, y: 0 };

  return {
    async mount(c) {
      ctx = c;
      await Promise.all([c.characters.load(), c.environments.load('garden')]);
      st = new PixelStage(c, styles.overlay);
      garden = c.environments.garden();
      sergio = c.characters.create('sergio');
      sergio.setPose('catch_ready').setExpression('smile');
      const desc = document.createElement('p');
      desc.className = styles.srOnly;
      desc.textContent = c.config.texts.introduccion.descripcion;
      hint = document.createElement('button');
      hint.type = 'button';
      hint.className = styles.hint;
      hint.textContent = c.config.texts.introduccion.continuar;
      hint.hidden = true;
      hint.addEventListener('click', (e) => {
        e.stopPropagation();
        go();
      });
      st.overlay.append(desc, hint);
      c.listen(st.overlay, 'click', () => skip());
    },

    enter() {
      const tm = ctx.config.timings.introduccion;
      const reduced = ctx.reducedMotion;
      ctx.audio.music('jardin');
      ctx.after(3800, () => ctx.audio.ambience('jardin', { fade: 3 }));

      st.run(
        (dt, t) => {
          const v = st.view;
          const rest = garden.restView(v);
          const cam = st.cam;
          cam.zoom = rest.zoom;
          cam.x = rest.x;
          // cámara: del cielo al jardín
          const d = ramp(t, 0.2, tm.descenso, ease.inOutCubic);
          cam.y = Math.round(lerp(SKY_Y, rest.y, reduced ? (t > 0.4 ? 1 : 0) : d));
          // trayectoria de la estrella (entra por arriba a la derecha)
          if (t < 0.05 || !startPt.x) {
            startPt = { x: cam.x + v.w / 2 / cam.zoom + 12, y: SKY_Y - v.h / 2 / cam.zoom - 12 };
          }
          const hold = sergio.point('hold', SX, SY) ?? { x: SX, y: SY - 38 };
          const p = ramp(t, 0, tm.atrapa, (x) => ease.inOutSine(x) * 0.6 + ease.inCubic(x) * 0.4);
          star = {
            x: quad(startPt.x, SX - 70, hold.x, p),
            y: quad(startPt.y, lerp(SKY_Y, hold.y, 0.55), hold.y, p),
          };
          if (!caught && t < tm.atrapa && !reduced) {
            parts.spawn({
              x: star.x + (parts.r() - 0.5) * 3,
              y: star.y + (parts.r() - 0.5) * 3,
              vx: (parts.r() - 0.5) * 10,
              vy: -4 + parts.r() * 6,
              life: 1.1,
              kind: 'spark',
              size: parts.r() < 0.3 ? 2 : 1,
              color: parts.r() < 0.6 ? '#cfefff' : '#ffd3e4',
            });
          }
          // expresiones: mira la estrella llegar
          if (!caught && t > tm.descenso - 1.6) sergio.setExpression('surprised');
          if (!caught && t >= tm.atrapa) catchHeart();
          if (caught && !reacted && t >= tm.reaccion) {
            reacted = true;
            sergio.setPose('chest').setExpression('blush');
            for (let i = 0; i < 8; i++)
              parts.spawn({
                x: hold.x + (parts.r() - 0.5) * 16,
                y: hold.y - 4,
                vy: -14 - parts.r() * 10,
                vx: (parts.r() - 0.5) * 6,
                life: 1.8,
                kind: 'heart',
                color: i % 2 ? '#f3a5c4' : '#ef618d',
              });
          }
          if (!finished && t >= tm.fin) finish();
          sergio.update(dt);
          parts.update(dt);
        },
        (g, t) => {
          const v = st.view;
          const cam = st.cam;
          garden.drawBack(g, v, cam, t, ctx.reducedMotion);
          cam.apply(g, v);
          contactShadow(g, SX, SY, 22);
          sergio.draw(g, SX, SY);
          if (caught) {
            const h = sergio.point('hold', SX, SY)!;
            const beat = (t * 0.9) % 1 < 0.1 ? 15 : 13;
            glow(g, h.x, h.y, 22, 'rgba(243,120,170,0.5)', 0.8 + 0.2 * Math.sin(t * 5));
            garden.props.draw(g, heartFrame(ctx.reducedMotion ? 13 : beat), h.x, h.y);
          }
          garden.drawFireflies(g, v, cam, t, ctx.reducedMotion);
          cam.apply(g, v);
          parts.draw(g);
          if (!caught) {
            glow(g, star.x, star.y, 20, 'rgba(160,225,255,0.85)', 1);
            glow(g, star.x, star.y, 7, 'rgba(255,255,255,0.9)', 1);
            garden.props.draw(g, 'star.2', star.x, star.y);
          }
          garden.drawFront(g, v, cam);
        },
      );
    },

    exit() {
      hint.disabled = true;
    },

    dispose() {
      parts.clear();
    },
  };

  function catchHeart(): void {
    caught = true;
    sergio.setPose('catch', true).setExpression('happy');
    ctx.audio.sfx('atrapar');
    const h = sergio.point('hold', SX, SY) ?? { x: SX, y: SY - 30 };
    for (let i = 0; i < 26; i++) {
      const a = (i / 26) * Math.PI * 2;
      parts.spawn({
        x: h.x,
        y: h.y,
        vx: Math.cos(a) * (20 + parts.r() * 25),
        vy: Math.sin(a) * (20 + parts.r() * 25),
        drag: 3,
        life: 0.9,
        kind: 'spark',
        size: 2,
        color: i % 2 ? '#ffffff' : '#f3a5c4',
      });
    }
  }

  function finish(): void {
    finished = true;
    hint.hidden = false;
    hint.focus({ preventScroll: true });
  }

  /** Toque durante la animación: salta al final (sin perder el estado). */
  function skip(): void {
    const tm = ctx.config.timings.introduccion;
    if (finished) {
      go();
      return;
    }
    if (st.time < tm.atrapa) {
      st.time = tm.atrapa;
      ctx.audio.ambience('jardin', { fade: 1.5 });
    } else if (st.time < tm.fin) st.time = tm.fin;
  }

  function go(): void {
    ctx.complete({ transition: 'crossfade' });
  }
}
