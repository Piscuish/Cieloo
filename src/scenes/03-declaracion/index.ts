/** Escena 03 · Declaración por fragmentos. */
import { CHARACTER_ASSETS } from '../../characters';
import type { SceneDefinition } from '../../core/types';
import { GARDEN_ASSETS } from '../../environments';
import { createDeclaracion } from './scene';

const definition: SceneDefinition = {
  id: '03-declaracion',
  title: 'Declaración',
  assets: [...GARDEN_ASSETS, ...CHARACTER_ASSETS],
  create: createDeclaracion,
};
export default definition;
