/** Escena 08 · Muelle (solo ruta afirmativa). */
import { CHARACTER_ASSETS } from '../../characters';
import type { SceneDefinition } from '../../core/types';
import { LAKE_ASSETS } from '../../environments';
import { createMuelle } from './scene';

const definition: SceneDefinition = {
  id: '08-muelle',
  title: 'El muelle',
  assets: [...LAKE_ASSETS, ...CHARACTER_ASSETS],
  devState: { route: 'afirmativa', giftsOpened: ['flores', 'carta'] },
  create: createMuelle,
};
export default definition;
