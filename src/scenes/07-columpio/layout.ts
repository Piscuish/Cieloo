/**
 * Composición de la escena 07 según el tamaño de la vista (pura y comprobable).
 * Mundo: horizonte y = 0, centro del columpio x = 0.
 */
import type { LogicalSize } from '../../core/pixel-view';

export const SUN = { x: 6, y: -20 };
export const ROPE_DX = 27;
/** Medio alto máximo de un racimo de hojas (con frondas colgantes). */
export const LEAF_HALF = 58;

export interface Layout {
  /** Centro de cámara (mundo). */
  camX: number;
  camY: number;
  left: number;
  right: number;
  top: number;
  bottom: number;
  /** Canto superior del asiento del columpio y suelo bajo él. */
  seatY: number;
  groundY: number;
  /** Ancla de la rama de la que cuelga el columpio (sale del tronco). */
  branchY: number;
  /** Tronco del árbol (a la izquierda). */
  trunkX: number;
  /** Centro vertical de los racimos de la copa trasera y de los que cuelgan delante. */
  backLeafY: number;
  frontLeafY: number;
  short: boolean;
}

export function layout(v: LogicalSize): Layout {
  const short = v.h < 300;
  // Pantallas bajas (móvil en horizontal): el columpio sube y se recorta prado para que
  // el cielo, las montañas y el sol sigan teniendo protagonismo.
  const seatY = short ? 98 : 118;
  const groundY = seatY + 28;
  const bottom = short ? seatY + 18 : 162;
  const camY = Math.round(bottom - v.h / 2);
  const top = camY - v.h / 2;
  const left = -v.w / 2;
  const right = v.w / 2;
  const drop = short ? 16 : Math.round(Math.max(18, Math.min(54, v.h * 0.13)));
  const branchY = Math.round(top + drop);
  const trunkX = -Math.round(Math.max(64, Math.min(210, v.w * 0.34)));
  // en pantallas bajas la copa sube para dejar libre el sol
  const backLeafY = branchY - (short ? 58 : 36);
  const frontLeafY = branchY + (short ? -20 : 4);
  return { camX: 0, camY, left, right, top, bottom, seatY, groundY, branchY, trunkX, backLeafY, frontLeafY, short };
}

/**
 * Eje de la rama respecto a su ancla, a una distancia x del tronco
 * (mismo perfil que tools/art/swing_dawn.py · branch_center).
 */
export function branchCenter(x: number): number {
  return -16 * Math.exp(-x / 26) + Math.sin(x * 0.011);
}

/** Punto de la rama (canto inferior) donde se ata la cuerda que cae en wx. */
export function pivotY(l: Layout, wx: number): number {
  return Math.round(l.branchY + branchCenter(wx - l.trunkX) + 5);
}

/** Longitud de cuerda: siempre positiva y sujeta a la rama. */
export function ropeLength(l: Layout): number {
  return l.seatY - Math.max(pivotY(l, -ROPE_DX), pivotY(l, ROPE_DX));
}
