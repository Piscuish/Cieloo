/** Escena 07 · Farolillos (solo ruta afirmativa). */
import { CHARACTER_ASSETS } from '../../characters';
import type { SceneDefinition } from '../../core/types';
import { LAKE_ASSETS } from '../../environments';
import { createFarolillos } from './scene';

const definition: SceneDefinition = {
  id: '07-farolillos',
  title: 'Farolillos junto al lago',
  assets: [...LAKE_ASSETS, ...CHARACTER_ASSETS],
  devState: { route: 'afirmativa', giftsOpened: ['flores', 'carta'] },
  create: createFarolillos,
};
export default definition;
