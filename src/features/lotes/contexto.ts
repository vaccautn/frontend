import { useOutletContext } from "react-router-dom";
import type { DashboardAnimalesData } from "@/features/animales/types";
import type { LotePotreroFeature, LotePotreroPropiedades, Movimiento } from "@/features/mapa/types";
import type { LoteOption } from "./types";

/** Lo que el shell del detalle de un potrero (datos del lote, recomendaciones
 * y animales, compartidos entre las tabs Información y Animales) les pasa a
 * sus hijos. */
export type PotreroDetalleContexto = {
  loteId: number;
  lote: LotePotreroPropiedades;
  /** Todos los lotes del campo (no solo este): hace falta de fondo al
   * redibujar la forma del potrero, para ver los potreros vecinos. */
  features: LotePotreroFeature[];
  refetchLotes: () => void;
  movimientos: Movimiento[];
  cargandoRecomendaciones: boolean;
  refetchRecomendaciones: () => void;
  lotesOptions: LoteOption[];
  loadingLotes: boolean;
  dashboard: DashboardAnimalesData | null;
  loadingDashboard: boolean;
};

export const usePotreroDetalleContexto = () => useOutletContext<PotreroDetalleContexto>();
