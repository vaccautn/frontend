import type { ServicioRead } from "@/features/servicios/types";

export type MomentoSesion = "PRE_PARTO" | "PRE_SERVICIO" | "OTRO";

export const MOMENTO_LABELS: Record<MomentoSesion, string> = {
  PRE_PARTO: "Pre-parto",
  PRE_SERVICIO: "Pre-servicio",
  OTRO: "Otro momento",
};

export type EtapaClave =
  | "CC_PREPARTO"
  | "PARICION"
  | "CC_PRESERVICIO"
  | "SERVICIO"
  | "TACTO";

export type Ciclo = {
  id: number;
  anio: number;
  fecha_inicio: string;
  fecha_cc_preparto: string;
  fecha_paricion: string;
  fecha_fin_paricion: string;
  fecha_cc_preservicio: string;
  fecha_inicio_servicio: string;
  fecha_fin_servicio: string;
  fecha_tacto: string;
};

export type CicloListado = Ciclo & { actual: boolean };

export type Etapa = {
  clave: EtapaClave;
  nombre: string;
  desde: string;
  hasta: string;
};

export type NivelAviso = "TAREA" | "ADVERTENCIA" | "URGENTE";

export type AvisoServicio = {
  ciclo_id: number;
  nivel: NivelAviso;
  /** Días hasta el inicio planificado (negativo si ya pasó). */
  dias: number;
  fecha_inicio_servicio: string;
  fecha_inicio_sugerida: string;
  fecha_fin_sugerida: string;
};

export type SesionCiclo = {
  id: number;
  fecha_inicio: string;
  estado: "ABIERTA" | "CERRADA" | "CANCELADA";
  momento: MomentoSesion | null;
  evaluaciones: number;
  cc_promedio: number | null;
  /** Cantidad por CC guardada ("1" a "5"). */
  distribucion: Record<string, number>;
};

export type ServicioCiclo = {
  servicio: ServicioRead;
  participantes: number;
  prenadas: number;
  vacias: number;
  pendientes: number;
};

export type CCMomento = { promedio: number | null; evaluaciones: number };

export type Prenez = {
  prenadas: number;
  vacias: number;
  pendientes: number;
  porcentaje: number | null;
};

export type Indicadores = {
  cc_preparto: CCMomento;
  cc_preservicio: CCMomento;
  prenez: Prenez;
};

export type CicloDetalle = {
  ciclo: Ciclo;
  /** Hoy según el servidor (zona del productor). */
  hoy: string;
  etapas: Etapa[];
  servicio_definido: boolean;
  aviso: AvisoServicio | null;
  sesiones: SesionCiclo[];
  servicios: ServicioCiclo[];
  vientres_activos: number;
  indicadores: Indicadores;
  anterior: (Indicadores & { id: number; anio: number }) | null;
  siguiente_id: number | null;
};

export type CicloAnimal = {
  ciclo_id: number;
  anio: number;
  cc_preparto: number | null;
  cc_preservicio: number | null;
  resultado: "PENDIENTE" | "PRENADA" | "VACIA" | "ABORTO" | "PARIDA" | null;
  tipo_prenez: "CABEZA" | "CUERPO" | "COLA" | null;
};

export type ConfiguracionCiclo = {
  servicio_inicio_mes: number;
  servicio_inicio_dia: number;
  duracion_servicio_dias: number;
  dias_cc_preservicio: number;
  dias_cc_preparto: number;
  dias_tacto: number;
  ventana_preservicio_dias: number;
  ventana_preparto_dias: number;
};

export type Configuracion = {
  escala_cc: 5 | 9;
  ciclo: ConfiguracionCiclo;
  limites: Record<string, [number, number]>;
};

export type ConfiguracionUpdate = {
  escala_cc?: 5 | 9;
  ciclo?: Partial<ConfiguracionCiclo>;
};

/** "Ciclo 2026-27": el año en que empieza el servicio y el siguiente. */
export function nombreCiclo(anio: number) {
  return `Ciclo ${anio}-${String(anio + 1).slice(2)}`;
}

/** Ruta del alta de servicio con el ciclo y las fechas sugeridas. */
export function rutaDefinirServicio(cicloId: number, inicio: string, fin: string) {
  const query = new URLSearchParams({ ciclo: String(cicloId), inicio, fin });
  return `/servicios/nuevo?${query}`;
}
