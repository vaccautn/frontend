/** Identificación del animal: caravana visual y EID. Espejo de
 * backend/app/services/caravana.py (el servidor vuelve a validar).
 *
 * - Caravana visual (Res. SENASA 257/2017): CUIG (2 letras y 3 números),
 *   código del animal de A000 a ZZZ9 (1 letra y 3 números, 2 letras y 2
 *   números o 3 letras y 1 número) y dígito verificador (1 número). El dígito
 *   se exige pero todavía no se verifica: falta la tabla de la Disp. DNSA 32/2006.
 * - EID: 15 dígitos (identificación electrónica, Res. SENASA 530/2025).
 *
 * Se aceptan espacios y guiones como separadores; se guardan sin ellos y la
 * caravana en mayúsculas. Solo letras A-Z (sin Ñ). */

export const MENSAJE_FORMATO_CARAVANA =
  "La caravana debe tener el formato de SENASA: CUIG (2 letras y 3 números), número del animal (de A000 a ZZZ9) y dígito verificador. Ej.: AB123 A001 5.";

export const MENSAJE_CARAVANA_ELECTRONICA = `Eso parece el número de la identificación electrónica: cargalo como EID. ${MENSAJE_FORMATO_CARAVANA}`;

export const MENSAJE_FORMATO_EID =
  "El EID (identificación electrónica) debe tener exactamente 15 dígitos.";

const PATRON_CARAVANA =
  /^[A-Z]{2}[0-9]{3}(?:[A-Z][0-9]{3}|[A-Z]{2}[0-9]{2}|[A-Z]{3}[0-9])[0-9]$/;
const PATRON_EID = /^[0-9]{15}$/;
const SEPARADORES = /[\s-]+/g;

/** Mayúsculas, sin espacios ni guiones: "ab123-a001 5" → "AB123A0015". */
export function normalizarCaravana(valor: string): string {
  return valor.replace(SEPARADORES, "").toUpperCase();
}

/** Recibe la caravana ya normalizada. */
export function esCaravanaValida(caravana: string): boolean {
  return PATRON_CARAVANA.test(caravana);
}

/** Mensaje para una caravana (ya normalizada) que no cumple el formato; null si lo cumple. */
export function errorCaravana(caravana: string): string | null {
  if (esCaravanaValida(caravana)) return null;
  return esEidValido(caravana)
    ? MENSAJE_CARAVANA_ELECTRONICA
    : MENSAJE_FORMATO_CARAVANA;
}

/** Sin espacios ni guiones: "032 000 123456789" → "032000123456789". */
export function normalizarEid(valor: string): string {
  return valor.replace(SEPARADORES, "");
}

/** Recibe el EID ya normalizado. */
export function esEidValido(eid: string): boolean {
  return PATRON_EID.test(eid);
}

/** El EID es opcional: vacío no es error. */
export function errorEid(valor: string): string | null {
  const eid = normalizarEid(valor);
  if (!eid) return null;
  return esEidValido(eid) ? null : MENSAJE_FORMATO_EID;
}
