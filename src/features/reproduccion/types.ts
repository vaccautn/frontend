import type { TipoPrenez } from "@/features/servicios/types";

export type ResultadoParto = "VIVO" | "MUERTO" | "ABORTO";
export type EstadoReproductivo = "EN_SERVICIO" | "SIN_DIAGNOSTICO" | "PRENADA" | "VACIA" | "PARIDA";
export type EstadoCria = "CON_CRIA" | "SECA";

/** Estado de una hembra según un resultado de servicio (ver
 * app.services.reproduccion.estado_reproductivo). */
export type Reproductivo = {
  resultado_id: number;
  servicio_id: number;
  ciclo_id: number | null;
  estado: EstadoReproductivo;
  tipo_prenez: TipoPrenez | null;
  fecha_diagnostico: string | null;
  edad_gestacional_dias: number | null;
  fpp_desde: string | null;
  fpp_hasta: string | null;
  vencida: boolean;
  fecha_parto: string | null;
  resultado_parto: ResultadoParto | null;
  perdida: "MUERTO" | "ABORTO" | null;
  sexo_cria: "MACHO" | "HEMBRA" | null;
  cria_id: number | null;
};

export type EstadoHembra = {
  reproductivo: Reproductivo | null;
  cria: EstadoCria | null;
};

export type PartoRegistrado = Reproductivo & {
  animal_id: number;
  caravana: string | null;
  cria: EstadoCria | null;
};

export type PartoDatos = {
  fecha: string;
  resultado: ResultadoParto;
  sexo_cria?: "MACHO" | "HEMBRA" | null;
};

export type GrupoParicion = "POR_PARIR" | "VENCIDA" | "PARIDA" | "PERDIDA";

export type VacaParicion = Reproductivo & {
  animal_id: number;
  caravana: string | null;
  grupo: GrupoParicion;
};

export type Paricion = {
  desde: string;
  hasta: string;
  inicio_servicio: string;
  ciclo_servicio: { id: number; anio: number } | null;
  indicadores: {
    vacas_en_servicio: number;
    prenadas: number;
    paridas: number;
    perdidas: number;
    por_parir: number;
    vencidas: number;
    porcentaje_paricion: number | null;
    porcentaje_perdida: number | null;
    por_semana: { semana: string; partos: number }[];
    dias_posparto: { vacas: number; promedio: number | null; minimo: number | null; maximo: number | null };
  };
  vacas: VacaParicion[];
};
