/**
 * Registro de escenas. Único lugar que conoce todas las escenas; ninguna escena
 * importa a otra. El orden narrativo vive en core/flow.ts.
 */
import type { SceneDefinition, SceneId } from '../core/types';
import bienvenida from './01-bienvenida';
import introduccion from './02-introduccion';
import declaracion from './03-declaracion';
import pregunta from './04-pregunta';
import celebracion from './05-celebracion';
import regalos from './06-regalos';
import columpio from './07-columpio';

export const registry: Record<SceneId, SceneDefinition> = {
  '01-bienvenida': bienvenida,
  '02-introduccion': introduccion,
  '03-declaracion': declaracion,
  '04-pregunta': pregunta,
  '05-celebracion': celebracion,
  '06-regalos': regalos,
  '07-columpio': columpio,
};
