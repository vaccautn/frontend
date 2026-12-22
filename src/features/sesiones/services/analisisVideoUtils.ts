export const LIMITE_VIDEO_BYTES = 50 * 1024 * 1024;

/** Mp4/mov son lo que acepta "Subir archivo"; webm es lo que suele producir
 * `MediaRecorder` al grabar con la cámara del navegador — ver GrabadorVideoCamara. */
const TIPOS_VIDEO: Record<string, string> = {
  mp4: "video/mp4",
  mov: "video/quicktime",
  webm: "video/webm",
};

const ESTADOS_ACTIVOS = new Set([
  "ENVIANDO",
  "EN_COLA",
  "PROCESANDO",
  "IMPORTANDO",
]);

export function validarArchivoVideo(
  file: Pick<File, "name" | "size" | "type">,
): string | null {
  const extension = file.name.split(".").pop()?.toLowerCase();
  const tipoEsperado = extension ? TIPOS_VIDEO[extension] : undefined;
  if (!tipoEsperado) {
    return "Elegí un archivo de video MP4, MOV o WEBM.";
  }
  if (file.size > LIMITE_VIDEO_BYTES) {
    return "El video supera el límite de 50 MiB.";
  }
  // `MediaRecorder` (GrabadorVideoCamara) deja el mimeType completo en
  // `file.type`, con parámetros de códec (p. ej. "video/webm;codecs=vp9,opus");
  // un archivo elegido a mano nunca los trae. Se compara solo el tipo base.
  const tipoBase = file.type.split(";")[0];
  if (
    tipoBase &&
    tipoBase !== tipoEsperado &&
    tipoBase !== "application/octet-stream"
  ) {
    return "El formato del archivo no coincide con su extensión.";
  }
  return null;
}

export function analisisActivo<T extends { estado: string }>(
  items: T[],
): T | undefined {
  return items.find((item) =>
    ESTADOS_ACTIVOS.has(item.estado) ||
    ("requiere_cancelacion_sesion" in item && item.requiere_cancelacion_sesion === true) ||
    (item.estado === "COMPLETADO" && "discrepancia" in item && item.discrepancia === true) ||
    (item.estado === "ERROR" && "limpieza" in item && item.limpieza === "RETENIDA"),
  );
}

export function seleccionarAnalisisVisible<T extends { estado: string }>(
  items: T[],
): T | undefined {
  return analisisActivo(items) ?? items[0];
}

export function mensajeEstadoAnalisis(item: {
  estado: string;
  limpieza: string;
  error_code?: string | null;
  discrepancia?: boolean | null;
  requiere_cancelacion_sesion?: boolean;
}): string {
  if (item.requiere_cancelacion_sesion) {
    return "El acceso restringido no permite resolver ni descartar este análisis. El propietario de la sesión puede cancelarla con la opción Eliminar sesión: se anulan todas sus evaluaciones y se conserva el historial. Si no es el propietario, solicite su intervención.";
  }
  if (item.estado === "ERROR" && item.limpieza === "RETENIDA" && item.error_code === "reintentos_importacion_agotados") {
    return "Se agotaron los reintentos automáticos. Se conservan los archivos, los resultados guardados y las evaluaciones manuales. Puede reintentar el análisis; para cancelar la sesión, primero use Resolver error.";
  }
  if (item.error_code === "analisis_descartado") {
    return "Análisis descartado. Se conserva el historial y puede cargar otro video si la sesión sigue abierta.";
  }
  if (item.discrepancia) {
    return "Revisión necesaria: no es seguro asignar pasajes por orden cuando las cantidades difieren. Descarte el análisis para cargar otro video o cancele la sesión. Los resultados históricos ya aplicados requieren revisión manual.";
  }
  switch (item.estado) {
    case "ENVIANDO":
      return "Esperando confirmación del envío…";
    case "EN_COLA":
      return "Esperando procesamiento…";
    case "PROCESANDO":
      return "Analizando video…";
    case "IMPORTANDO":
      return item.error_code
        ? "No se pudo guardar un resultado. El análisis sigue en curso."
        : "Guardando resultados…";
    case "COMPLETADO":
      return "Análisis completado. Resultados disponibles en la sesión.";
    case "ERROR":
      return item.error_code === "ia_admision_rechazada" && item.limpieza === "RETENIDA"
        ? "No se pudo iniciar el análisis. Seleccioná el mismo video para reintentar o resolvé el error."
        : item.limpieza === "RETENIDA"
          ? "No se pudo completar el análisis. Podés reintentarlo o resolver el error."
          : "No se pudo completar el análisis.";
    default:
      return "Consultando el estado del análisis…";
  }
}

