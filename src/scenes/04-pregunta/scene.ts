/**
 * 04 · Pregunta
 * «Cielo, ¿te gustaría ser mi novia?». La música se atenúa (pausa). Tres opciones
 * siempre visibles y quietas: «Siii ♡», «Obvio siii ♡» (continúan) y
 * «Prefiero hablarlo contigo» (visible, pero al pulsarlo no pasa nada).
 * Solo un clic/Enter explícito sobre un botón elige ruta (nunca se infiere).
 * La respuesta vive solo en memoria: no se guarda ni se envía.
 */
import type { Character } from '../../characters';
import { glow } from '../../core/engine/draw';
import { Particles } from '../../core/engine/particles';
import { PixelStage, contactShadow } from '../../core/engine/stage';
import type { Route, SceneContext, SceneModule } from '../../core/types';
import { heartFrame, type Garden } from '../../environments';
import { announce, el, pixelButton } from '../../ui';
import styles from './pregunta.module.css';

const SX = 400;
const SY = 22;

export function createPregunta(): SceneModule {
  let ctx!: SceneContext;
  let st!: PixelStage;
  let garden!: Garden;
  let sergio!: Character;
  let buttons: HTMLButtonElement[] = [];
  let chosen: Exclude<Route, null> | null = null;
  const parts = new Particles(200, 9);

  function choose(route: Exclude<Route, null>): void {
    if (chosen) return;
    chosen = route;
    for (const b of buttons) b.disabled = true;
    ctx.audio.sfx('elegir');
    ctx.audio.duck(1, 0.8);
    sergio.setExpression(route === 'afirmativa' ? 'happy' : 'soft');
    const h = sergio.point('hold', SX, SY) ?? { x: SX, y: SY - 25 };
    if (route === 'afirmativa') {
      for (let i = 0; i < 24; i++)
        parts.spawn({
          x: h.x,
          y: h.y,
          vx: (parts.r() - 0.5) * 70,
          vy: -30 - parts.r() * 40,
          gravity: 30,
          life: 1.5,
          kind: i % 2 ? 'heart' : 'spark',
          size: 2,
          color: ['#ef618d', '#f3a5c4', '#ffffff'][i % 3],
        });
    }
    if (route === 'hablar') {
      // sin mensajes negativos ni insistencia: se vuelve al inicio con un fundido suave
      announce(ctx.config.texts.pregunta.volviendo);
      ctx.audio.music(null, { fade: 1.2 });
      ctx.after(ctx.reducedMotion ? 300 : 900, () => ctx.complete({ route, transition: 'fade-black' }));
      return;
    }
    ctx.after(ctx.reducedMotion ? 300 : 1100, () => ctx.complete({ route, transition: 'crossfade' }));
  }

  return {
    async mount(c) {
      ctx = c;
      await Promise.all([c.characters.load(), c.environments.load('garden')]);
      st = new PixelStage(c, styles.overlay);
      garden = c.environments.garden();
      sergio = c.characters.create('sergio');
      sergio.setPose('offer').setExpression('nervous');
      const t = c.config.texts.pregunta;
      const panel = el('div', styles.panel);
      const q = el('h1', styles.question, t.texto);
      q.id = 'pregunta-texto';
      const group = el('div', styles.options);
      group.setAttribute('role', 'group');
      group.setAttribute('aria-labelledby', q.id);
      const b1 = pixelButton(t.si1, 'primary', styles.yes);
      const b2 = pixelButton(t.si2, 'primary', styles.yes);
      // corazones animados decorativos (no forman parte del nombre accesible)
      for (const b of [b1, b2]) {
        const deco = el('span', styles.hearts);
        deco.setAttribute('aria-hidden', 'true');
        for (let i = 0; i < 4; i++) deco.append(el('i', styles.heart));
        b.append(deco);
      }
      const b3 = pixelButton(t.hablar, 'secondary', styles.talk);
      b1.addEventListener('click', () => choose('afirmativa'));
      b2.addEventListener('click', () => choose('afirmativa'));
      // v1.3: a petición de Sergio, este botón se ve pero al pulsarlo no pasa nada.
      buttons = [b1, b2, b3];
      group.append(b1, b2, b3);
      const help = el('p', styles.help, t.ayuda);
      panel.append(q, group, help);
      st.overlay.append(panel);
      st.overlay.style.setProperty('--q-in', `${c.config.timings.pregunta.aparicion}s`);
      st.overlay.style.setProperty('--b-in', `${c.config.timings.pregunta.botones}s`);
    },

    enter() {
      // pausa musical: la música baja casi al silencio mientras pregunta
      ctx.audio.duck(0.18, 1.4);
      ctx.after(ctx.config.timings.pregunta.botones * 1000 + 50, () => {
        if (!chosen) buttons[0].focus({ preventScroll: true });
      });
      st.run(
        (dt) => {
          const v = st.view;
          const rest = garden.restView(v);
          Object.assign(st.cam, { x: rest.x, y: rest.y, zoom: rest.zoom });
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
          const h = sergio.point('hold', SX, SY) ?? { x: SX, y: SY - 25 };
          const beat = (t * 1.25) % 1 < 0.1 ? 15 : 13; // late más rápido: nervios
          glow(g, h.x, h.y, 24, 'rgba(243,120,170,0.55)', 0.9);
          garden.props.draw(g, heartFrame(ctx.reducedMotion ? 13 : beat), h.x, h.y);
          garden.drawFireflies(g, v, cam, t, ctx.reducedMotion);
          cam.apply(g, v);
          parts.draw(g);
          garden.drawFront(g, v, cam);
        },
      );
    },

    exit() {
      for (const b of buttons) b.disabled = true;
    },

    dispose() {
      parts.clear();
    },
  };
}
