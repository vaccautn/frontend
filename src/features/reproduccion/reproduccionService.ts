import { getAccessToken } from "@/features/auth";
import { deleteRequest, getJson, postJson, putJson } from "@/services/httpClient";
import type { EstadoHembra, Paricion, PartoDatos, PartoRegistrado } from "./types";

export function getEstadoHembra(animalId: number): Promise<EstadoHembra> {
  return getJson<EstadoHembra>(`/animales/${animalId}/estado-reproductivo`, getAccessToken());
}

export function getParicion(cicloId: number): Promise<Paricion> {
  return getJson<Paricion>(`/ciclos/${cicloId}/paricion`, getAccessToken());
}

/** Carga rápida: la madre por caravana. El backend elige el servicio que originó el parto. */
export function registrarParto(datos: PartoDatos & { caravana: string }): Promise<PartoRegistrado> {
  return postJson<PartoRegistrado, typeof datos>("/partos", datos, getAccessToken());
}

export function corregirParto(resultadoId: number, datos: PartoDatos): Promise<PartoRegistrado> {
  return putJson<PartoRegistrado, PartoDatos>(`/resultados-servicio/${resultadoId}/parto`, datos, getAccessToken());
}

export function borrarParto(resultadoId: number): Promise<void> {
  return deleteRequest(`/resultados-servicio/${resultadoId}/parto`, getAccessToken());
}
