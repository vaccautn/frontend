import type {
  EstadoResultadoCargable,
  EstadoResultadoServicio,
  TipoPrenez,
} from "@/features/servicios/types";

import type { ResultadoServicioRead } from "@/features/servicios/types";

export type Diagnostico = {
  estado: EstadoResultadoCargable;
  tipo: TipoPrenez | "";
  /** Días de preñez (opcional), como texto del input. */
  dias: string;
};

type ConParto = Pick<ResultadoServicioRead, "estado" | "resultado_parto">;

/** Preñada por diagnóstico o porque parió (aunque no haya habido tacto). */
export const esPrenada = (r: ConParto) => r.estado === "PRENADA" || r.estado === "PARIDA" || !!r.resultado_parto;

export const esVacia = (r: ConParto) => (r.estado === "VACIA" || r.estado === "ABORTO") && !r.resultado_parto;

export function esCargable(
  estado: EstadoResultadoServicio,
): estado is EstadoResultadoCargable {
  return estado === "PENDIENTE" || estado === "PRENADA" || estado === "VACIA";
}

export const faltaTipo = (diagnostico: Diagnostico | undefined) =>
  diagnostico?.estado === "PRENADA" && !diagnostico.tipo;
