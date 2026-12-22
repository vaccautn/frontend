import { useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { useRodeo } from "@/features/rodeo/contexto";
import { RodeoPanelLotes } from "@/features/rodeo/components/PanelLateral/RodeoPanelLotes";

/** Pestaña "Potreros" de Rodeo: la tabla de potreros a pantalla completa
 * (stats + editar/eliminar) — el detalle de un potrero vive en su propia
 * página (/potreros/:loteId), no inline en este panel. */
export function RodeoMapa() {
  const navigate = useNavigate();
  const { features, refetchLotes } = useRodeo();

  const lotes = useMemo(() => features.map((f) => f.properties), [features]);
  const verDetalle = (loteId: number) => navigate(`/potreros/${loteId}`);

  return (
    <div className="rodeo-layout rodeo-layout--sin-mapa">
      <RodeoPanelLotes
        lotes={lotes}
        features={features}
        onSeleccionarLote={verDetalle}
        onVerDetalle={verDetalle}
        onCargaManual={(loteId) => navigate(`/potreros/${loteId}/carga-manual`)}
        onImportar={(loteId) => navigate(`/potreros/${loteId}/importar`)}
        onChanged={refetchLotes}
      />
    </div>
  );
}
