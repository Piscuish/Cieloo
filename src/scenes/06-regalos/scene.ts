/**
 * 06 · Regalos (presentación automática)
 * Sin tener que tocar nada: el lazo se desata, la tapa se abre y los regalos salen
 * por turnos con partículas y sonido propios:
 *   1. flores: brotan DE LA CAJA y florecen (rosa, peonía, tulipán) → el ramo sube de la caja → Sergio se lo entrega a Cielo;
 *   2. carta: sube flotando y pasa a primer plano, rodeada de flores (submódulo carta/).
 * La carta no se cierra sola; «Continuar» aparece con discreción (→ 07).
 */
import type { Character } from '../../characters';
import { glow } from '../../core/engine/draw';
import { ease, quad, ramp } from '../../core/engine/math';
import { Particles } from '../../core/engine/particles';
import { SpriteSheet, type SheetMeta } from '../../core/engine/sprites';
import { PixelStage, contactShadow } from '../../core/engine/stage';
import type { GiftId, SceneContext, SceneModule } from '../../core/types';
import { GIFT_IDS } from '../../core/types';
import type { Garden } from '../../environments';
import { announce, el, pixelButton } from '../../ui';
import boxPng from './assets/box.png';
import boxMeta from './assets/box.json';
import { createCarta, type Carta } from './carta';
import { FLORES_LISTO, createFlores } from './flores';
import type { GiftPiece } from './gift-view';
import styles from './regalos.module.css';

const SX = 400;
const SY = 22;
const SERGIO_X = SX - 32;
const CIELO_X = SX + 32;
const BOX = { x: SX, y: SY + 16 };
/** Dónde termina cada regalo al salir de la caja. */
const SPOTS: Record<GiftId, { x: number; y: number }> = {
  /** Base de los tallos: dentro de la caja abierta (el frente de la caja tapa su arranque). */
  flores: { x: SX, y: SY + 2 },
  carta: { x: SX, y: SY - 40 },
};
/** Duración del vuelo desde la caja hasta su sitio. */
const FLIGHT: Record<GiftId, number> = { flores: 0, carta: 1.1 };
/** El ramo ya formado sube por encima del borde de la caja antes de la entrega. */
const BOUQUET_UP = { x: SX, y: SY - 12 };

type Phase = 'wait' | 'untie' | 'lid' | 'gifts' | 'letter';

