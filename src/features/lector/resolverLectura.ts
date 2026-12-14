import { getAnimalPorIdentificacion } from "@/features/animales/services/animalesService";
import type { Animal } from "@/features/animales/types";
import { ApiError } from "@/services/httpClient";
import type { Lectura } from "./protocolo";

export type Resolucion =
  | { tipo: "animal"; animal: Animal }
  | { tipo: "nuevo" }
  | { tipo: "invalida"; mensaje: string };

/**
 * Qué es lo que se leyó: un animal del rodeo (en cualquier estado), uno que
 * todavía no está cargado, o algo que no es una caravana. Es el único lugar que
 * consulta al backend por una lectura: para trabajar sin conexión, alcanza con
 * resolver acá contra una copia local del rodeo.
 */
export async function resolverLectura(lectura: Lectura): Promise<Resolucion> {
  try {
    return {
      tipo: "animal",
      animal: await getAnimalPorIdentificacion(lectura.codigo),
    };
  } catch (error) {
    if (error instanceof ApiError && error.status === 404)
      return { tipo: "nuevo" };
    if (error instanceof ApiError && error.status === 422) {
      return { tipo: "invalida", mensaje: error.detail };
    }
    throw error;
  }
}
