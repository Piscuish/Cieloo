/**
 * TEXTOS EDITABLES — único lugar donde se escriben los textos visibles.
 *
 * Estado de aprobación:
 *  - `estado: 'provisional'` → texto pendiente de aprobación por Sergio. No se presenta como definitivo.
 *  - `estado: 'encargo'`     → texto literal del encargo (PROMPT_CLAUDE.md).
 *
 * Al editar: conservar las claves; las escenas solo leen de aquí.
 */
export type Expression = 'neutral' | 'smile' | 'nervous' | 'blush' | 'happy' | 'talk' | 'soft' | 'surprised';
export type Gesture = 'idle' | 'scratch' | 'shy' | 'chest' | 'open' | 'offer';

export interface Fragment {
  text: string;
  expression: Expression;
  gesture: Gesture;
}

export const texts = {
  names: { ella: 'Cielo', el: 'Sergio' },

  ui: {
    silenciar: 'Silenciar sonido',
    activarSonido: 'Activar sonido',
    reiniciar: 'Volver a empezar',
    reiniciarConfirm: '¿Volver al principio?',
    si: 'Sí',
    no: 'No',
    cargando: 'Preparando…',
    continuar: 'Continuar',
    tocaParaContinuar: 'Toca para continuar',
  },

  bienvenida: {
    estado: 'encargo',
    saludo: 'Hola, Cielo.',
    subtitulo: 'Tengo algo que quiero decirte',
    instruccion: 'Toca el corazón para continuar',
    etiquetaCorazon: 'Corazón rosa. Tócalo para continuar',
  },

  introduccion: {
    estado: 'provisional',
    /** Texto accesible que describe lo que ocurre (lectores de pantalla). */
    descripcion: 'Una estrella cruza el cielo nocturno y baja hasta un jardín. Sergio la atrapa: es el corazón.',
    continuar: 'Toca para continuar',
  },

  declaracion: {
    estado: 'encargo',
    siguiente: 'Siguiente',
    verTodo: 'Ver el mensaje completo',
    cerrar: 'Cerrar',
    tituloCompleto: 'Lo que quiero decirte',
    /** Texto literal del encargo dividido en fragmentos con gesto y expresión sincronizados. */
    fragmentos: [
      {
        text: 'Cielo, quiero sincerarme contigo y decirte lo que siento.',
        expression: 'nervous',
        gesture: 'scratch',
      },
      {
        text: 'Sé que no llevamos mucho tiempo conociéndonos, pero me gusta mucho hablar contigo y me la paso muy bien contigo.',
        expression: 'smile',
        gesture: 'shy',
      },
      {
        text: 'Ya no quiero seguir conociéndote solamente como un amigo.',
        expression: 'soft',
        gesture: 'idle',
      },
      { text: 'Me gustas.', expression: 'blush', gesture: 'chest' },
      {
        text: 'Quiero ser más cariñoso contigo, un poquito más lanzado, llamarte de formas diferentes y seguir conociéndote con la intención de ser algo más.',
        expression: 'happy',
        gesture: 'open',
      },
      {
        text: 'Quiero saber si tú también sientes lo mismo por mí.',
        expression: 'nervous',
        gesture: 'offer',
      },
    ] satisfies readonly Fragment[],
  },

  pregunta: {
    estado: 'encargo',
    texto: 'Cielo, ¿te gustaría ser mi novia?',
    si1: 'Siii ♡',
    si2: 'Obvio siii ♡',
    hablar: 'Prefiero hablarlo contigo',
    ayuda: 'Elige una respuesta. Nadie más la verá: no se guarda ni se envía.',
    /** Anuncio accesible al elegir «hablar» (vuelve al inicio con calma). */
    volviendo: 'Claro. Volvemos al inicio con calma.',
  },

  celebracion: {
    estado: 'provisional',
    afirmativa: ['Me siento muy bien cuando estoy contigo, Cielo.', 'Te preparé algo especial.'],
    hablar: [
      'Gracias por decírmelo con sinceridad.',
      'Cuando quieras, lo hablamos con calma.',
      'Igual te preparé algo. Es para ti, sin ningún compromiso.',
    ],
  },

  regalos: {
    estado: 'provisional',
    /** Descripción accesible de la presentación automática de los regalos. */
    descripcion:
      'Se desata el lazo de una caja y salen los regalos: un ramo de rosas rosadas, peonías y tulipanes y una carta.',
    continuar: 'Continuar',
    etiquetas: {
      flores: 'Ramo de rosas rosadas, peonías y tulipanes',
      carta: 'Carta',
    },
  },

  /** CARTA — texto DEFINITIVO entregado por Sergio (literal, no resumir ni modificar). */
  carta: {
    estado: 'encargo',
    abrir: 'Abrir la carta',
    encabezado: 'Para ti, Cielo. ♡',
    parrafos: [
      'Sé que llevamos poco tiempo conociéndonos, pero en este tiempo me la he pasado muy bien contigo.',
      'Me gusta cómo eres, tu personalidad, tu forma de expresarte y lo bien que me siento cuando estoy contigo. Disfruto mucho nuestras conversaciones, nuestras risas y cada pequeño momento que compartimos.',
      'Quiero conocerte mucho más y también quiero que tú me conozcas a mí. Quiero descubrir esas pequeñas cosas que te hacen feliz, conocer tus gustos, tus ocurrencias y todas esas cosas que te hacen ser tú.',
      'Quiero compartir más momentos contigo, tener más confianza, volvernos más íntimos y sentir que podemos ser nosotros mismos cuando estamos juntos.',
      'Quiero tener la libertad de ser más cariñoso contigo, consentirte, coquetearte, llamarte de formas bonitas y demostrarte lo mucho que me gustas.',
      'No quiero apresurar las cosas, simplemente quiero disfrutar de conocerte y descubrir hasta dónde podemos llegar juntos.',
      'Todavía nos queda mucho por conocer el uno del otro, y eso es algo que me hace mucha ilusión.',
      'Estoy feliz de haberte conocido, Cielo, y espero que esto sea el comienzo de algo muy bonito entre nosotros.',
    ],
    firma: 'Con cariño, Sergio. ♡',
    continuar: 'Continuar',
    regionEtiqueta: 'Carta de Sergio para Cielo',
  },

  /** Final definitivo (v1.4): columpio al amanecer. Textos exactos del encargo. */
  columpio: {
    estado: 'encargo',
    titulo: 'Cielo y Sergio',
    frase: 'Estoy feliz de haberte conocido.',
    descripcion: 'Cielo y Sergio, abrazados en un columpio bajo un gran árbol, contemplan el amanecer sobre el lago.',
  },
} as const;

export type Texts = typeof texts;
