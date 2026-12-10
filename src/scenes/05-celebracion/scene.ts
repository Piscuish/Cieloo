/**
 * 05 · Respuesta
 * Ruta afirmativa: Cielo llega caminando, ambos se ruborizan y se abrazan
 * (sprite de pareja con contacto correcto: mano de él en su espalda, brazo de ella
 * sobre su hombro). Luego celebración suave: corazones, pétalos y confeti.
 * Ruta «hablar»: Cielo llega y se queda a una distancia respetuosa; Sergio
 * responde con un mensaje amable. Sin abrazo ni final de pareja.
 */
import type { Character, CoupleSprite } from '../../characters';
import { glow } from '../../core/engine/draw';
import { ease, lerp, ramp } from '../../core/engine/math';
import { Particles } from '../../core/engine/particles';
import { PixelStage, contactShadow } from '../../core/engine/stage';
import type { SceneContext, SceneModule } from '../../core/types';
import { heartFrame, type Garden } from '../../environments';
import { Typewriter, dialogueBox, pixelButton } from '../../ui';
import styles from './celebracion.module.css';

const SX = 400;
const SY = 22;
const HUG_DX = 8; // el ancla del abrazo queda 8 px a la derecha de Sergio

export function createCelebracion(): SceneModule {
  let ctx!: SceneContext;
  let st!: PixelStage;
  let garden!: Garden;
  let sergio!: Character;
  let cielo!: Character;
  let couple!: CoupleSprite;
  let tw!: Typewriter;
  let lines: readonly string[] = [];
  let line = -1;
  let btn!: HTMLButtonElement;
  let box!: ReturnType<typeof dialogueBox>;
  let affirm = true;
  let phase: 'arrive' | 'face' | 'hug' | 'party' | 'talk' = 'arrive';
  const parts = new Particles(700, 21);
  let cieloX = 0;
  let startX = 0;
  const heart = { x: SX + 18, y: SY - 50 };

  function nextLine(): void {
    if (!tw.done) {
      tw.complete();
      return;
    }
    if (line < lines.length - 1) {
      line++;
      sergio.talking = true;
      tw.set(lines[line]);
      btn.textContent = line === lines.length - 1 ? ctx.config.texts.ui.continuar : ctx.config.texts.declaracion.siguiente;
    } else {
      ctx.complete({ transition: 'fade-black' });
    }
  }

  function startTalk(): void {
    if (line >= 0) return;
    box.root.hidden = false;
    nextLine();
    btn.focus({ preventScroll: true });
  }

  function burst(x: number, y: number, n: number): void {
    const cols = ['#ef618d', '#f3a5c4', '#ffd27a', '#6FD6FF', '#ffffff', '#c9b5ff'];
    for (let i = 0; i < n; i++) {
      const a = -Math.PI / 2 + (parts.r() - 0.5) * 2.2;
      const sp = 40 + parts.r() * 60;
      parts.spawn({
        x,
        y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp,
        gravity: 38,
        drag: 0.8,
        life: 2.2 + parts.r(),
        kind: i % 4 === 0 ? 'heart' : i % 4 === 1 ? 'petal' : 'dot',
        size: i % 4 === 0 ? 2 : 1,
        color: cols[i % cols.length],
      });
    }
  }

  return {
    async mount(c) {
      ctx = c;
      affirm = c.state().route !== 'hablar';
      await Promise.all([c.characters.load(), c.environments.load('garden')]);
      st = new PixelStage(c, styles.overlay);
      garden = c.environments.garden();
      sergio = c.characters.create('sergio');
      cielo = c.characters.create('cielo');
      couple = c.characters.couple();
      sergio.setPose('stand').setExpression(affirm ? 'happy' : 'soft');
      cielo.setPose('walk_r').setExpression('smile');
      cielo.flip = true;
      lines = affirm ? c.config.texts.celebracion.afirmativa : c.config.texts.celebracion.hablar;
      box = dialogueBox();
      box.name.textContent = c.config.texts.names.el;
      box.root.setAttribute('aria-live', 'polite');
      box.root.hidden = true;
      tw = new Typewriter(box.text, c.config.timings.declaracion.cps);
      tw.onDone = () => (sergio.talking = false);
      btn = pixelButton(c.config.texts.declaracion.siguiente);
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        nextLine();
      });
      box.actions.append(btn);
      const tap = document.createElement('div');
      tap.className = styles.tapArea;
      tap.addEventListener('click', () => {
        if (line >= 0) nextLine();
        else skip();
      });
      st.overlay.append(tap, box.root);
    },

    enter() {
      const tm = ctx.config.timings.celebracion;
      const reduced = ctx.reducedMotion;
      ctx.audio.duck(1, 1);
      if (affirm) ctx.audio.music('jardin');
      const stopX = affirm ? SX + 24 : SX + 46;

      st.run(
        (dt, t) => {
          const v = st.view;
          const rest = garden.restView(v, SX + (affirm ? 10 : 20));
          Object.assign(st.cam, { x: rest.x, y: rest.y, zoom: rest.zoom });
          if (!startX) startX = st.cam.x + v.w / 2 / st.cam.zoom + 20;
          // llegada de Cielo
          const w = ramp(t, 0.3, tm.llegada, ease.outQuad);
          cieloX = Math.round(lerp(startX, stopX, reduced ? 1 : w));
          if (phase === 'arrive' && (w >= 1 || reduced)) {
            phase = 'face';
            cielo.setPose('stand_r').setExpression('blush');
            sergio.setPose('stand_r').setExpression(affirm ? 'blush' : 'smile');
            if (!affirm) ctx.after(700, () => startTalk());
          }
          if (affirm) {
            if (phase === 'face' && t >= tm.abrazo) {
              phase = 'hug';
              ctx.audio.music('celebracion', { fade: 1.2 });
              ctx.audio.sfx('atrapar', { volume: 0.5 });
              for (let i = 0; i < 12; i++)
                parts.spawn({
                  x: SX + HUG_DX + (parts.r() - 0.5) * 20,
                  y: SY - 50,
                  vx: (parts.r() - 0.5) * 10,
                  vy: -10 - parts.r() * 14,
                  life: 2.5,
                  kind: 'heart',
                  size: i % 3 ? 1 : 2,
                  color: i % 2 ? '#ef618d' : '#f3a5c4',
                });
            }
            if (phase === 'hug' && t >= tm.celebracion) {
              phase = 'party';
              // momento tierno y natural: sonrisa y rubor, sin euforia
              sergio.setPose('shy').setExpression('blush');
              cielo.setPose('clasp').setExpression('happy');
              cielo.flip = false;
              cieloX = stopX + 4;
              ctx.audio.sfx('celebracion');
              burst(SX + 10, SY - 60, reduced ? 16 : 34);
              ctx.after(1600, () => startTalk());
            }
            if (phase === 'hug' && !reduced && Math.floor(t * 3) !== Math.floor((t - dt) * 3)) {
              parts.spawn({
                x: SX + HUG_DX + (parts.r() - 0.5) * 24,
                y: SY - 60,
                vy: -12,
                vx: (parts.r() - 0.5) * 6,
                life: 2.4,
                kind: 'heart',
                color: '#f3a5c4',
              });
            }
            if (phase === 'party' && !reduced && parts.list.length < 70 && parts.r() < 0.35) {
              parts.spawn({
                x: st.cam.x + (parts.r() - 0.5) * (v.w / st.cam.zoom),
                y: st.cam.y - v.h / 2 / st.cam.zoom - 4,
                vx: (parts.r() - 0.5) * 8,
                vy: 14 + parts.r() * 10,
                life: 6,
                kind: 'petal',
                color: ['#f3a5c4', '#ffd3e4', '#ef618d', '#fff3dd'][Math.floor(parts.r() * 4)],
              });
            }
          }
          // el corazón: flota sobre ellos; en el abrazo, entre ambos
          const target =
            phase === 'hug'
              ? { x: SX + HUG_DX + 1, y: SY - 66 + Math.sin(t * 2) * 2 }
              : { x: SX + (affirm ? 12 : 22), y: SY - 62 + Math.sin(t * 2) * 2 };
          heart.x = lerp(heart.x, target.x, Math.min(1, dt * 3));
          heart.y = lerp(heart.y, target.y, Math.min(1, dt * 3));
          tw.update(dt);
          sergio.update(dt);
          cielo.update(dt);
          couple.update(dt);
          parts.update(dt);
        },
        (g, t) => {
          const v = st.view;
          const cam = st.cam;
          garden.drawBack(g, v, cam, t, ctx.reducedMotion);
          cam.apply(g, v);
          if (phase === 'hug') {
            contactShadow(g, SX + HUG_DX, SY, 40);
            couple.draw(g, 'hug', SX + HUG_DX, SY, ctx.reducedMotion ? { index: 0 } : {});
          } else {
            contactShadow(g, SX, SY, 22);
            contactShadow(g, cieloX, SY, 22);
            sergio.draw(g, SX, SY);
            cielo.draw(g, cieloX, SY);
          }
          const big = phase === 'hug' || phase === 'party';
          glow(g, heart.x, heart.y, big ? 30 : 18, 'rgba(243,120,170,0.5)', 0.9);
          garden.props.draw(g, heartFrame(big ? 17 : 13), heart.x, heart.y);
          garden.drawFireflies(g, v, cam, t, ctx.reducedMotion);
          cam.apply(g, v);
          parts.draw(g);
          garden.drawFront(g, v, cam);
        },
      );
    },

    exit() {
      btn.disabled = true;
    },

    dispose() {
      parts.clear();
    },
  };

  function skip(): void {
    const tm = ctx.config.timings.celebracion;
    if (phase === 'arrive') st.time = Math.max(st.time, tm.llegada);
    else if (affirm && phase === 'face') st.time = Math.max(st.time, tm.abrazo);
    else if (affirm && phase === 'hug') st.time = Math.max(st.time, tm.celebracion);
  }
}
