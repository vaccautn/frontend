import { getAccessToken } from "@/features/auth";
import { getJson, patchJson } from "@/services/httpClient";
import type {
  AvisoServicio,
  CicloAnimal,
  CicloDetalle,
  CicloListado,
  Configuracion,
  ConfiguracionUpdate,
} from "./types";

export function getCicloActual(): Promise<CicloDetalle> {
  return getJson<CicloDetalle>("/ciclos/actual", getAccessToken());
}

export function getCiclo(id: number): Promise<CicloDetalle> {
  return getJson<CicloDetalle>(`/ciclos/${id}`, getAccessToken());
}

export function getCiclos(): Promise<CicloListado[]> {
  return getJson<CicloListado[]>("/ciclos", getAccessToken());
}

export function getAvisoServicio(): Promise<AvisoServicio | null> {
  return getJson<AvisoServicio | null>("/ciclos/aviso", getAccessToken());
}

export function getCiclosAnimal(animalId: number): Promise<CicloAnimal[]> {
  return getJson<CicloAnimal[]>(`/ciclos/animal/${animalId}`, getAccessToken());
}

export function getConfiguracion(): Promise<Configuracion> {
  return getJson<Configuracion>("/configuracion", getAccessToken());
}

export function actualizarConfiguracion(
  datos: ConfiguracionUpdate,
): Promise<Configuracion> {
  return patchJson<Configuracion, ConfiguracionUpdate>(
    "/configuracion",
    datos,
    getAccessToken(),
  );
}
