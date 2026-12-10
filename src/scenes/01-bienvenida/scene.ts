/**
 * 01 · Bienvenida
 * Fondo negro, saludo gradual, corazón rosa que late. Al tocarlo: el corazón se
 * deshace en partículas que forman una estrella; la estrella cruza el cielo y sale
 * por arriba a la derecha (continúa en 02). Transición total ≈ 4,8 s.
 */
import { drawStars, glow, makeStars, type Star } from '../../core/engine/draw';
import { clamp, ease, quad, ramp } from '../../core/engine/math';
import { Particles } from '../../core/engine/particles';
import { PixelStage } from '../../core/engine/stage';
import type { SceneContext, SceneModule } from '../../core/types';
import { heartFrame } from '../../environments';
import styles from './bienvenida.module.css';

const HEART_Y = 0.6;

export function createBienvenida(): SceneModule {
  let ctx!: SceneContext;
  let st!: PixelStage;
  const parts = new Particles(500, 3);
  let stars: Star[] = [];
  let clickedAt = -1;
  let starPos = { x: 0, y: 0 };
  let done = false;
  let heartBtn!: HTMLButtonElement;

  function begin(): void {
    if (clickedAt >= 0) return;
    clickedAt = st.time;
    heartBtn.disabled = true;
    heartBtn.setAttribute('aria-hidden', 'true');
    st.overlay.classList.add(styles.leaving);
    const a = ctx.audio;
    void a.unlock().then(() => {
      a.sfx('latido');
      a.music('jardin', { fade: 3.5 });
      ctx.events.emit('audio:muted', { muted: a.muted });
    });
  }

  return {
    mount(c) {
      ctx = c;
      st = new PixelStage(c, styles.overlay);
      const t = c.config.texts.bienvenida;
      const tm = c.config.timings.bienvenida;
      st.overlay.style.setProperty('--t1', `${tm.saludoIn}s`);
      st.overlay.style.setProperty('--t2', `${tm.subtituloIn}s`);
      st.overlay.style.setProperty('--t3', `${tm.instruccionIn}s`);
      const h1 = document.createElement('h1');
      h1.className = styles.saludo;
      // aparición gradual letra a letra (el texto completo se lee igualmente)
      h1.setAttribute('aria-label', t.saludo);
      [...t.saludo].forEach((ch, i) => {
        const s = document.createElement('span');
        s.textContent = ch;
        s.setAttribute('aria-hidden', 'true');
        s.style.animationDelay = `calc(var(--t1) + ${i * 0.07}s)`;
        h1.appendChild(s);
      });
      const sub = document.createElement('p');
      sub.className = styles.sub;
      sub.textContent = t.subtitulo;
      const ins = document.createElement('p');
      ins.className = styles.ins;
      ins.textContent = t.instruccion;
      heartBtn = document.createElement('button');
      heartBtn.type = 'button';
      heartBtn.className = styles.heart;
      heartBtn.setAttribute('aria-label', t.etiquetaCorazon);
      heartBtn.style.top = `${HEART_Y * 100}%`;
      heartBtn.addEventListener('click', begin);
      st.overlay.append(h1, sub, ins, heartBtn);
      const resize = () => {
        stars = makeStars(5, st.view.w, Math.round(st.view.h * 0.8), Math.round((st.view.w * st.view.h) / 260));
      };
      resize();
      c.addDisposer(st.pc.onResize(resize));
      void c.environments.load('props');
    },

    enter() {
      const tm = ctx.config.timings.bienvenida;
      const props = () => ctx.environments.propSheet();
      ctx.after(tm.instruccionIn * 1000, () => heartBtn.classList.add(styles.ready));
      const reduced = ctx.reducedMotion;

      st.run(
        (dt) => {
          parts.update(dt);
          if (clickedAt < 0) return;
          const k = st.time - clickedAt;
          const v = st.view;
          const hx = v.w / 2;
          const hy = Math.round(v.h * HEART_Y);
          // explosión del corazón
          if (k >= 0.35 && k - dt < 0.35) {
            ctx.audio.sfx('particulas');
            const n = reduced ? 24 : 70;
            for (let i = 0; i < n; i++) {
              const a = (i / n) * Math.PI * 2 + parts.r() * 0.3;
              const sp = 30 + parts.r() * 70;
              parts.spawn({
                x: hx + Math.cos(a) * 4,
                y: hy + Math.sin(a) * 4,
                vx: Math.cos(a) * sp,
                vy: Math.sin(a) * sp - 10,
                drag: 2.4,
                life: 1.4 + parts.r() * 0.5,
                kind: i % 3 === 0 ? 'heart' : 'spark',
                size: i % 6 === 0 ? 2 : 1,
                color: ['#ef618d', '#f3a5c4', '#ffd3e4', '#ffffff', '#6FD6FF'][i % 5],
              });
            }
          }
          // atracción hacia el punto donde nace la estrella
          const sx = hx;
          const sy = Math.round(v.h * 0.42);
          if (k > 0.75 && k < 1.5) {
            for (const p of parts.list) {
              p.vx += (sx - p.x) * dt * 6;
              p.vy += (sy - p.y) * dt * 6;
            }
          }
          if (k >= 1.6 && k - dt < 1.6) ctx.audio.sfx('estrella');
          // vuelo de la estrella: curva hacia arriba a la derecha
          const fly = ramp(k, 1.6, 4.6, ease.inOutCubic);
          starPos = {
            x: quad(sx, v.w * 0.25, v.w * 1.15, fly),
            y: quad(sy, -v.h * 0.05, -v.h * 0.12, fly),
          };
          if (k > 1.5 && k < 4.7 && !reduced) {
            parts.spawn({
              x: starPos.x + (parts.r() - 0.5) * 3,
              y: starPos.y + (parts.r() - 0.5) * 3,
              vx: (parts.r() - 0.5) * 8,
              vy: 6 + parts.r() * 8,
              life: 0.9,
              kind: 'spark',
              size: parts.r() < 0.3 ? 2 : 1,
              color: parts.r() < 0.5 ? '#cfefff' : '#ffd3e4',
            });
          }
          if (k >= ctx.config.timings.bienvenida.estrellaSale && !done) {
            done = true;
            ctx.complete({ handoff: { starExit: { x: 1.1, y: -0.1 } }, transition: 'crossfade' });
          }
        },
        (g, t) => {
          const v = st.view;
          g.fillStyle = '#000';
          g.fillRect(0, 0, v.w, v.h);
          const k = clickedAt < 0 ? -1 : st.time - clickedAt;
          // el cielo nocturno aparece tras el toque
          const sky = clamp((k - 0.9) / 2.4);
          if (sky > 0) {
            const bands = ['#03081a', '#040a1e', '#050d24', '#060f29', '#07132F', '#091636', '#0b1a3d', '#0d1f45', '#10244e', '#13295a'];
            for (let i = 0; i < bands.length; i++) {
              g.globalAlpha = sky;
              g.fillStyle = bands[i];
              const y0 = Math.round((v.h * i) / bands.length);
              g.fillRect(0, y0, v.w, Math.ceil(v.h / bands.length) + 1);
            }
            g.globalAlpha = 1;
            drawStars(g, stars, t, sky, reduced);
          }
          const hx = Math.round(v.w / 2);
          const hy = Math.round(v.h * HEART_Y);
          let sheet;
          try {
            sheet = props();
          } catch {
            return;
          }
          // corazón latiendo (lub-dub)
          if (k < 0.35) {
            const intro = ramp(st.time, 0, ctx.config.timings.bienvenida.corazonIn, ease.outCubic);
            let w = 25;
            if (k < 0) {
              const b = (st.time * 0.85) % 1;
              w = b < 0.08 ? 29 : b < 0.16 ? 25 : b < 0.24 ? 27 : 25;
              if (reduced) w = 25;
            } else {
              w = Math.round(25 + ramp(k, 0, 0.3, ease.outBack) * 8);
            }
            const pulse = k < 0 ? 0.55 + 0.25 * Math.sin(st.time * 5.3) : 1;
            glow(g, hx, hy, 30 + (w - 25) * 3, 'rgba(243,120,170,0.55)', intro * pulse);
            g.globalAlpha = intro;
            sheet.draw(g, heartFrame(w), hx, hy);
            g.globalAlpha = 1;
          }
          parts.draw(g);
          // estrella naciente y en vuelo
          if (k > 1.0 && k < 4.9) {
            const grow = ramp(k, 1.0, 1.6, ease.outBack);
            const f = grow < 0.4 ? 'star.0' : grow < 0.8 ? 'star.1' : 'star.2';
            glow(g, starPos.x || hx, starPos.y || v.h * 0.42, 18 * grow, 'rgba(160,225,255,0.9)', 1);
            glow(g, starPos.x || hx, starPos.y || v.h * 0.42, 7 * grow, 'rgba(255,255,255,0.9)', 1);
            sheet.draw(g, f, starPos.x || hx, starPos.y || v.h * 0.42);
          }
        },
      );
    },

    exit() {
      heartBtn.disabled = true;
    },

    dispose() {
      parts.clear();
    },
  };
}
