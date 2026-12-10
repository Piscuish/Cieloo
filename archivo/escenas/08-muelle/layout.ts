/**
 * Geometría del bote (coincide con tools/art/environments.py → lake()).
 * Ancla del bote = centro de la línea de flotación. Bancos en y = -13.
 * Los personajes sentados (pose sit_r) tienen 'seat' en (-2, -7) respecto a los pies.
 */
export const BENCH_Y = -13;
export const BENCH_L = -18;
export const BENCH_R = 18;

/** Posición de los pies para que el asiento caiga sobre el banco. */
export function seatedFeet(boatX: number, waterY: number, side: 'L' | 'R'): { x: number; y: number } {
  return side === 'L'
    ? { x: boatX + BENCH_L + 2, y: waterY + BENCH_Y + 7 }
    : { x: boatX + BENCH_R - 2, y: waterY + BENCH_Y + 7 };
}
