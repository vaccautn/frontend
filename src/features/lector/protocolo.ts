import {
  esEidValido,
  normalizarCaravana,
  normalizarEid,
} from "@/features/animales/utils/caravana";

/**
 * Protocolo de líneas del VaccaWho (ver "Protocolo serie" en el README de
 * vaccawho-firmware; si cambia allá, cambia acá).
 * Una línea por mensaje, terminada en "\n" (o "\r\n"):
 *
 *   CARAVANA:AB123A0015       lectura de una caravana visual
 *   EID:032000123456789       lectura de una identificación electrónica (15 dígitos)
 *   ERROR:SIN_DATOS           el lector no pudo leer una caravana válida del tag
 *
 * Cualquier otra línea es depuración y se ignora. El lector no valida el formato
 * SENASA: eso lo hace el backend al buscar el animal.
 */

export type TipoLectura = "caravana" | "eid";

export type Lectura = { tipo: TipoLectura; codigo: string };

export type MensajeLector =
  { tipo: "lectura"; lectura: Lectura } | { tipo: "error"; motivo: string };

const PREFIJO_CARAVANA = "CARAVANA:";
const PREFIJO_EID = "EID:";
const PREFIJO_ERROR = "ERROR:";

/** Interpreta una línea del lector; `null` si es depuración (o una lectura vacía). */
export function interpretarLinea(linea: string): MensajeLector | null {
  const texto = linea.trim();
  if (texto.startsWith(PREFIJO_CARAVANA)) {
    const codigo = normalizarCaravana(texto.slice(PREFIJO_CARAVANA.length));
    if (!codigo) return null;
    // Un tag grabado con los 15 dígitos de la electrónica es un EID, aunque
    // llegue como caravana: así se busca (y se da de alta) en el campo correcto.
    const tipo: TipoLectura = esEidValido(codigo) ? "eid" : "caravana";
    return { tipo: "lectura", lectura: { tipo, codigo } };
  }
  if (texto.startsWith(PREFIJO_EID)) {
    const codigo = normalizarEid(texto.slice(PREFIJO_EID.length));
    return codigo
      ? { tipo: "lectura", lectura: { tipo: "eid", codigo } }
      : null;
  }
  if (texto.startsWith(PREFIJO_ERROR)) {
    return { tipo: "error", motivo: texto.slice(PREFIJO_ERROR.length).trim() };
  }
  return null;
}

/** Arma líneas completas con lo que llega del puerto, que puede venir cortado
 * en cualquier lugar (una línea en dos pedazos, dos líneas en uno). */
export class SeparadorLineas {
  private pendiente = "";

  agregar(texto: string): string[] {
    const partes = (this.pendiente + texto).split(/\r?\n/);
    this.pendiente = partes.pop() ?? "";
    return partes;
  }
}

const MENSAJES_ERROR: Record<string, string> = {
  SIN_DATOS:
    "El tag no tiene una caravana grabada. Grabala con el sketch grabador.",
  CARACTERES_INVALIDOS:
    "El tag tiene caracteres que no son de una caravana. Volvé a grabarlo.",
  LECTURA_FALLIDA: "No se pudo leer el tag. Acercalo de nuevo al lector.",
  SIN_MODULO:
    "El lector no encuentra su módulo RFID. Revisá el cableado y la alimentación.",
};

/** Mensaje para el productor según el motivo que informa el lector. */
export function mensajeErrorLector(motivo: string): string {
  return MENSAJES_ERROR[motivo] ?? "El lector no pudo leer la caravana.";
}
