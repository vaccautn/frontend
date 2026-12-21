import { useOutletContext } from "react-router-dom";
import type { LotePotreroFeature, Movimiento } from "./types";

/** Lo que el shell de Mapa (datos de lotes y recomendaciones de movimiento,
 * compartidos entre las sub-tabs Animales y Cultivos) les pasa a sus hijos. */
export type MapaPageContexto = {
  features: LotePotreroFeature[];
  refetchLotes: () => void;
  movimientos: Movimiento[];
  cargandoRecomendaciones: boolean;
  refetchRecomendaciones: () => void;
};

export const useMapaPageContexto = () => useOutletContext<MapaPageContexto>();
