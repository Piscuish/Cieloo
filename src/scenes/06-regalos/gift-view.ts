/**
 * Contrato interno de la escena 06 para cada regalo (flores, carta).
 * Cada submódulo vive en su carpeta con sus recursos; solo depende de este contrato y
 * de servicios del contexto. Así se puede modificar un regalo sin tocar el resto.
 *
 * Los regalos se presentan solos (sin tener que tocarlos): la escena los saca de la
 * caja por turnos y cada submódulo anima su propia aparición según `age`.
 */
import type { GiftId, SceneContext } from '../../core/types';

export interface GiftPiece {
  readonly id: GiftId;
  /** URLs de imágenes del regalo (precarga de la escena). */
  readonly assets: readonly string[];
  /** Prepara las hojas (tras la precarga). */
  load(ctx: SceneContext): void;
  /**
   * Dibuja el regalo con el ancla (pies/base) en (x, y).
   * `age`: segundos desde que salió de la caja (anima su presentación).
   */
  draw(g: CanvasRenderingContext2D, x: number, y: number, t: number, age: number): void;
  /** Sonido propio al aparecer. */
  readonly sfx: 'florecer' | 'sobre';
}
