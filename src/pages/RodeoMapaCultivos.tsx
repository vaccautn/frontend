import { useCallback, useMemo, useState } from "react";
import { usePageState } from "@/hooks/usePageState";
import { useMapaPageContexto } from "@/features/mapa/contexto";
import { MapaLotes } from "@/features/mapa/components/MapaLotes";
import { RodeoPanelCultivos } from "@/features/rodeo/components/PanelLateral/RodeoPanelCultivos";

/** Sub-tab "Cultivos" de Mapa: el mapa de lotes coloreado por cultivo
 * asignado (en vez de por estado de salud). Tocar un potrero en el mapa solo
 * hace zoom hacia él — el editor de cultivos del panel lateral se abre
 * aparte, eligiendo su nombre en la lista. */
export function RodeoMapaCultivos() {
  const { features, refetchLotes } = useMapaPageContexto();

  // Zoom/resaltado del mapa: lo dispara un click en el mapa o elegir un
  // potrero de la lista — por sí solo no abre el editor.
  const [loteSeleccionadoId, setLoteSeleccionadoId] = usePageState<
    number | null
  >("rodeo.cultivos.lote", null);
  // Editor de cultivos del panel: solo lo abre elegir un potrero de la
  // lista, nunca un click en el mapa.
  const [loteEditandoId, setLoteEditandoId] = useState<number | null>(null);
  // Encuadre de un grupo entero de cultivo (tarjeta de la lista): centra el
  // mapa en todos sus potreros, sin afectar la selección/edición de uno solo.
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
  const handleSeleccionarDesdeLista = useCallback(
    (loteId: number) => {
      setLoteSeleccionadoId(loteId);
      setLoteEditandoId(loteId);
    },
    [setLoteSeleccionadoId],
  );
  const handleVolverALista = useCallback(() => setLoteEditandoId(null), []);
  const handleSeleccionarGrupo = useCallback(
    (loteIds: number[]) => setLoteIdsEnfoque([...loteIds]),
    [],
  );

  const lotes = useMemo(() => features.map((f) => f.properties), [features]);
  const loteEditando = useMemo(
    () => lotes.find((l) => l.id === loteEditandoId) ?? null,
    [lotes, loteEditandoId],
  );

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
        loteSeleccionado={loteEditando}
        onVolver={handleVolverALista}
        onSeleccionarLote={handleSeleccionarDesdeLista}
        onSeleccionarGrupo={handleSeleccionarGrupo}
        onGuardado={() => {
          refetchLotes();
          handleVolverALista();
        }}
      />
    </div>
  );
}
