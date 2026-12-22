import type { MomentoSesion } from "@/features/ciclo/types";
import type { HistogramaBin, AlertaAnimal } from "@/features/animales/types";

export type EstadoSesion = "ABIERTA" | "CERRADA" | "CANCELADA";

export type SesionCapturaRead = {
  id: number;
  usuario_id: number;
  fecha_inicio: string;
  fecha_fin: string | null;
  estado: EstadoSesion;
  observaciones: string;
  /** Pre-parto, pre-servicio u otro: decide qué recomendaciones se generan. */
  momento?: MomentoSesion | null;
  creado_en: string;
  actualizado_en: string;
};

export type SesionCapturaConResumen = SesionCapturaRead & {
  evaluaciones_count: number;
  valor_cc_moda: number | null;
  valor_cc_min: number | null;
  valor_cc_max: number | null;
  distribucion: Record<string, number>;
};

export interface SesionListParams {
  estado?: EstadoSesion;
  fecha_inicio_desde?: string;
  fecha_inicio_hasta?: string;
  limit?: number;
  offset?: number;
}

export interface PaginatedSesionesResumenResponse {
  items: SesionCapturaConResumen[];
  has_more: boolean;
  next_offset: number | null;
}

export interface SesionCapturaCreatePayload {
  fecha_inicio?: string;
  momento?: MomentoSesion;
}

export interface SesionCapturaUpdatePayload {
  fecha_inicio?: string;
  fecha_fin?: string | null;
  estado?: EstadoSesion;
  observaciones?: string;
  momento?: MomentoSesion;
}

// ── Dashboard de sesión ───────────────────────────────────────────────────────

export type DashboardSesionData = {
  sesion_id: number;
  animales_evaluados: number;
  total_animales: number; // herd total (denominator for %)
  promedio: number | null;
  histograma: HistogramaBin[]; // always 5 bins, CC 1–5
  alertas: AlertaAnimal[]; // animals in THIS session with CC = 1 or 5
};
