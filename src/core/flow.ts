import type { SceneId, StoryState } from './types';

/**
 * Máquina de estados de la historia. Única fuente de verdad del orden de escenas.
 *
 *   01 → 02 → 03 → 04 ── afirmativa («Siii ♡» / «Obvio siii ♡») → 05 → 06 → 07-columpio (final permanente)
 *   («Prefiero hablarlo contigo» no hace nada desde la v1.3; la ruta 'hablar' se conserva por contrato.)
 */
export function nextScene(current: SceneId, state: StoryState): SceneId | null {
  switch (current) {
    case '01-bienvenida':
      return '02-introduccion';
    case '02-introduccion':
      return '03-declaracion';
    case '03-declaracion':
      return '04-pregunta';
    case '04-pregunta':
      // Nunca se infiere consentimiento: sin ruta explícita no se avanza.
      if (state.route === 'hablar') return '01-bienvenida';
      return state.route === 'afirmativa' ? '05-celebracion' : null;
    case '05-celebracion':
      return '06-regalos';
    case '06-regalos':
      return state.route === 'afirmativa' ? '07-columpio' : null;
    case '07-columpio':
      return null; // final permanente, sin cierre automático ni vuelta al inicio
  }
}

/** Escenas siguientes probables (para precargar). */
export function likelyNext(current: SceneId, state: StoryState): SceneId[] {
  if (current === '04-pregunta') return ['05-celebracion'];
  const n = nextScene(current, { ...state, route: state.route ?? 'afirmativa' });
  return n ? [n] : [];
}
