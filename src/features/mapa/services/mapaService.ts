import { deleteRequest, getJson, postJson, putJson } from "@/services/httpClient";
import { getAccessToken } from "@/features/auth";
import type {
  AnimalLoteDetalle,
  GuardarGeometriaPayload,
  LotePotreroFeature,
  LotesPotreroFeatureCollection,
  Movimiento,
  MovimientoLote,
  NdviActualizarPayload,
  NdviLectura,
} from "../types";

// FastAPI/Pydantic serializa los campos Decimal (superficie_ha, carga_animales_ha) como
// strings en el JSON para no perder precisión — nunca llegan como number, aunque el resto
// de la app los use como tales. Se normalizan acá, en el límite con el backend, para que
// el resto del frontend pueda confiar en el tipo real.
function numeroONull(valor: unknown): number | null {
  if (valor === null || valor === undefined) return null;
  const numero = Number(valor);
  return Number.isNaN(numero) ? null : numero;
}

function normalizarFeature(feature: LotePotreroFeature): LotePotreroFeature {
  return {
    ...feature,
    properties: {
      ...feature.properties,
      cultivo: feature.properties.cultivo
        ? { ...feature.properties.cultivo, hectareas: numeroONull(feature.properties.cultivo.hectareas) }
        : null,
      superficie_ha: numeroONull(feature.properties.superficie_ha),
      carga_animales_ha: numeroONull(feature.properties.carga_animales_ha),
      edad_promedio_meses: numeroONull(feature.properties.edad_promedio_meses),
    },
  };
}

export async function getMapaLotes(): Promise<LotesPotreroFeatureCollection> {
  const token = getAccessToken();
  const data = await getJson<LotesPotreroFeatureCollection>("/lotes/mapa", token);
  return { ...data, features: data.features.map(normalizarFeature) };
}

export function getRecomendaciones(): Promise<Movimiento[]> {
  const token = getAccessToken();
  return getJson<Movimiento[]>("/lotes/mapa/recomendaciones", token);
}

export function getMovimientosLote(
  loteId: number,
  pagina: number,
  tamano: number,
  tipo: MovimientoLote["tipo"] | null,
): Promise<{ items: MovimientoLote[]; total: number }> {
  const query = new URLSearchParams({
    limit: String(tamano),
    offset: String(pagina * tamano),
    ...(tipo ? { tipo } : {}),
  });
  return getJson(`/lotes/${loteId}/movimientos?${query}`, getAccessToken());
}

export function guardarGeometriaLote(
  loteId: number,
  payload: GuardarGeometriaPayload,
): Promise<void> {
  const token = getAccessToken();
  return putJson<void, GuardarGeometriaPayload>(`/lotes/${loteId}/geometria`, payload, token);
}

export function eliminarGeometriaLote(loteId: number): Promise<void> {
  const token = getAccessToken();
  return deleteRequest(`/lotes/${loteId}/geometria`, token);
}

export function getAnimalesLote(loteId: number): Promise<AnimalLoteDetalle[]> {
  const token = getAccessToken();
  return getJson<AnimalLoteDetalle[]>(`/lotes/${loteId}/animales`, token);
}

// El backend devuelve una lista ordenada de más nuevo a más viejo. Se acepta
// también un objeto único por si el contrato cambia, para no romper el panel.
export async function getNdviHistorial(
  loteId: number,
  limit = 1,
): Promise<NdviLectura[]> {
  const token = getAccessToken();
  const data = await getJson<NdviLectura[] | NdviLectura | null>(
    `/lotes/${loteId}/ndvi/historial?limit=${limit}`,
    token,
  );
  if (Array.isArray(data)) return data;
  return data ? [data] : [];
}

export function actualizarNdvi(
  loteId: number,
  payload: NdviActualizarPayload = {},
): Promise<NdviLectura> {
  const token = getAccessToken();
  return postJson<NdviLectura, NdviActualizarPayload>(
    `/lotes/${loteId}/ndvi/actualizar`,
    payload,
    token,
  );
}
