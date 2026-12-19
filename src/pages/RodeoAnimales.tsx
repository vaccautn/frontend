import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { usePageState } from "@/hooks/usePageState";
import { useRodeo } from "@/features/rodeo/contexto";
import { RodeoDashboardCompleto } from "@/features/rodeo/components/DashboardCompleto/RodeoDashboardCompleto";
import type { CategoriaAnimal } from "@/features/animales/types";

const DEBOUNCE_MS = 300;

/** Pestaña "Animales" de Rodeo: la tabla de gestión (antes el modo "full" de
 * RodeoPage). El mapa en sí vive en la pestaña "Mapa" (RodeoMapa). */
export function RodeoAnimales() {
  const navigate = useNavigate();
  const { features } = useRodeo();

  const [loteSeleccionadoId, setLoteSeleccionadoId] = usePageState<
    number | null
  >("rodeo.lote", null);
  const [busquedaCaravana, setBusquedaCaravana] = usePageState(
    "rodeo.busqueda",
    "",
  );
  const [busquedaCaravanaDebounced, setBusquedaCaravanaDebounced] =
    useState("");
  const [categoriaLote, setCategoriaLote] =
    usePageState<CategoriaAnimal | null>("rodeo.categoria", null);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setBusquedaCaravanaDebounced(busquedaCaravana);
    }, DEBOUNCE_MS);
    return () => window.clearTimeout(timer);
  }, [busquedaCaravana]);

  const handleLoteClick = useCallback(
    (loteId: number) =>
      setLoteSeleccionadoId((actual) => (actual === loteId ? null : loteId)),
    [setLoteSeleccionadoId],
  );
  const handleDeselect = useCallback(
    () => setLoteSeleccionadoId(null),
    [setLoteSeleccionadoId],
  );

  return (
    <RodeoDashboardCompleto
      features={features}
      loteSeleccionadoId={loteSeleccionadoId}
      onLoteClick={handleLoteClick}
      onClearSeleccion={handleDeselect}
      busquedaCaravana={busquedaCaravana}
      busquedaCaravanaDebounced={busquedaCaravanaDebounced}
      categoriaLote={categoriaLote}
      onCaravanaChange={setBusquedaCaravana}
      onCategoriaLoteChange={setCategoriaLote}
      onVolverAlMapa={() => navigate("/rodeo/mapa")}
      onAgregarAnimal={() => navigate("/rodeo/nuevo")}
      onImportarAnimales={() => navigate("/rodeo/importar")}
    />
  );
}
