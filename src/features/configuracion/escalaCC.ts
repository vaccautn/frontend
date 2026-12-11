import { getStoredUser } from "@/features/auth";

/** Escala en la que el usuario ve la CC. La base siempre guarda 1 a 5: la
 * escala 1 a 9 es solo de visualización (y de carga, con los valores
 * impares, que son los que tienen equivalente exacto). */
export type EscalaCC = 5 | 9;

export function escalaCC(): EscalaCC {
  return getStoredUser()?.escala_cc === 9 ? 9 : 5;
}

/** Valor guardado (1 a 5) en la escala del usuario. En 1 a 9: 1→1, 2→3,
 * 3→5, 4→7, 5→9. Es lineal, así que los promedios se convierten igual. */
export function aEscala(valor: number, escala: EscalaCC = escalaCC()): number {
  return escala === 9 ? valor * 2 - 1 : valor;
}

/** CC lista para mostrar en la escala del usuario. Sin `decimales`, los
 * enteros se muestran enteros y el resto con un decimal. */
export function formatCC(
  valor: number | null | undefined,
  decimales?: number,
  escala: EscalaCC = escalaCC(),
): string {
  if (valor === null || valor === undefined || Number.isNaN(valor)) return "—";
  const convertido = aEscala(valor, escala);
  if (decimales !== undefined) return convertido.toFixed(decimales);
  return Number.isInteger(convertido) ? String(convertido) : convertido.toFixed(1);
}

/** "1 a 5" o "1 a 9". */
export function rangoEscalaCC(escala: EscalaCC = escalaCC()): string {
  return `1 a ${escala}`;
}

/** Valores que se pueden guardar (1 a 5), en el orden en que se ofrecen. */
export const VALORES_CC = [1, 2, 3, 4, 5] as const;
