import { useOutletContext } from "react-router-dom";
import type { LotePotreroFeature, Movimiento } from "@/features/mapa/types";

/** Lo que el shell de Rodeo (mapa de lotes y recomendaciones de movimiento,
 * compartidos entre las dos pestañas) les pasa a Animales y Mapa. */
export type RodeoContexto = {
  features: LotePotreroFeature[];
  refetchLotes: () => void;
  movimientos: Movimiento[];
  cargandoRecomendaciones: boolean;
  refetchRecomendaciones: () => void;
};

export const useRodeo = () => useOutletContext<RodeoContexto>();
