import { getAccessToken } from "@/features/auth";
import {
  postJson,
  getJson,
  patchJson,
  putJson,
  postFormData,
  deleteRequest,
} from "@/services/httpClient";
import type {
  Animal,
  AnimalListParams,
  AnimalLoteGroup,
  DashboardAnimalesData,
  DashboardAnimalData,
  EvaluacionCC,
  EvidenciaImagenRead,
  RegisterAnimalPayload,
  RegisterEvaluacionCCPayload,
  UpdateAnimalPayload,
  UpdateEvaluacionCCPayload,
  UpdateEvaluacionCCSesionPayload,
  RegistrarEvaluacionCCParams,
  RegistrarEvaluacionCCResult,
  EntradasSesionRead,
  RegistrarEntradaSesionPayload,
} from "@/features/animales/types";
import { getSesionActiva } from "@/features/sesiones/services/sesionesService";
import { getImagenUploadErrorMessage } from "@/features/animales/utils/imagenUploadErrors";
import { localNaiveNow } from "@/utils/localDateTime";

export function registerAnimal(
  payload: RegisterAnimalPayload,
): Promise<Animal> {
  const token = getAccessToken();
  return postJson<Animal, RegisterAnimalPayload>(
    "/animales/registrar-animal",
    payload,
    token,
  );
}

export function getAnimales(params: AnimalListParams = {}): Promise<Animal[]> {
  const token = getAccessToken();
  const searchParams = buildAnimalSearchParams(params);

  const queryString = searchParams.toString();
  const path = queryString ? `/animales/?${queryString}` : "/animales/";
  return getJson<Animal[]>(path, token);
}

export function getAnimalesAgrupadosPorLote(
  params: AnimalListParams = {},
): Promise<AnimalLoteGroup[]> {
  const token = getAccessToken();
  const searchParams = buildAnimalSearchParams(params);

  const queryString = searchParams.toString();
  const path = queryString
    ? `/animales/agrupados-por-lote?${queryString}`
    : "/animales/agrupados-por-lote";
  return getJson<AnimalLoteGroup[]>(path, token);
}

function buildAnimalSearchParams(params: AnimalListParams): URLSearchParams {
  const searchParams = new URLSearchParams();

  if (params.estado) {
    searchParams.set("estado", params.estado);
  }
  if (params.sexo) {
    searchParams.set("sexo", params.sexo);
  }
  if (params.raza) {
    searchParams.set("raza", params.raza);
  }
  if (params.caravana) {
    searchParams.set("caravana", params.caravana);
  }
  if (params.lote_id !== undefined) {
    searchParams.set("lote_id", params.lote_id.toString());
  }
  if (params.alta_desde) {
    searchParams.set("alta_desde", params.alta_desde);
  }
  if (params.alta_hasta) {
    searchParams.set("alta_hasta", params.alta_hasta);
  }

  return searchParams;
}

export function getAnimal(id: number): Promise<Animal> {
  const token = getAccessToken();
  return getJson<Animal>(`/animales/${id}`, token);
}

/** Busca un animal del campo actual por su caravana visual o su EID, exactos.
 * El backend responde 404 si no existe y 422 si no tiene formato de caravana. */
export function getAnimalPorIdentificacion(codigo: string): Promise<Animal> {
  const token = getAccessToken();
  return getJson<Animal>(
    `/animales/identificacion/${encodeURIComponent(codigo)}`,
    token,
  );
}

type EvaluacionesFiltros = {
  animalId?: number;
  sesionId?: number;
};

export function getEvaluacionCc(id: number): Promise<EvaluacionCC> {
  const token = getAccessToken();
  return getJson<EvaluacionCC>(`/evaluaciones-cc/${id}`, token);
}

export function getEvaluacionesCc(
  filtros: EvaluacionesFiltros,
): Promise<EvaluacionCC[]> {
  const token = getAccessToken();
  const searchParams = new URLSearchParams();
  if (filtros.animalId !== undefined) {
    searchParams.set("animal_id", filtros.animalId.toString());
  }
  if (filtros.sesionId !== undefined) {
    searchParams.set("sesion_id", filtros.sesionId.toString());
  }

  return getJson<EvaluacionCC[]>(
    `/evaluaciones-cc/?${searchParams.toString()}`,
    token,
  );
}

export function getEntradasSesion(
  sesionId: number,
): Promise<EntradasSesionRead> {
  const token = getAccessToken();
  return getJson<EntradasSesionRead>(
    `/sesiones-captura/${sesionId}/entradas`,
    token,
  );
}

export function registrarEntradaSesion(
  sesionId: number,
  payload: RegistrarEntradaSesionPayload,
): Promise<EvaluacionCC> {
  const token = getAccessToken();
  return postJson<EvaluacionCC, RegistrarEntradaSesionPayload>(
    `/sesiones-captura/${sesionId}/entradas`,
    payload,
    token,
  );
}

export function updateAnimal(
  id: number,
  payload: UpdateAnimalPayload,
): Promise<Animal> {
  const token = getAccessToken();
  return patchJson<Animal, UpdateAnimalPayload>(
    `/animales/${id}`,
    payload,
    token,
  );
}

export function registerEvaluacionCc(
  payload: RegisterEvaluacionCCPayload,
): Promise<EvaluacionCC> {
  const token = getAccessToken();

  return postJson<EvaluacionCC, RegisterEvaluacionCCPayload>(
    "/evaluaciones-cc/",
    payload,
    token,
  );
}

export function updateEvaluacionCc(
  id: number,
  payload: UpdateEvaluacionCCPayload,
): Promise<EvaluacionCC> {
  const token = getAccessToken();

  return putJson<EvaluacionCC, UpdateEvaluacionCCPayload>(
    `/evaluaciones-cc/${id}`,
    payload,
    token,
  );
}

