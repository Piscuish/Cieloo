/**
 * 09 · Bote (final permanente)
 * El bote de madera navega despacio por el lago (estela y balanceo). Cielo y Sergio,
 * sentados frente a frente, se miran y a ratos se inclinan el uno hacia el otro.
 * Medusas azules bioluminiscentes a varias profundidades, luna creciente arriba a la
 * izquierda, cielo azul profundo estrellado, horizonte naranja, siluetas de isla y
 * montañas con reflejos. La cámara se aleja. Texto exacto: «Cielo y Sergio» y
 * «Estoy feliz de haberte conocido». Bucle infinito, sin cierre automático.
 */
import type { Character } from '../../characters';
import { glow } from '../../core/engine/draw';
import { ease, lerp, ramp, rng } from '../../core/engine/math';
import { Particles } from '../../core/engine/particles';
import { PixelStage, fitZoom } from '../../core/engine/stage';
import type { SceneContext, SceneModule } from '../../core/types';
import type { Lake } from '../../environments';
import { drawJellies, makeJellies, type Jelly } from './jellies';
import styles from './bote.module.css';

const BOAT_X = 480;
const WATER = 34;
const SPEED = 7; // px/s de navegación

export function createBote(): SceneModule {
  let ctx!: SceneContext;
  let st!: PixelStage;
  let lake!: Lake;
  let sergio!: Character;
  let cielo!: Character;
  let jellies: Jelly[] = [];
  const foam = new Particles(260, 17);
  const sky = rng(5);
  const skyLanterns = Array.from({ length: 9 }, () => ({ x: sky() * 900, y: -60 - sky() * 160, ph: sky() * 9 }));
  let z0 = 2;
  let z1 = 1;

  return {
    async mount(c) {
      ctx = c;
      await Promise.all([c.characters.load(), c.environments.load('lake')]);
      st = new PixelStage(c, styles.overlay);
      lake = c.environments.lake();
      sergio = c.characters.create('sergio');
      cielo = c.characters.create('cielo');
      sergio.setPose('sit_r').setExpression('soft');
      cielo.setPose('sit_r').setExpression('blush');
      cielo.flip = true;
      jellies = makeJellies(c.reducedMotion ? 10 : 22);
      const tx = c.config.texts.final;
      const title = document.createElement('h1');
      title.className = styles.title;
      title.textContent = tx.titulo;
      const phrase = document.createElement('p');
      phrase.className = styles.phrase;
      phrase.textContent = tx.frase;
      const tm = c.config.timings.bote;
      st.overlay.style.setProperty('--t-title', `${tm.titulo}s`);
      st.overlay.style.setProperty('--t-phrase', `${tm.frase}s`);
      st.overlay.append(title, phrase);
    },

    enter() {
      const tm = ctx.config.timings.bote;
      const reduced = ctx.reducedMotion;
      ctx.audio.music('final', { fade: 3 });
      ctx.audio.ambience('lago');

      st.run(
        (dt, t) => {
          const v = st.view;
          z0 = fitZoom(v, 88, 120, 4);
          z1 = fitZoom(v, 190, 230, 3);
          // la cámara se aleja con zoom intermedio solo durante el movimiento
          const p = reduced ? 1 : ramp(t, 0.5, tm.alejarse, ease.inOutSine);
          const zf = lerp(z0, z1, p);
          st.cam.zoom = p >= 1 ? z1 : zf;
          st.cam.x = BOAT_X;
          st.cam.y = Math.round(lerp(WATER - 24, WATER - 40 - (v.h * 0.04) / z1, p));
          // estela: espuma que nace en la popa y se abre hacia atrás
          if (!reduced && Math.random() < dt * 16) {
            for (const s of [-1, 1])
              foam.spawn({
                x: BOAT_X - 40,
                y: WATER + 1,
                vx: -SPEED - 4 - Math.random() * 3,
                vy: s * (1.5 + Math.random() * 1.5),
                life: 3.2,
                color: Math.random() < 0.5 ? '#bfe6ff' : '#7fb8e6',
              });
          }
          foam.update(dt);
          sergio.update(dt);
          cielo.update(dt);
          // miradas e inclinaciones lentas
          const cycle = (t % 12) / 12;
          cielo.setExpression(cycle < 0.5 ? 'blush' : 'happy');
          sergio.setExpression(cycle < 0.5 ? 'soft' : 'happy');
        },
        (g, t) => {
          const v = st.view;
          const cam = st.cam;
          const travel = t * SPEED;
          const horizon = lake.drawBack(g, v, cam, t, { still: reduced, islandX: 620, travel: BOAT_X + travel });
          // farolillos lejanos que siguen subiendo
          g.setTransform(1, 0, 0, 1, 0, 0);
          for (const l of skyLanterns) {
            const span = v.w + 20;
            const x = ((((l.x - travel * 0.15) * 0.6) % span) + span) % span - 10;
            const y = horizon + (l.y - ((t * 2 + l.ph * 10) % 120)) * 0.6;
            if (y < -6) continue;
            glow(g, x, y, 5, 'rgba(255,180,100,0.6)', 0.8);
            g.fillStyle = '#ffd27a';
            g.fillRect(Math.round(x), Math.round(y), 1, 2);
          }
          const zz = cam.zoom;
          const waterScreen = Math.round(v.h / 2 + (WATER - cam.y) * zz);
          // medusas bajo el agua (detrás del bote)
          drawJellies(g, lake.props, jellies, v.w, v.h, waterScreen, travel, t, zz, reduced);
          // mundo
          cam.apply(g, v);
          const rock = reduced ? 0 : Math.sin(t * 1.3) * 0.9;
          const wy = Math.round(WATER + rock);
          // reflejo del bote y estela
          g.globalAlpha = 0.28;
          g.fillStyle = '#020611';
          g.fillRect(BOAT_X - 38, wy + 5, 76, 3);
          g.fillRect(BOAT_X - 30, wy + 8, 60, 2);
          g.globalAlpha = 1;
          foam.draw(g);
          // V de la estela (líneas que se abren)
          if (!reduced) {
            for (let i = 0; i < 14; i++) {
              const d = i * 4 + ((t * SPEED) % 4);
              g.globalAlpha = 0.5 * (1 - i / 14);
              g.fillStyle = '#a9d8ff';
              g.fillRect(Math.round(BOAT_X - 42 - d), Math.round(wy + 1 + d * 0.18), 2, 1);
              g.fillRect(Math.round(BOAT_X - 42 - d), Math.round(wy + 2 - d * 0.04), 2, 1);
            }
            g.globalAlpha = 1;
          }
          lake.drawBoat(g, 'back', BOAT_X, wy);
          const lean = !reduced && (t % 12) / 12 > 0.55 && (t % 12) / 12 < 0.92 ? 1 : 0;
          sergio.draw(g, BOAT_X - 16 + lean, wy - 6);
          cielo.draw(g, BOAT_X + 16 - lean, wy - 6);
          // farol de proa (luz cálida) y su reflejo
          glow(g, BOAT_X + 40, wy - 14, 14, 'rgba(255,190,110,0.6)', 0.9 + 0.1 * Math.sin(t * 6));
          lake.props.draw(g, `lantern.${Math.floor(t * 3) % 3}`, BOAT_X + 40, wy - 8);
          lake.drawBoat(g, 'front', BOAT_X, wy);
          glow(g, BOAT_X + 40, wy + 8, 8, 'rgba(255,170,90,0.4)', 0.7);
        },
      );
    },

    exit() {},

    dispose() {
      foam.clear();
    },
  };
}
