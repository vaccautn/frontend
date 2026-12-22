import { getJson, patchJson, putJson } from "@/services/httpClient";
import { getAccessToken } from "@/features/auth";
import type { CultivoLoteDetalle } from "@/features/mapa/types";

// Mismo motivo que superficie_ha/carga_animales_ha en mapaService: Decimal
// llega como string desde FastAPI.
function numeroONull(valor: unknown): number | null {
  if (valor === null || valor === undefined) return null;
  const numero = Number(valor);
  return Number.isNaN(numero) ? null : numero;
}

function normalizar(fila: CultivoLoteDetalle): CultivoLoteDetalle {
  return { ...fila, hectareas: numeroONull(fila.hectareas) };
}

export async function getCultivoDeLote(loteId: number): Promise<CultivoLoteDetalle | null> {
  const token = getAccessToken();
  const data = await getJson<CultivoLoteDetalle | null>(`/lotes/${loteId}/cultivo`, token);
  return data ? normalizar(data) : null;
}

export async function setCultivoDeLote(
  loteId: number,
  tipoCultivo: string | null,
): Promise<CultivoLoteDetalle | null> {
  const token = getAccessToken();
  const data = await putJson<CultivoLoteDetalle | null, { tipo_cultivo: string | null }>(
    `/lotes/${loteId}/cultivo`,
    { tipo_cultivo: tipoCultivo },
    token,
  );
  return data ? normalizar(data) : null;
}

export type CultivoLoteUpdatePayload = {
  tipo_cultivo?: string;
  hectareas?: number | null;
  fecha_siembra?: string | null;
  fecha_fin?: string | null;
};

export async function updateCultivoLote(
  loteId: number,
  payload: CultivoLoteUpdatePayload,
): Promise<CultivoLoteDetalle> {
  const token = getAccessToken();
  const data = await patchJson<CultivoLoteDetalle, CultivoLoteUpdatePayload>(
    `/lotes/${loteId}/cultivo`,
    payload,
    token,
  );
  return normalizar(data);
}

export function getColoresCultivo(): Promise<Record<string, string>> {
  const token = getAccessToken();
  return getJson<{ colores: Record<string, string> }>("/cultivos/colores", token).then(
    (data) => data.colores,
  );
}

export function setColoresCultivo(colores: Record<string, string>): Promise<Record<string, string>> {
  const token = getAccessToken();
  return putJson<{ colores: Record<string, string> }, { colores: Record<string, string> }>(
    "/cultivos/colores",
    { colores },
    token,
  ).then((data) => data.colores);
}
