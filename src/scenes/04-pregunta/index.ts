/** Escena 04 · Pregunta. */
import { CHARACTER_ASSETS } from '../../characters';
import type { SceneDefinition } from '../../core/types';
import { GARDEN_ASSETS } from '../../environments';
import { createPregunta } from './scene';

const definition: SceneDefinition = {
  id: '04-pregunta',
  title: 'La pregunta',
  assets: [...GARDEN_ASSETS, ...CHARACTER_ASSETS],
  create: createPregunta,
};
export default definition;
