import { usePageState } from "@/hooks/usePageState";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Outlet, useNavigate, useSearchParams } from "react-router-dom";
import { MapaLotes } from "@/features/mapa/components/MapaLotes";
import { useMapaLotes } from "@/features/mapa/hooks/useMapaLotes";
import { useRecomendaciones } from "@/features/mapa/hooks/useRecomendaciones";
import { RodeoPanelLateral } from "@/features/rodeo/components/PanelLateral/RodeoPanelLateral";
import { RodeoDashboardCompleto } from "@/features/rodeo/components/DashboardCompleto/RodeoDashboardCompleto";
import type { CategoriaAnimal } from "@/features/animales/types";
import "@/features/rodeo/rodeo.css";

type RodeoMode = "closed" | "docked" | "full";

const DEBOUNCE_MS = 300;

export function RodeoPage() {
  const navigate = useNavigate();
  const { features, refetch: refetchLotes } = useMapaLotes();
  const {
    movimientos,
    loading: cargandoRecomendaciones,
    refetch: refetchRecomendaciones,
  } = useRecomendaciones();

  const [mode, setMode] = usePageState<RodeoMode>("rodeo.modo", "full");
  const [loteSeleccionadoId, setLoteSeleccionadoId] = usePageState<
    number | null
  >("rodeo.lote", null);
  const [loteHoverId, setLoteHoverId] = useState<number | null>(null);

  // /rodeo?lote=N (por ejemplo, desde el historial) abre ese lote.
  const [params, setParams] = useSearchParams();
  const loteDelLink = params.get("lote");
  useEffect(() => {
    if (!loteDelLink) return;
    setLoteSeleccionadoId(Number(loteDelLink));
    setParams(
      (actual) => {
        actual.delete("lote");
        return actual;
      },
      { replace: true },
    );
  }, [loteDelLink, setLoteSeleccionadoId, setParams]);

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

  const handleLoteClick = useCallback((loteId: number) => {
    setLoteSeleccionadoId((actual) => (actual === loteId ? null : loteId));
  }, [setLoteSeleccionadoId]);

  const handleDeselect = useCallback(() => setLoteSeleccionadoId(null), [setLoteSeleccionadoId]);

  const lotes = useMemo(() => features.map((f) => f.properties), [features]);

  const loteSeleccionado = useMemo(
    () => lotes.find((l) => l.id === loteSeleccionadoId) ?? null,
    [lotes, loteSeleccionadoId],
  );

  return (
    <>
      <div className="rodeo-layout">
        {mode !== "full" && (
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
        )}
        {mode !== "full" && (
          <RodeoPanelLateral
            lote={loteSeleccionado}
            lotes={lotes}
            onLoteHover={setLoteHoverId}
            busquedaCaravana={busquedaCaravana}
            busquedaCaravanaDebounced={busquedaCaravanaDebounced}
            categoriaLote={categoriaLote}
            onCaravanaChange={setBusquedaCaravana}
            onCategoriaLoteChange={setCategoriaLote}
            colapsado={mode === "closed"}
            onToggle={() => setMode(mode === "closed" ? "docked" : "closed")}
            onExpand={() => setMode("full")}
            onClose={() => setMode("full")}
            onClearSeleccion={handleDeselect}
            onAgregarAnimal={() => navigate("/rodeo/nuevo")}
            onImportarAnimales={() => navigate("/rodeo/importar")}
          />
        )}
        {mode === "full" && (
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
            onVolverAlMapa={() => setMode("docked")}
            onAgregarAnimal={() => navigate("/rodeo/nuevo")}
            onImportarAnimales={() => navigate("/rodeo/importar")}
          />
        )}
      </div>
      <Outlet />
    </>
  );
}
