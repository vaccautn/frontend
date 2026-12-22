import { useEffect, useState } from "react";
import { getCicloActual } from "../cicloService";
import type { CicloDetalle } from "../types";

/** Ciclo reproductivo actual (el que incluye hoy), para las tarjetas de
 * Inicio — mismo dato que trae la página completa de Ciclo. */
export function useCicloActual() {
  const [detalle, setDetalle] = useState<CicloDetalle | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    let activo = true;
    getCicloActual()
      .then((data) => {
        if (activo) setDetalle(data);
      })
      .catch(() => {
        if (activo) setError(true);
      })
      .finally(() => {
        if (activo) setLoading(false);
      });
    return () => {
      activo = false;
    };
  }, []);

  return { detalle, loading, error };
}
