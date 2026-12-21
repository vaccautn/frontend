import type { EstadoLote } from "../types";

// Reutiliza el mismo semáforo (rojo/amarillo/verde) que el estado de carga
// del lote (ver estadoLoteColor.ts) para que "calidad de pastura" use los
// mismos colores en toda la pantalla. Umbrales de NDVI confirmados por el
// usuario (dueño del criterio agronómico).
const LABEL_POR_CALIDAD: Record<EstadoLote, string> = {
  ROJO: "Mala",
  AMARILLO: "Regular",
  VERDE: "Buena",
  SIN_DATOS: "Sin datos",
};

export function calidadPasturaPorNdvi(ndviPromedio: number | null): EstadoLote {
  if (ndviPromedio === null) return "SIN_DATOS";
  if (ndviPromedio < 0.3) return "ROJO";
  if (ndviPromedio <= 0.6) return "AMARILLO";
  return "VERDE";
}

export function labelCalidadPastura(calidad: EstadoLote): string {
  return LABEL_POR_CALIDAD[calidad];
}
