import { useCallback, useEffect, useState } from "react";
import { getColoresCultivo } from "@/features/lotes/services/cultivoLoteService";

/** Colores de cultivo elegidos por el productor (solo los que personalizó —
 * los demás tipos siguen con la paleta fija de cultivoColor.ts). */
export function useColoresCultivo() {
  const [colores, setColores] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);

  const refetch = useCallback(() => {
    setLoading(true);
    return getColoresCultivo()
      .then(setColores)
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    let active = true;
    getColoresCultivo()
      .then((data) => {
        if (active) setColores(data);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  return { colores, loading, refetch };
}
