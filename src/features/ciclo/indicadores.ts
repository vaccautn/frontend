import { useOutletContext } from "react-router-dom";
import { nivelCC, type NivelCC } from "@/features/animales/utils/ccColor";
import { aEscala } from "@/features/configuracion/escalaCC";
import { nombreCiclo, type CicloDetalle } from "./types";

/** Lo que el layout de Ciclo comparte con sus pestañas. */
export type CicloContexto = {
  detalle: CicloDetalle;
  /** Base de las rutas de este ciclo: /ciclo o /ciclo/:id. */
  base: string;
  recargar: () => void;
};

export const useCiclo = () => useOutletContext<CicloContexto>();

/** "2025-26" */
export const anioCorto = (anio: number) => nombreCiclo(anio).replace("Ciclo ", "");

export type Delta = { texto: string; tono: "bien" | "mal" | "igual" };

/** Diferencia contra el ciclo anterior. `masEsMejor` decide el color. */
export function delta(
  diferencia: number,
  unidad: string,
  decimales: number,
  anio: number,
  masEsMejor = true,
): Delta {
  const redondeada = Number(diferencia.toFixed(decimales));
  const signo = redondeada > 0 ? "+" : redondeada < 0 ? "−" : "±";
  return {
    texto: `${signo}${Math.abs(redondeada).toFixed(decimales)}${unidad} vs ${anioCorto(anio)}`,
    tono: redondeada === 0 ? "igual" : redondeada > 0 === masEsMejor ? "bien" : "mal",
  };
}

/** Diferencia de CC promedio en la escala del usuario, o undefined si falta un dato. */
export function deltaCC(actual: number | null, anterior: number | null | undefined, anio?: number) {
  return actual !== null && anterior != null && anio
    ? delta(aEscala(actual) - aEscala(anterior), "", 1, anio)
    : undefined;
}

export const NIVELES: { nivel: NivelCC; label: string; plural: string }[] = [
  { nivel: "critico", label: "Crítica", plural: "críticas" },
  { nivel: "atencion", label: "Atención", plural: "en atención" },
  { nivel: "normal", label: "Normal", plural: "normales" },
];

/** Cantidad de animales por nivel del semáforo, a partir de la cantidad por
 * CC guardada ("1" a "5") y la fecha (el semáforo depende del mes). */
export function porNivel(distribucion: Record<string, number>, fecha: string) {
  const conteo: Record<NivelCC, number> = { critico: 0, atencion: 0, normal: 0 };
  for (const [cc, cantidad] of Object.entries(distribucion)) {
    conteo[nivelCC(Number(cc), fecha)] += cantidad;
  }
  return conteo;
}
