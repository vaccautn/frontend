import type { LotePotreroPropiedades } from "@/features/mapa/types";
import { RodeoPanelCultivoLista } from "./RodeoPanelCultivoLista";
import { RodeoPanelCultivoEditor } from "./RodeoPanelCultivoEditor";

type Props = {
  lotes: LotePotreroPropiedades[];
  loteSeleccionado: LotePotreroPropiedades | null;
  onVolver: () => void;
  onSeleccionarLote: (loteId: number) => void;
  onSeleccionarGrupo: (loteIds: number[]) => void;
  onGuardado: () => void;
};

/** Shell del panel lateral de la sub-tab Cultivos: alterna entre la lista
 * agrupada por cultivo y el editor de un potrero puntual — este último solo
 * se abre al elegir un potrero de la lista (`onSeleccionarLote`), nunca al
 * tocar el mapa, que únicamente hace zoom. */
export function RodeoPanelCultivos({
  lotes,
  loteSeleccionado,
  onVolver,
  onSeleccionarLote,
  onSeleccionarGrupo,
  onGuardado,
}: Props) {
  return (
    <aside className="rodeo-panel">
      <div className="rodeo-panel__contenido">
        {loteSeleccionado ? (
          <RodeoPanelCultivoEditor
            lote={loteSeleccionado}
            onVolver={onVolver}
            onGuardado={onGuardado}
          />
        ) : (
          <RodeoPanelCultivoLista
            lotes={lotes}
            onSeleccionarLote={onSeleccionarLote}
            onSeleccionarGrupo={onSeleccionarGrupo}
          />
        )}
      </div>
    </aside>
  );
}
