import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "react-toastify";

import { normalizeBackendDetail } from "@/features/auth";
import { ApiError } from "@/services/httpClient";

import { actualizarNdvi, getNdviHistorial } from "../services/mapaService";
import type { NdviLectura } from "../types";

export type UseNdviLoteResult = {
  lectura: NdviLectura | null;
  loading: boolean;
  error: string;
  actualizando: boolean;
  actualizar: () => Promise<void>;
};

/**
 * Última lectura NDVI de un lote + acción para consultar Copernicus.
 *
 * El GET de historial se pide con `limit=1` porque el panel solo muestra la
 * última lectura. La actualización es manual: el POST puede tardar decenas de
 * segundos y fallar por falta de imágenes sin nubes o credenciales.
 */
export function useNdviLote(loteId: number | null): UseNdviLoteResult {
  const [lectura, setLectura] = useState<NdviLectura | null>(null);
  const [loading, setLoading] = useState(loteId !== null);
  const [error, setError] = useState("");
  const [actualizando, setActualizando] = useState(false);

  const loteIdRef = useRef(loteId);
  const solicitudRef = useRef(0);

  // Reset sincrónico al cambiar de lote: evita mostrar el NDVI del lote anterior
  // mientras se carga el nuevo.
  const [scope, setScope] = useState(loteId);
  if (scope !== loteId) {
    setScope(loteId);
    setLectura(null);
    setLoading(loteId !== null);
    setError("");
    setActualizando(false);
  }

  useEffect(() => {
    loteIdRef.current = loteId;
    // Invalida cualquier actualización en vuelo del lote anterior.
    solicitudRef.current += 1;
  }, [loteId]);

  useEffect(() => {
    if (loteId === null) return;

    // `loading`/`error` se reinician en el bloque de cambio de `scope` de
    // arriba; este efecto solo resuelve la carga asíncrona.
    let cancelado = false;

    getNdviHistorial(loteId, 1)
      .then((lecturas) => {
        if (!cancelado) setLectura(lecturas[0] ?? null);
      })
      .catch(() => {
        if (!cancelado) {
          setLectura(null);
          setError("No se pudo cargar el NDVI del lote.");
        }
      })
      .finally(() => {
        if (!cancelado) setLoading(false);
      });

    return () => {
      cancelado = true;
    };
  }, [loteId]);

  const actualizar = useCallback(async () => {
    if (loteId === null) return;

    const id = loteId;
    const solicitud = ++solicitudRef.current;
    setActualizando(true);

    try {
      const nueva = await actualizarNdvi(id);
      if (solicitudRef.current !== solicitud || loteIdRef.current !== id) return;
      setLectura(nueva);
      setError("");
      toast.success("NDVI actualizado.");
    } catch (err) {
      if (solicitudRef.current !== solicitud || loteIdRef.current !== id) return;
      toast.error(
        err instanceof ApiError
          ? normalizeBackendDetail(err.detail)
          : "No se pudo actualizar el NDVI.",
      );
    } finally {
      if (solicitudRef.current === solicitud && loteIdRef.current === id) {
        setActualizando(false);
      }
    }
  }, [loteId]);

  return { lectura, loading, error, actualizando, actualizar };
}
