/**
 * MAPA DE AUDIO EDITABLE. Archivos locales generados con ElevenLabs (ver
 * tools/audio/elevenlabs_manifest.json). Sin llamadas a API en tiempo de ejecución.
 */
import m1 from '../audio/assets/music/m1-jardin.mp3?url';
import m2 from '../audio/assets/music/m2-regalos.mp3?url';
import m3 from '../audio/assets/music/m3-celebracion.mp3?url';
import m6 from '../audio/assets/music/m6-columpio.mp3?url';
import latido from '../audio/assets/sfx/latido.mp3?url';
import particulas from '../audio/assets/sfx/particulas.mp3?url';
import estrella from '../audio/assets/sfx/estrella.mp3?url';
import atrapar from '../audio/assets/sfx/atrapar.mp3?url';
import jardin from '../audio/assets/sfx/jardin-ambiente.mp3?url';
import elegir from '../audio/assets/sfx/elegir.mp3?url';
import celebracion from '../audio/assets/sfx/celebracion.mp3?url';
import lazo from '../audio/assets/sfx/lazo.mp3?url';
import caja from '../audio/assets/sfx/caja.mp3?url';
import florecer from '../audio/assets/sfx/florecer.mp3?url';
import peluche from '../audio/assets/sfx/peluche.mp3?url';
import sobre from '../audio/assets/sfx/sobre-carta.mp3?url';
import amanecer from '../audio/assets/sfx/amanecer-columpio.mp3?url';

export interface Cue {
  url: string;
  volume: number;
  loop?: boolean;
  /** Para bucles musicales: punto de reinicio (s). */
  loopStart?: number;
}

export const music = {
  jardin: { url: m1, volume: 0.55, loop: true },
  regalos: { url: m2, volume: 0.5, loop: true },
  celebracion: { url: m3, volume: 0.55, loop: true },
  /** Final 07-columpio: piano, guitarra y cuerdas suaves; bucle sin costura (v1.4). */
  columpio: { url: m6, volume: 0.58, loop: true },
} satisfies Record<string, Cue>;

export const ambience = {
  jardin: { url: jardin, volume: 0.32, loop: true },
  /** Amanecer: pájaros, brisa, hojas, agua tranquila y la cuerda del columpio (60 s en bucle). */
  amanecer: { url: amanecer, volume: 0.5, loop: true },
} satisfies Record<string, Cue>;

export const sfx = {
  latido: { url: latido, volume: 0.9 },
  particulas: { url: particulas, volume: 0.7 },
  estrella: { url: estrella, volume: 0.6 },
  atrapar: { url: atrapar, volume: 0.7 },
  elegir: { url: elegir, volume: 0.55 },
  celebracion: { url: celebracion, volume: 0.6 },
  lazo: { url: lazo, volume: 0.8 },
  caja: { url: caja, volume: 0.7 },
  florecer: { url: florecer, volume: 0.6 },
  peluche: { url: peluche, volume: 0.6 },
  sobre: { url: sobre, volume: 0.8 },
} satisfies Record<string, Cue>;

export type MusicCue = keyof typeof music;
export type AmbienceCue = keyof typeof ambience;
export type SfxCue = keyof typeof sfx;

export const audioConfig = {
  music,
  ambience,
  sfx,
  /** Volumen maestro y fundidos (s). */
  master: 0.9,
  musicFade: 1.6,
};