export function puedeReintentarAnalisis(item: {
  estado: string;
  limpieza: string;
  error_code?: string | null;
  discrepancia?: boolean | null;
  requiere_cancelacion_sesion?: boolean;
}): boolean {
  return (
    item.estado === "ERROR" &&
    item.limpieza === "RETENIDA" &&
    !item.discrepancia &&
    !item.requiere_cancelacion_sesion &&
    item.error_code !== "ia_admision_rechazada"
  );
}

export function puedeResolverAnalisis(item: {
  estado: string;
  limpieza: string;
  acceso_restringido?: boolean;
  discrepancia?: boolean | null;
  requiere_cancelacion_sesion?: boolean;
}): boolean {
  return (
    !item.discrepancia &&
    !item.requiere_cancelacion_sesion &&
    ((item.estado === "ERROR" && item.limpieza === "RETENIDA") ||
      (item.acceso_restringido === true &&
        item.estado === "ENVIANDO" &&
        item.limpieza === "PENDIENTE"))
  );
}

export function puedeDescartarAnalisis(item: {
  estado: string;
  discrepancia?: boolean | null;
  error_code?: string | null;
  acceso_restringido?: boolean;
}): boolean {
  return !item.acceso_restringido && item.discrepancia === true &&
    ["ERROR", "COMPLETADO"].includes(item.estado) && item.error_code !== "analisis_descartado";
}

type PendingVideoUpload = {
  key: string;
  name: string;
  size: number;
  lastModified: number;
  analysisId?: string;
};

function leerMetadataPendiente(
  sesionId: number,
  usuarioId: number,
  storage: Storage,
): PendingVideoUpload | null {
  const stored = storage.getItem(`video-upload:${usuarioId}:${sesionId}`);
  if (!stored) return null;
  try {
    const metadata = JSON.parse(stored) as Partial<PendingVideoUpload>;
    if (
      typeof metadata.key === "string" &&
      typeof metadata.name === "string" &&
      typeof metadata.size === "number" &&
      typeof metadata.lastModified === "number" &&
      (metadata.analysisId === undefined || typeof metadata.analysisId === "string")
    ) {
      return metadata as PendingVideoUpload;
    }
  } catch {
    return null;
  }
  return null;
}

export function obtenerIntentoPendiente(
  sesionId: number,
  usuarioId: number,
  storage: Storage = sessionStorage,
): PendingVideoUpload | null {
  const metadata = leerMetadataPendiente(sesionId, usuarioId, storage);
  return metadata ? { ...metadata } : null;
}

function coincideArchivoPendiente(
  metadata: PendingVideoUpload | null,
  file: Pick<File, "name" | "size" | "lastModified">,
): boolean {
  return Boolean(
    metadata &&
      metadata.name === file.name &&
      metadata.size === file.size &&
      metadata.lastModified === file.lastModified,
  );
}

export function esMismoArchivoReintento(
  sesionId: number,
  usuarioId: number,
  file: Pick<File, "name" | "size" | "lastModified">,
  storage: Storage = sessionStorage,
): boolean {
  return coincideArchivoPendiente(
    leerMetadataPendiente(sesionId, usuarioId, storage),
    file,
  );
}

export function hayClaveReintento(
  sesionId: number,
  usuarioId: number,
  storage: Storage = sessionStorage,
): boolean {
  return storage.getItem(`video-upload:${usuarioId}:${sesionId}`) !== null;
}

export function obtenerClaveReintento(
  sesionId: number,
  usuarioId: number,
  file: Pick<File, "name" | "size" | "lastModified">,
  storage: Storage = sessionStorage,
  crearUuid: () => string = () => crypto.randomUUID(),
): string {
  const key = `video-upload:${usuarioId}:${sesionId}`;
  const stored = storage.getItem(key);
  if (stored) {
    const previous = leerMetadataPendiente(sesionId, usuarioId, storage);
    if (!previous) {
      throw new Error(
        "No se pudo validar la clave de un envío pendiente. Confirmá su descarte antes de iniciar otro.",
      );
    }
    if (coincideArchivoPendiente(previous, file)) {
      return previous.key;
    }
    throw new Error(
      "Hay un envío pendiente asociado a otro archivo. Confirmá su descarte antes de iniciar uno distinto.",
    );
  }

  const idempotencyKey = crearUuid();
  storage.setItem(
    key,
    JSON.stringify({
      key: idempotencyKey,
      name: file.name,
      size: file.size,
      lastModified: file.lastModified,
    }),
  );
  return idempotencyKey;
}

