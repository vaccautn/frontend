import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { usePageState } from "@/hooks/usePageState";
import { useRodeo } from "@/features/rodeo/contexto";
import { MapaLotes } from "@/features/mapa/components/MapaLotes";
import { RodeoPanelLateral } from "@/features/rodeo/components/PanelLateral/RodeoPanelLateral";
import type { CategoriaAnimal } from "@/features/animales/types";

const DEBOUNCE_MS = 300;

/** Pestaña "Lotes" de Rodeo: el mapa interactivo de lotes + el panel lateral
 * (antes los modos "docked"/"closed" de RodeoPage). */
export function RodeoMapa() {
  const navigate = useNavigate();
  const {
    features,
    refetchLotes,
    movimientos,
    cargandoRecomendaciones,
    refetchRecomendaciones,
  } = useRodeo();

  const [loteSeleccionadoId, setLoteSeleccionadoId] = usePageState<
    number | null
  >("rodeo.lote", null);
  const [loteHoverId, setLoteHoverId] = useState<number | null>(null);
  const [panelColapsado, setPanelColapsado] = usePageState(
    "rodeo.mapa.colapsado",
    false,
  );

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

  const lotes = useMemo(() => features.map((f) => f.properties), [features]);
  const loteSeleccionado = useMemo(
    () => lotes.find((l) => l.id === loteSeleccionadoId) ?? null,
    [lotes, loteSeleccionadoId],
  );

  return (
    <div className="rodeo-layout">
      <MapaLotes
        features={features}
        onLotesChanged={refetchLotes}
        movimientos={movimientos}
        cargandoRecomendaciones={cargandoRecomendaciones}
        onRecomendacionesChanged={refetchRecomendaciones}
        loteSeleccionadoId={loteSeleccionadoId}
        loteHoverId={loteHoverId}
        onLoteClick={handleLoteClick}
        onDeselect={handleDeselect}
      />
      <RodeoPanelLateral
        lote={loteSeleccionado}
        lotes={lotes}
        onLoteHover={setLoteHoverId}
        busquedaCaravana={busquedaCaravana}
        busquedaCaravanaDebounced={busquedaCaravanaDebounced}
        categoriaLote={categoriaLote}
        onCaravanaChange={setBusquedaCaravana}
        onCategoriaLoteChange={setCategoriaLote}
        colapsado={panelColapsado}
        onToggle={() => setPanelColapsado((actual) => !actual)}
        onExpand={() => navigate("/rodeo")}
        onClose={() => navigate("/rodeo")}
        onClearSeleccion={handleDeselect}
        onAgregarAnimal={() => navigate("/rodeo/nuevo")}
        onImportarAnimales={() => navigate("/rodeo/importar")}
      />
    </div>
  );
}
