import { useState } from "react";
import { EditarPlantacionCultivoModal, type PlantacionAEditar } from "@/features/lotes/components/EditarPlantacionCultivoModal";
import type { LotePotreroPropiedades } from "@/features/mapa/types";
import { RodeoPanelCultivoLista } from "./RodeoPanelCultivoLista";

type Props = {
  lotes: LotePotreroPropiedades[];
  onSeleccionarLote: (loteId: number) => void;
  onSeleccionarGrupo: (loteIds: number[]) => void;
  onGuardado: () => void;
};

/** Shell del panel lateral de la sub-tab Cultivos: la lista agrupada por
 * cultivo, con el modal rico de edición (tipo/hectáreas/fechas) flotando
 * encima cuando se elige el lápiz de una fila. */
export function RodeoPanelCultivos({ lotes, onSeleccionarLote, onSeleccionarGrupo, onGuardado }: Props) {
  const [editando, setEditando] = useState<PlantacionAEditar | null>(null);

  return (
    <aside className="rodeo-panel">
      <div className="rodeo-panel__contenido">
        <RodeoPanelCultivoLista
          lotes={lotes}
          onSeleccionarLote={onSeleccionarLote}
          onSeleccionarGrupo={onSeleccionarGrupo}
          onEditarPlantacion={setEditando}
        />
      </div>

      <EditarPlantacionCultivoModal
        key={editando ? editando.loteId : undefined}
        datos={editando}
        onClose={() => setEditando(null)}
        onGuardado={() => {
          setEditando(null);
          onGuardado();
        }}
      />
    </aside>
  );
}
