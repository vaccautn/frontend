import { useCallback, useMemo, useState } from "react";
import { usePageState } from "@/hooks/usePageState";
import { useMapaPageContexto } from "@/features/mapa/contexto";
import { MapaLotes } from "@/features/mapa/components/MapaLotes";
import { RodeoPanelCultivos } from "@/features/rodeo/components/PanelLateral/RodeoPanelCultivos";

/** Sub-tab "Cultivos" de Mapa: el mapa de lotes coloreado por cultivo
 * asignado (en vez de por estado de salud). Tocar un potrero en el mapa o su
 * nombre en la lista solo hace zoom hacia él — el modal de edición vive en
 * el lápiz de cada fila de la lista. */
export function RodeoMapaCultivos() {
  const { features, refetchLotes } = useMapaPageContexto();

  const [loteSeleccionadoId, setLoteSeleccionadoId] = usePageState<
    number | null
  >("rodeo.cultivos.lote", null);
  // Encuadre de un grupo entero de cultivo (tarjeta de la lista): centra el
  // mapa en todos sus potreros, sin afectar la selección de uno solo.
  const [loteIdsEnfoque, setLoteIdsEnfoque] = useState<number[] | null>(null);

  const handleLoteClickMapa = useCallback(
    (loteId: number) =>
      setLoteSeleccionadoId((actual) => (actual === loteId ? null : loteId)),
    [setLoteSeleccionadoId],
  );
  const handleDeselect = useCallback(
    () => setLoteSeleccionadoId(null),
    [setLoteSeleccionadoId],
  );
  const handleSeleccionarGrupo = useCallback(
    (loteIds: number[]) => setLoteIdsEnfoque([...loteIds]),
    [],
  );

  const lotes = useMemo(() => features.map((f) => f.properties), [features]);

  return (
    <div className="rodeo-layout">
      <MapaLotes
        features={features}
        modo="cultivo"
        loteSeleccionadoId={loteSeleccionadoId}
        loteIdsEnfoque={loteIdsEnfoque}
        onLoteClick={handleLoteClickMapa}
        onDeselect={handleDeselect}
      />
      <RodeoPanelCultivos
        lotes={lotes}
        onSeleccionarLote={handleLoteClickMapa}
        onSeleccionarGrupo={handleSeleccionarGrupo}
        onGuardado={refetchLotes}
      />
    </div>
  );
}
