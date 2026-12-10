/** Escena 07 · Columpio al amanecer — final definitivo en bucle permanente (solo ruta afirmativa). */
import type { SceneDefinition } from '../../core/types';
import dawnPng from './assets/dawn.png';
import hillPng from './assets/hill.png';
import lakePng from './assets/lake.png';
import mountainsPng from './assets/mountains.png';
import skyPng from './assets/sky.png';
import { createColumpio } from './scene';

const definition: SceneDefinition = {
  id: '07-columpio',
  title: 'Final: Cielo y Sergio en el columpio al amanecer',
  assets: [skyPng, mountainsPng, lakePng, hillPng, dawnPng],
  devState: { route: 'afirmativa', giftsOpened: ['flores', 'carta'] },
  create: createColumpio,
};
export default definition;
