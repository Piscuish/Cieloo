/**
 * TIEMPOS EDITABLES (segundos). Las escenas leen de aquí; con movimiento reducido
 * se usan versiones más cortas y sin desplazamientos amplios.
 */
export const timings = {
  /** Duración de transiciones entre escenas. */
  transition: { fade: 0.9, crossfade: 1.1, reduced: 0.35 },

  bienvenida: {
    saludoIn: 0.6,
    subtituloIn: 1.9,
    instruccionIn: 3.0,
    corazonIn: 1.2,
    /** Transformación corazón → partículas → estrella (4–6 s según encargo). */
    explosion: 1.4,
    estrellaSale: 4.8,
  },

  introduccion: {
    /** Recorrido de la estrella y la cámara del cielo al jardín. */
    descenso: 6.2,
    atrapa: 6.6,
    reaccion: 8.4,
    fin: 10.5,
  },

  declaracion: {
    /** Caracteres por segundo del texto progresivo. */
    cps: 26,
    /** Pausa mínima antes de poder avanzar tras terminar un fragmento. */
    lecturaMin: 0.8,
  },

  pregunta: { aparicion: 1.2, botones: 2.0 },

  celebracion: { llegada: 3.0, abrazo: 4.2, celebracion: 7.5, fin: 12.5, finHablar: 9.0 },

  regalos: {
    /** Pausa antes de que el lazo empiece a desatarse. */
    inicio: 0.9,
    lazo: 1.6,
    tapa: 1.0,
    /** Salida de cada regalo, contada desde que se abre la tapa. */
    salida: { flores: 0.3, carta: 4.6 },
    /** La carta pasa a primer plano (desde que se abre la tapa). */
    carta: 6.4,
  },

  /** Final 07-columpio: aparición lenta de los textos (s desde la entrada). */
  columpio: { titulo: 2.5, frase: 5.0 },
} as const;

export type Timings = typeof timings;
