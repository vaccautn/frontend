import { useOutletContext } from "react-router-dom";
import type { LotePotreroFeature, Movimiento } from "@/features/mapa/types";
import type { LoteOption } from "@/features/lotes/types";

/** Lo que el shell de Rodeo (mapa de lotes y recomendaciones de movimiento,
 * compartidos entre las dos pestañas) les pasa a Animales y Mapa. */
export type RodeoContexto = {
  features: LotePotreroFeature[];
  refetchLotes: () => void;
  movimientos: Movimiento[];
  cargandoRecomendaciones: boolean;
  refetchRecomendaciones: () => void;
  /** Lista simple de lotes (id/nombre) para selects y filtros; el modal para
   * crearlos vive en RodeoPage, así "Crear potrero" puede estar en su header. */
  lotesOptions: LoteOption[];
  loadingLotes: boolean;
};

export const useRodeo = () => useOutletContext<RodeoContexto>();
