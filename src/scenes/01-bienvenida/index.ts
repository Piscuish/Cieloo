/** Escena 01 · Bienvenida. Entrada pública del módulo. */
import type { SceneDefinition } from '../../core/types';
import { createBienvenida } from './scene';

const definition: SceneDefinition = {
  id: '01-bienvenida',
  title: 'Bienvenida',
  assets: [],
  create: createBienvenida,
};
export default definition;