export function confirmarClaveReintentoAceptada(
  sesionId: number,
  usuarioId: number,
  idempotencyKey: string,
  storage: Storage = sessionStorage,
): boolean {
  const metadata = leerMetadataPendiente(sesionId, usuarioId, storage);
  if (!metadata || metadata.key !== idempotencyKey) return false;
  storage.removeItem(`video-upload:${usuarioId}:${sesionId}`);
  return true;
}

export function asociarClaveReintentoAnalisis(
  sesionId: number,
  usuarioId: number,
  idempotencyKey: string,
  analysisId: string,
  storage: Storage = sessionStorage,
): boolean {
  const metadata = leerMetadataPendiente(sesionId, usuarioId, storage);
  if (
    !metadata ||
    metadata.key !== idempotencyKey ||
    (metadata.analysisId !== undefined && metadata.analysisId !== analysisId)
  ) {
    return false;
  }
  storage.setItem(
    `video-upload:${usuarioId}:${sesionId}`,
    JSON.stringify({ ...metadata, analysisId }),
  );
  return true;
}

export function limpiarIntentoResueltoSiCoincide(
  sesionId: number,
  usuarioId: number,
  idempotencyKey: string,
  analysisId: string,
  storage: Storage = sessionStorage,
): boolean {
  const metadata = leerMetadataPendiente(sesionId, usuarioId, storage);
  if (
    !metadata ||
    metadata.key !== idempotencyKey ||
    metadata.analysisId !== analysisId
  ) {
    return false;
  }
  storage.removeItem(`video-upload:${usuarioId}:${sesionId}`);
  return true;
}

export function descartarClaveReintento(
  sesionId: number,
  usuarioId: number,
  storage: Storage = sessionStorage,
): void {
  storage.removeItem(`video-upload:${usuarioId}:${sesionId}`);
}

export function crearCargaVideo(file: File, idempotencyKey: string) {
  const body = new FormData();
  body.append("file", file);
  return { body, headers: { "Idempotency-Key": idempotencyKey } };
}

export function puedeIniciarCarga(params: {
  archivoValido: boolean;
  sesionAbierta: boolean;
  ordenDisponible: boolean;
  entradasCount: number;
  estadoActivo?: string;
  mismoArchivoPendiente: boolean;
  clavePendiente: boolean;
  reintentoMismoArchivoPermitido?: boolean;
  estadoRecuperado: boolean;
  resultadosYaAplicados: boolean;
  enviando: boolean;
}): boolean {
  return Boolean(
    params.archivoValido &&
      params.sesionAbierta &&
      params.ordenDisponible &&
      params.entradasCount > 0 &&
      params.estadoRecuperado &&
      !params.resultadosYaAplicados &&
      (!params.clavePendiente || params.mismoArchivoPendiente) &&
      (!params.estadoActivo ||
        ((params.estadoActivo === "ENVIANDO" || params.reintentoMismoArchivoPermitido) &&
          params.mismoArchivoPendiente)) &&
      !params.enviando,
  );
}

export function hayResultadosVideoAplicados(
  items: Array<{ aplicados_count?: number; resultados_aplicados?: boolean }>,
): boolean {
  return items.some(
    (item) => item.resultados_aplicados === true || (item.aplicados_count ?? 0) > 0,
  );
}

export function iniciarPollingSecuencial<T>(
  cargar: () => Promise<T>,
  alRecibir: (value: T) => void | Promise<void>,
  alFallar: (error: unknown) => void,
  intervaloMs: number,
  programar: (callback: () => void, delay: number) => ReturnType<typeof setTimeout> = setTimeout,
  cancelar: (timer: ReturnType<typeof setTimeout>) => void = clearTimeout,
): () => void {
  let cancelado = false;
  let temporizador: ReturnType<typeof setTimeout> | undefined;

  const consultar = async () => {
    try {
      const value = await cargar();
      if (!cancelado) await alRecibir(value);
    } catch (error) {
      if (!cancelado) alFallar(error);
    }
    if (!cancelado) {
      temporizador = programar(() => void consultar(), intervaloMs);
    }
  };

  void consultar();
  return () => {
    cancelado = true;
    if (temporizador !== undefined) cancelar(temporizador);
  };
}
