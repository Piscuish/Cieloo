import { texts } from './texts';
import { timings } from './timings';
import { audioConfig } from './audio';

/** Configuración central: textos, tiempos, audio y nombres. */
export const config = {
  texts,
  timings,
  audio: audioConfig,
  palette: {
    negro: '#000000',
    azulNoche: '#07132F',
    azulProfundo: '#173C72',
    azulLuminoso: '#6FD6FF',
    ocaso: '#E6A078',
    rosa: '#F3A5C4',
    rosaIntenso: '#EF618D',
    crema: '#FFF3DD',
  },
} as const;

export type AppConfig = typeof config;
export type { MusicCue, AmbienceCue, SfxCue } from './audio';