export function createRegalos(): SceneModule {
  let ctx!: SceneContext;
  let st!: PixelStage;
  let garden!: Garden;
  let sergio!: Character;
  let cielo!: Character;
  let box!: SpriteSheet;
  let flores!: ReturnType<typeof createFlores>;
  let carta!: Carta;
  let pieces!: Record<GiftId, GiftPiece>;
  let phase: Phase = 'wait';
  let phaseAt = 0;
  /** Momento (tiempo de escena) en que salió cada regalo. */
  const out = new Map<GiftId, number>();
  let deliverAt = -1;
  let delivered = false;
  let letterAt = -1;
  const parts = new Particles(300, 13);
  let layer!: HTMLDivElement;
  let contBtn!: HTMLButtonElement;
  let speed = 1;

  const setPhase = (p: Phase) => {
    phase = p;
    phaseAt = st.time;
  };
  /** Tiempos de config/timings.ts → regalos (comprimidos con movimiento reducido). */
  const tm = () => ctx.config.timings.regalos;
  const sec = (s: number) => s * speed;

  function burst(x: number, y: number, n: number, colors: string[]): void {
    for (let i = 0; i < n; i++)
      parts.spawn({
        x: x + (parts.r() - 0.5) * 10,
        y,
        vx: (parts.r() - 0.5) * 46,
        vy: -22 - parts.r() * 34,
        gravity: 36,
        life: 1.3,
        kind: i % 4 === 0 ? 'heart' : 'spark',
        size: i % 4 === 0 ? 2 : 1,
        color: colors[i % colors.length],
      });
  }

  function release(id: GiftId): void {
    if (out.has(id)) return;
    out.set(id, st.time);
    ctx.markGift(id);
    ctx.audio.sfx(pieces[id].sfx, { volume: id === 'carta' ? 0.7 : 0.85 });
    burst(BOX.x, BOX.y - 22, ctx.reducedMotion ? 8 : 18, id === 'flores' ? ['#ffd3e4', '#f3a5c4', '#9be29b'] : ['#fff1bf', '#ffd3e4', '#6FD6FF']);
    announce(ctx.config.texts.regalos.etiquetas[id]);
    if (id === 'carta') sergio.setExpression('blush');
  }

  /** Posición de un regalo: vuelo en arco desde la caja hasta su sitio. */
  function giftPos(id: GiftId, t: number): { x: number; y: number } {
    const s = SPOTS[id];
    const age = t - (out.get(id) ?? t);
    const fl = sec(FLIGHT[id]);
    if (fl <= 0 || age >= fl) {
      if (id === 'carta') return { x: s.x, y: s.y + Math.round(Math.sin(t * 2) * 1.5) };
      return s;
    }
    const p = ramp(age, 0, fl, id === 'carta' ? ease.inOutSine : ease.outQuad);
    const apex = id === 'carta' ? (BOX.y - 20 + s.y) / 2 : Math.min(BOX.y, s.y) - 30;
    return { x: quad(BOX.x, (BOX.x + s.x) / 2, s.x, p), y: quad(BOX.y - 18, apex, s.y, p) };
  }

  function openLetter(): void {
    if (letterAt >= 0) return;
    letterAt = st.time;
    setPhase('letter');
    layer.hidden = false;
    carta.open({
      ctx,
      layer,
      reducedMotion: ctx.reducedMotion,
      toView: (x, y) => {
        const r = st.pc.canvas.getBoundingClientRect();
        const v = st.view;
        return { x: ((x - r.left) * v.w) / r.width, y: ((y - r.top) * v.h) / r.height };
      },
      onReady: () => {
        contBtn.hidden = false;
      },
    });
    announce(ctx.config.texts.carta.regionEtiqueta);
  }

  return {
    async mount(c) {
      ctx = c;
      speed = c.reducedMotion ? 0.25 : 1;
      await Promise.all([c.characters.load(), c.environments.load('garden')]);
      st = new PixelStage(c, styles.overlay);
      garden = c.environments.garden();
      sergio = c.characters.create('sergio');
      cielo = c.characters.create('cielo');
      sergio.setPose('stand_r').setExpression('smile');
      cielo.setPose('stand_r').setExpression('smile');
      cielo.flip = true;
      box = new SpriteSheet(c.assets.get(boxPng), boxMeta as unknown as SheetMeta);
      flores = createFlores();
      carta = createCarta(c.config);
      pieces = { flores, carta };
      for (const p of Object.values(pieces)) p.load(c);

      const t = c.config.texts.regalos;
      const desc = el('p', styles.srOnly, t.descripcion);
      layer = el('div', styles.letterLayer);
      layer.hidden = true;
      contBtn = pixelButton(t.continuar, 'ghost', styles.cont);
      contBtn.hidden = true;
      contBtn.addEventListener('click', () => ctx.complete({ transition: 'fade-black' }));
      layer.append(contBtn);
      st.overlay.append(desc, layer);
    },

    enter() {
      const reduced = ctx.reducedMotion;
      ctx.audio.music('regalos', { fade: 2 });
      ctx.audio.ambience('jardin');
      phaseAt = 0;

      st.run(
        (dt, t) => {
          const v = st.view;
          const rest = garden.restView(v, SX, 96, 150);
          Object.assign(st.cam, { x: rest.x, y: rest.y + 6, zoom: rest.zoom });
          const T = tm();
          const k = t - phaseAt;
          if (phase === 'wait' && k >= sec(T.inicio)) {
            setPhase('untie');
            ctx.audio.sfx('lazo');
            sergio.setExpression('nervous');
            cielo.setExpression('surprised');
          } else if (phase === 'untie' && k >= sec(T.lazo)) {
            setPhase('lid');
            ctx.audio.sfx('caja');
          } else if (phase === 'lid' && k >= sec(T.tapa)) {
            setPhase('gifts');
            burst(BOX.x, BOX.y - 22, reduced ? 12 : 36, ['#fff1bf', '#ffd3e4', '#6FD6FF']);
            sergio.setExpression('happy');
            cielo.setExpression('happy');
          } else if (phase === 'gifts') {
            for (const id of GIFT_IDS) if (k >= sec(T.salida[id])) release(id);
            // entrega del ramo cuando ya está formado
            const fAge = t - (out.get('flores') ?? t);
            if (deliverAt < 0 && out.has('flores') && fAge >= sec(FLORES_LISTO + 0.4)) {
              deliverAt = t;
              sergio.setPose('reach_r').setExpression('blush');
              cielo.setPose('reach_r').setExpression('happy');
            }
            if (k >= sec(T.carta)) openLetter();
          }
          if (deliverAt >= 0 && !delivered && t - deliverAt > sec(1.6)) {
            delivered = true;
            sergio.setPose('stand_r').setExpression('blush');
            cielo.setPose('stand_r').setExpression('blush');
          }
          carta.update(dt);
          sergio.update(dt);
          cielo.update(dt);
          parts.update(dt);
        },
        (g, t) => {
          const v = st.view;
          const cam = st.cam;
          garden.drawBack(g, v, cam, t, ctx.reducedMotion);
          cam.apply(g, v);
          contactShadow(g, SERGIO_X, SY, 22);
          contactShadow(g, CIELO_X, SY, 22);
          sergio.draw(g, SERGIO_X, SY);
          cielo.draw(g, CIELO_X, SY);
          // ramo: en vuelo hacia las manos de Cielo / ya entregado
          const hand = cielo.point('handN', CIELO_X, SY) ?? { x: CIELO_X - 4, y: SY - 15 };
          if (delivered) flores.sheet().draw(g, 'bouquet_s', hand.x, hand.y + 10);
          else if (deliverAt >= 0) {
            const p = ramp(t - deliverAt, 0, sec(1.6), ease.inOutCubic);
            const s = BOUQUET_UP;
            flores.sheet().draw(g, 'bouquet_s', quad(s.x, (s.x + hand.x) / 2, hand.x, p), quad(s.y, SY - 34, hand.y + 10, p));
          }
          // caja
          const k = t - phaseAt;
          contactShadow(g, BOX.x, BOX.y, 40, 0.45);
          // flores brotando dentro de la caja (se dibujan detrás del frente de la caja)
          const fAge = out.has('flores') ? t - out.get('flores')! : -1;
          if (fAge >= 0 && deliverAt < 0 && fAge < sec(FLORES_LISTO)) {
            glow(g, BOX.x, BOX.y - 26, 22, 'rgba(255,200,225,0.45)', 0.8);
            flores.draw(g, SPOTS.flores.x, SPOTS.flores.y, t, fAge / speed);
          }
          if (phase === 'wait') {
            const wob = ctx.reducedMotion ? 0 : Math.round(Math.sin(t * 3) * 0.5);
            glow(g, BOX.x, BOX.y - 20, 30, 'rgba(243,165,196,0.35)', 0.6 + 0.3 * Math.sin(t * 2));
            box.draw(g, 'untie.0', BOX.x, BOX.y + wob);
          } else if (phase === 'untie') {
            const i = Math.min(4, Math.floor((k / sec(tm().lazo)) * 5));
            box.draw(g, `untie.${i}`, BOX.x, BOX.y);
          } else if (phase === 'lid') {
            const i = Math.min(3, Math.floor((k / sec(tm().tapa)) * 4));
            glow(g, BOX.x, BOX.y - 24, 30 * (i / 3), 'rgba(255,240,190,0.7)', 1);
            box.draw(g, `open.${i}`, BOX.x, BOX.y);
          } else {
            box.draw(g, 'empty', BOX.x, BOX.y);
            glow(g, BOX.x, BOX.y - 24, 16, 'rgba(255,240,190,0.5)', 0.6 + 0.2 * Math.sin(t * 2));
          }
          // regalos que ya salieron (de atrás hacia delante)
          // el ramo ya formado sale por encima del borde de la caja
          if (fAge >= sec(FLORES_LISTO) && deliverAt < 0) {
            const up = ramp(fAge, sec(FLORES_LISTO), sec(FLORES_LISTO + 0.4), ease.outQuad);
            glow(g, BOX.x, BOX.y - 30, 18, 'rgba(255,220,235,0.5)', 0.8);
            flores.sheet().draw(g, 'bouquet_s', BOX.x, Math.round(SPOTS.flores.y + (BOUQUET_UP.y - SPOTS.flores.y) * up));
          }
          // la carta, cuando sale, sube flotando
          if (out.has('carta') && letterAt < 0) {
            const p = giftPos('carta', t);
            carta.draw(g, p.x, p.y, t, t - out.get('carta')!);
          }
          garden.drawFireflies(g, v, cam, t, ctx.reducedMotion);
          cam.apply(g, v);
          parts.draw(g);
          garden.drawFront(g, v, cam);
          // la carta en primer plano, rodeada de flores
          if (carta.isOpen) {
            carta.drawLetter(g, v, t);
            g.setTransform(1, 0, 0, 1, 0, 0);
          }
        },
      );
    },

    exit() {
      contBtn.disabled = true;
    },

    dispose() {
      carta.close();
      parts.clear();
    },
  };
}
