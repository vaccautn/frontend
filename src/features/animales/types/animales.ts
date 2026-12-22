export type EstadoAnimal =
  | "ACTIVO"
  | "INACTIVO"
  | "VENDIDO"
  | "MUERTO"
  | "DESCARTADO";

export type BajaAnimalMotivo = Extract<
  EstadoAnimal,
  "VENDIDO" | "MUERTO" | "DESCARTADO"
>;

export type SexoAnimal = "MACHO" | "HEMBRA" | "NO_INFORMADO";

export type CategoriaAnimal =
  | "TERNERA"
  | "VAQUILLA"
  | "VACA_SECA"
  | "VACA_LACTANDO"
  | "TERNERO"
  | "NOVILLITO"
  | "NOVILLO"
  | "TORITO"
  | "TORO";

export type EstadoFiltro = Extract<
  EstadoAnimal,
  "ACTIVO" | "VENDIDO" | "MUERTO"
>;

export type OrigenAnimal = "COMPRA" | "SERVICIO";

export type Animal = {
  id: number;
  caravana: string | null;
  /** Identificación electrónica: 15 dígitos. */
  eid: string | null;
  sexo: string;
  categoria: CategoriaAnimal;
  raza: string;
  fecha_nacimiento: string | null;
  estado: EstadoAnimal;
  /** Día en que salió del rodeo (vendido, muerto o refugo). Null si está activo. */
  fecha_baja?: string | null;
  observacion: string;
  lote_id: number | null;
  origen: OrigenAnimal;
  servicio_id: number | null;
  creado_en: string;
  actualizado_en: string;
};

export type AnimalLoteGroup = {
  lote: {
    id: number;
    nombre: string;
    descripcion: string;
    categorias: CategoriaAnimal[];
    usuario_administrador_id: number;
    activo: boolean;
    creado_en: string;
    actualizado_en: string;
  } | null;
  animales: Animal[];
};

/** El sexo no se manda: el backend lo deduce de la categoría. */
export type RegisterAnimalPayload = {
  caravana: string;
  eid?: string | null;
  raza?: string;
  categoria?: string;
  fecha_nacimiento?: string | null;
  lote_id: number | null;
};

export type UpdateAnimalPayload = {
  caravana?: string;
  /** Vacío o null lo borra. */
  eid?: string | null;
  raza?: string;
  categoria?: string;
  fecha_nacimiento?: string | null;
  estado?: EstadoAnimal;
  /** Solo al dar de baja; si no viene, el backend usa hoy. */
  fecha_baja?: string;
  observacion?: string;
  lote_id?: number | null;
};

export type AnimalListParams = {
  /** Fecha de alta: momentos ISO, `alta_desde` incluido y `alta_hasta` excluido. */
  alta_desde?: string;
  alta_hasta?: string;
  estado?: EstadoFiltro;
  sexo?: SexoAnimal;
  raza?: string;
  caravana?: string;
  lote_id?: number;
};

export type EvaluacionCCEstado = "BORRADOR" | "CONFIRMADA" | "ANULADA";

export type EvaluacionCC = {
  id: number;
  sesion_id: number;
  animal_id: number;
  animal_rfid: string | null;
  usuario_id: number;
  fecha: string;
  valor_cc: number | null;
  orden_entrada: number | null;
  escala_min: number;
  escala_max: number;
  observaciones: string;
  estado: EvaluacionCCEstado;
  creado_en: string;
  actualizado_en: string;
};

export type RegisterEvaluacionCCPayload = {
  /** Sin sesión, el backend la suma a la de reevaluaciones del día. */
  sesion_id?: number;
  animal_id: number;
  valor_cc: number;
  escala_min: number;
  escala_max: number;
  observaciones?: string;
  fecha?: string;
};

export type RegistrarEntradaSesionPayload = {
  animal_id: number;
  valor_cc?: number | null;
  observaciones?: string;
  fecha?: string;
};

export type EntradasSesionRead = {
  orden_disponible: boolean;
  items: EvaluacionCC[];
};

export type UpdateEvaluacionCCPayload = {
  animal_id?: number;
  valor_cc?: number;
  escala_min?: number;
  escala_max?: number;
  observaciones?: string;
  estado?: EvaluacionCCEstado;
};

export type UpdateEvaluacionCCSesionPayload = {
  valor_cc?: number;
  observaciones?: string;
};

export type EvidenciaImagenRead = {
  id: number;
  evaluacion_id: number;
  storage_key: string;
  tipo: string;
  origen: string;
  estado: string;
  metadatos_json: Record<string, unknown>;
  url: string;
};

export interface RegistrarEvaluacionCCParams {
  sesionId?: number;
  animalId: number;
  valorCc: number | null;
  escalaMin: number;
  escalaMax: number;
  observaciones: string;
  fecha?: string;
  files?: File[];
}

export interface RegistrarEvaluacionCCResult {
  evaluacion: EvaluacionCC;
  imagenesError?: string;
}

// ── Dashboard de animales (rodeo) ─────────────────────────────────────────────

export type HistogramaBin = {
  valor_cc: number; // always 1 | 2 | 3 | 4 | 5 — all five bins are always present
  cantidad: number;
};

export type EvolucionPunto = {
  periodo: string; // "YYYY-MM" — monthly bucket, chronological ascending
  promedio: number; // average CC of all confirmed evaluations that month
  cantidad_evaluaciones: number;
};

export type AlertaAnimal = {
  animal_id: number;
  caravana: string | null;
  valor_cc: number; // always 1 or 5 (critical extremes)
  fecha: string; // ISO 8601 datetime string
};

export type DashboardAnimalesData = {
  total_animales_activos: number;
  total_animales_evaluados: number; // active animals with ≥1 CONFIRMADA evaluation
  promedio_actual: number | null; // null when no evaluations exist at all
  histograma: HistogramaBin[]; // always length 5 (CC 1–5)
  evolucion: EvolucionPunto[]; // empty array if no history
  alertas_manejo?: AlertaAnimal[];
  alertas: AlertaAnimal[]; // animals whose last confirmed CC = 1 or 5; sorted recent-first
};

// ── Dashboard de animal individual ───────────────────────────────────────────

export type EvaluacionPunto = {
  evaluacion_id: number;
  fecha: string; // ISO 8601 datetime, e.g. "2024-03-15T10:30:00"
  valor_cc: number; // 1 | 2 | 3 | 4 | 5
};

export type DashboardAnimalData = {
  animal_id: number;
  cantidad_evaluaciones: number;
  histograma: HistogramaBin[]; // always 5 bins (CC 1–5), same shape as rodeo dashboard
  evolucion: EvaluacionPunto[]; // one point per evaluation, chronological ascending
  historial_peores: EvaluacionPunto[]; // CC 1 or 5 only, most recent first
};
