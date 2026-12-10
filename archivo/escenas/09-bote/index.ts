/** Escena 09 · Bote — final en bucle permanente (solo ruta afirmativa). */
import { CHARACTER_ASSETS } from '../../characters';
import type { SceneDefinition } from '../../core/types';
import { LAKE_ASSETS } from '../../environments';
import { createBote } from './scene';

const definition: SceneDefinition = {
  id: '09-bote',
  title: 'Final: Cielo y Sergio en el bote',
  assets: [...LAKE_ASSETS, ...CHARACTER_ASSETS],
  devState: { route: 'afirmativa', giftsOpened: ['flores', 'carta'] },
  create: createBote,
};
export default definition;
