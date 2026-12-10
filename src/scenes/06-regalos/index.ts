/**
 * Escena 06 · Regalos (presentación automática). Submódulos independientes:
 *   flores/ · carta/  (contrato en gift-view.ts)
 */
import { CHARACTER_ASSETS } from '../../characters';
import type { SceneDefinition } from '../../core/types';
import { GARDEN_ASSETS } from '../../environments';
import boxPng from './assets/box.png';
import floresPng from './flores/assets/flores.png';
import cartaPng from './carta/assets/carta.png';
import decoPng from './carta/assets/deco.png';
import { createRegalos } from './scene';

const definition: SceneDefinition = {
  id: '06-regalos',
  title: 'Regalos',
  assets: [...GARDEN_ASSETS, ...CHARACTER_ASSETS, boxPng, floresPng, cartaPng, decoPng],
  devState: { route: 'afirmativa' },
  create: createRegalos,
};
export default definition;