export function updateEvaluacionCcEnSesion(
  evaluacionId: number,
  sesionId: number,
  payload: UpdateEvaluacionCCSesionPayload,
): Promise<EvaluacionCC> {
  const token = getAccessToken();
  const query = new URLSearchParams({ sesion_id: sesionId.toString() });

  return putJson<EvaluacionCC, UpdateEvaluacionCCSesionPayload>(
    `/evaluaciones-cc/${evaluacionId}?${query.toString()}`,
    payload,
    token,
  );
}

export function anularEvaluacionCcEnSesion(
  evaluacionId: number,
  sesionId: number,
): Promise<void> {
  const token = getAccessToken();
  const query = new URLSearchParams({ sesion_id: sesionId.toString() });

  return deleteRequest(
    `/evaluaciones-cc/${evaluacionId}?${query.toString()}`,
    token,
  );
}

export function subirImagenesEvaluacion(
  evaluacionId: number,
  files: File[],
): Promise<EvidenciaImagenRead[]> {
  if (files.length === 0) return Promise.resolve([]);

  const token = getAccessToken();
  const formData = new FormData();
  files.forEach((file) => formData.append("imagenes", file));

  return postFormData<EvidenciaImagenRead[]>(
    `/evaluaciones-cc/${evaluacionId}/imagenes`,
    formData,
    token,
  );
}

export function getImagenesEvaluacion(
  evaluacionId: number,
): Promise<EvidenciaImagenRead[]> {
  const token = getAccessToken();
  return getJson<EvidenciaImagenRead[]>(
    `/evaluaciones-cc/${evaluacionId}/imagenes`,
    token,
  );
}

export function eliminarImagenEvaluacion(evidenciaId: number): Promise<void> {
  const token = getAccessToken();
  return deleteRequest(`/evidencias-visuales/${evidenciaId}`, token);
}

export function getAnimalesDashboard(
  loteId?: number | null,
): Promise<DashboardAnimalesData> {
  const token = getAccessToken();
  const path =
    loteId != null
      ? `/animales/dashboard?lote_id=${loteId}`
      : "/animales/dashboard";
  return getJson<DashboardAnimalesData>(path, token).then((data) => ({
    ...data,
    alertas: data.alertas_manejo ?? data.alertas,
  }));
}

export function getAnimalDashboard(
  animalId: number,
): Promise<DashboardAnimalData> {
  const token = getAccessToken();
  return getJson<DashboardAnimalData>(`/animales/${animalId}/dashboard`, token);
}

export async function registrarEvaluacionCCCompleta(
  params: RegistrarEvaluacionCCParams,
): Promise<RegistrarEvaluacionCCResult> {
  const fecha = params.fecha ?? localNaiveNow();
  const sesionIdFinal = params.sesionId ?? (await getSesionActiva(fecha)).id;

  const evaluacion = await registrarEntradaSesion(sesionIdFinal, {
    animal_id: params.animalId,
    valor_cc: params.valorCc,
    observaciones: params.observaciones,
    fecha,
  });

  let evaluacionFinal = evaluacion;
  let imagenesError: string | undefined;
  if (params.files && params.files.length > 0) {
    try {
      await subirImagenesEvaluacion(evaluacion.id, params.files);
    } catch (error) {
      imagenesError = getImagenUploadErrorMessage(error, params.files.length);
    }

    // Si la imagen produjo una CC, el backend solo la incorpora cuando la
    // evaluación todavía no tiene una calificación manual.
    try {
      evaluacionFinal = await getEvaluacionCc(evaluacion.id);
    } catch {
      // Sin conectividad para refrescar: se mantiene el valor con el que se
      // creó la evaluación; el usuario lo verá actualizado la próxima vez
      // que se recargue la lista.
    }
  }

  return { evaluacion: evaluacionFinal, imagenesError };
}

export type PaginaAnimales = {
  items: Animal[];
  total: number;
  has_more: boolean;
  cc: Record<
    string,
    {
      valor_cc: number | null;
      fecha_cc: string | null;
      escala_min: number;
      escala_max: number;
    }
  >;
};
export function getAnimalesPagina(
  params: AnimalListParams,
  pagina: number,
  categoriaLote?: string | null,
  limite = 50,
): Promise<PaginaAnimales> {
  const query = buildAnimalSearchParams(params);
  query.set("limit", String(limite));
  query.set("offset", String(pagina * limite));
  if (categoriaLote) query.set("categoria_lote", categoriaLote);
  return getJson<PaginaAnimales>(`/animales/pagina?${query}`, getAccessToken());
}

export function getEvaluacionesPagina(
  animalId: number,
  pagina: number,
  desde = "",
  hasta = "",
  cc = "",
): Promise<{ items: EvaluacionCC[]; total: number }> {
  const query = new URLSearchParams({
    animal_id: String(animalId),
    paginar: "true",
    limit: "50",
    offset: String(pagina * 50),
  });
  if (desde) query.set("fecha_desde", desde);
  if (hasta) query.set("fecha_hasta", hasta);
  if (cc) {
    query.set("valor_cc_min", cc);
    query.set("valor_cc_max", cc);
  }
  return getJson(`/evaluaciones-cc/?${query}`, getAccessToken());
}

export function getUltimaEvaluacionConfirmada(
  animalId: number,
): Promise<{ items: EvaluacionCC[] }> {
  return getJson(
    `/evaluaciones-cc/?animal_id=${animalId}&estado=CONFIRMADA&paginar=true&limit=1`,
    getAccessToken(),
  );
}
