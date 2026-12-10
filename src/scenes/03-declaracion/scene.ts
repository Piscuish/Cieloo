/**
 * 03 · Declaración
 * El texto literal del encargo, dividido en fragmentos (config/texts.ts). Cada
 * fragmento sincroniza expresión y gesto de Sergio; la boca se mueve mientras el
 * texto aparece. Avanza con toque/Enter/«Siguiente»; «Ver el mensaje completo»
 * abre el texto íntegro en un diálogo accesible.
 */
import type { Character } from '../../characters';
import { glow } from '../../core/engine/draw';
import { lerp } from '../../core/engine/math';
import { Particles } from '../../core/engine/particles';
import { PixelStage, contactShadow } from '../../core/engine/stage';
import type { SceneContext, SceneModule } from '../../core/types';
import { heartFrame, type Garden } from '../../environments';
import { Typewriter, dialogueBox, el, modal, pixelButton } from '../../ui';
import { GESTURE_POSE } from './gestures';
import styles from './declaracion.module.css';

const SX = 400;
const SY = 22;

export function createDeclaracion(): SceneModule {
  let ctx!: SceneContext;
  let st!: PixelStage;
  let garden!: Garden;
  let sergio!: Character;
  let tw!: Typewriter;
  let index = -1;
  let nextBtn!: HTMLButtonElement;
  const parts = new Particles(200, 5);
  const heart = { x: SX + 16, y: SY - 52 };

  function show(i: number): void {
    const frags = ctx.config.texts.declaracion.fragmentos;
    index = i;
    const f = frags[i];
    sergio.setPose(GESTURE_POSE[f.gesture], true).setExpression(f.expression);
    sergio.talking = true;
    tw.set(f.text, ctx.reducedMotion && false);
    nextBtn.textContent = i === frags.length - 1 ? ctx.config.texts.ui.continuar : ctx.config.texts.declaracion.siguiente;
    if (f.gesture === 'chest') {
      for (let k = 0; k < 10; k++)
        parts.spawn({
          x: SX + (parts.r() - 0.5) * 20,
          y: SY - 40,
          vx: (parts.r() - 0.5) * 8,
          vy: -12 - parts.r() * 12,
          life: 2,
          kind: 'heart',
          size: k % 3 === 0 ? 2 : 1,
          color: k % 2 ? '#f3a5c4' : '#ef618d',
        });
    }
  }

  function advance(): void {
    if (!tw.done) {
      tw.complete();
      return;
    }
    const n = ctx.config.texts.declaracion.fragmentos.length;
    if (index < n - 1) show(index + 1);
    else ctx.complete({ transition: 'cut' });
  }

  return {
    async mount(c) {
      ctx = c;
      await Promise.all([c.characters.load(), c.environments.load('garden')]);
      st = new PixelStage(c, styles.overlay);
      garden = c.environments.garden();
      sergio = c.characters.create('sergio');
      const t = c.config.texts.declaracion;
      const box = dialogueBox();
      box.name.textContent = c.config.texts.names.el;
      box.root.setAttribute('aria-live', 'polite');
      tw = new Typewriter(box.text, c.config.timings.declaracion.cps);
      tw.onDone = () => {
        sergio.talking = false;
      };
      const all = pixelButton(t.verTodo, 'ghost', styles.small);
      nextBtn = pixelButton(t.siguiente, 'primary');
      box.actions.append(all, nextBtn);
      // mensaje completo
      const body = el('div', styles.full);
      for (const f of t.fragmentos) body.append(el('p', undefined, f.text));
      const m = modal({ title: t.tituloCompleto, body, closeLabel: t.cerrar });
      all.addEventListener('click', (e) => {
        e.stopPropagation();
        m.open();
      });
      nextBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        advance();
      });
      const tap = el('div', styles.tapArea);
      tap.addEventListener('click', () => advance());
      st.overlay.append(tap, box.root, m.root);
      c.addDisposer(() => m.close());
    },

    enter() {
      show(0);
      nextBtn.focus({ preventScroll: true });
      st.run(
        (dt) => {
          const v = st.view;
          const rest = garden.restView(v);
          Object.assign(st.cam, { x: rest.x, y: rest.y, zoom: rest.zoom });
          tw.update(dt);
          sergio.update(dt);
          parts.update(dt);
          // el corazón va a sus manos si las tiene libres; si no, flota junto a él
          const hold = sergio.point('hold', SX, SY);
          const target = hold ?? { x: SX + 19, y: SY - 50 + Math.sin(st.time * 2) * 2 };
          const k = Math.min(1, dt * 7);
          heart.x = lerp(heart.x, target.x, k);
          heart.y = lerp(heart.y, target.y, k);
        },
        (g, t) => {
          const v = st.view;
          const cam = st.cam;
          garden.drawBack(g, v, cam, t, ctx.reducedMotion);
          cam.apply(g, v);
          contactShadow(g, SX, SY, 22);
          sergio.draw(g, SX, SY);
          const beat = (t * 0.9) % 1 < 0.1 ? 15 : 13;
          glow(g, heart.x, heart.y, 20, 'rgba(243,120,170,0.5)', 0.85);
          garden.props.draw(g, heartFrame(ctx.reducedMotion ? 13 : beat), heart.x, heart.y);
          garden.drawFireflies(g, v, cam, t, ctx.reducedMotion);
          cam.apply(g, v);
          parts.draw(g);
          garden.drawFront(g, v, cam);
        },
      );
    },

    exit() {
      nextBtn.disabled = true;
    },

    dispose() {
      parts.clear();
    },
  };
}
