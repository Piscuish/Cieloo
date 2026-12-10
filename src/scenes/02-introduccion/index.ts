/** Escena 02 · Introducción (estrella → jardín → Sergio atrapa el corazón). */
import { CHARACTER_ASSETS } from '../../characters';
import type { SceneDefinition } from '../../core/types';
import { GARDEN_ASSETS } from '../../environments';
import { createIntroduccion } from './scene';

const definition: SceneDefinition = {
  id: '02-introduccion',
  title: 'Introducción: la estrella llega al jardín',
  assets: [...GARDEN_ASSETS, ...CHARACTER_ASSETS],
  create: createIntroduccion,
};
export default definition;
