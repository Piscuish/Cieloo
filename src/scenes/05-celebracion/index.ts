/** Escena 05 · Respuesta (abrazo y celebración, o mensaje respetuoso). */
import { CHARACTER_ASSETS } from '../../characters';
import type { SceneDefinition } from '../../core/types';
import { GARDEN_ASSETS } from '../../environments';
import { createCelebracion } from './scene';

const definition: SceneDefinition = {
  id: '05-celebracion',
  title: 'La respuesta',
  assets: [...GARDEN_ASSETS, ...CHARACTER_ASSETS],
  devState: { route: 'afirmativa' },
  create: createCelebracion,
};
export default definition;
