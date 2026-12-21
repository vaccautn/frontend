import { useCallback } from "react";
import { usePageState } from "@/hooks/usePageState";
import { useMapaPageContexto } from "@/features/mapa/contexto";
import { MapaLotes } from "@/features/mapa/components/MapaLotes";
import { RodeoPanelRecomendaciones } from "@/features/rodeo/components/PanelLateral/RodeoPanelRecomendaciones";

/** Sub-tab "Animales" de Mapa: el mapa de lotes (con la cantidad de animales
 * de cada uno) — tocar un potrero solo hace zoom hacia él, no abre su
 * detalle —, con el panel lateral mostrando los movimientos recomendados de
 * todo el campo. */
export function RodeoMapaAnimales() {
  const { features, movimientos, cargandoRecomendaciones, refetchRecomendaciones } =
    useMapaPageContexto();

  const [loteSeleccionadoId, setLoteSeleccionadoId] = usePageState<
    number | null
  >("rodeo.lote", null);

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
    <div className="rodeo-layout">
      <MapaLotes
        features={features}
        movimientos={movimientos}
        loteSeleccionadoId={loteSeleccionadoId}
        onLoteClick={handleLoteClick}
        onDeselect={handleDeselect}
      />
      <aside className="rodeo-panel">
        <div className="rodeo-panel__contenido">
          <RodeoPanelRecomendaciones
            lote={null}
            movimientos={movimientos}
            loading={cargandoRecomendaciones}
            onRecalcular={refetchRecomendaciones}
          />
        </div>
      </aside>
    </div>
  );
}
