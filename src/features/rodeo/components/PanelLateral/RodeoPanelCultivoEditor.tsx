import { useState } from "react";
import { IconArrowLeft } from "@tabler/icons-react";
import { Button } from "@chakra-ui/react";
import { toast } from "react-toastify";
import { CULTIVOS } from "@/features/lotes/constants";
import { updateLote } from "@/features/lotes/services/lotesService";
import { normalizeBackendDetail } from "@/features/auth";
import { ApiError } from "@/services/httpClient";
import type { LotePotreroPropiedades } from "@/features/mapa/types";
import "@/features/lotes/components/potrero-forms.css";

type Props = {
  lote: LotePotreroPropiedades;
  onVolver: () => void;
  onGuardado: () => void;
};

/** Edición de los cultivos de un potrero puntual: reemplaza a la lista
 * agrupada por cultivo mientras hay uno seleccionado en el mapa — mismos
 * chips toggle que el paso 1 de "Nuevo potrero" (CrearPotreroModal). */
export function RodeoPanelCultivoEditor({ lote, onVolver, onGuardado }: Props) {
  const [cultivos, setCultivos] = useState<string[]>(lote.cultivos);
  const [guardando, setGuardando] = useState(false);

  const toggleCultivo = (cultivo: string) => {
    setCultivos((actuales) =>
      actuales.includes(cultivo)
        ? actuales.filter((c) => c !== cultivo)
        : [...actuales, cultivo],
    );
  };

  const guardar = async () => {
    if (guardando) return;
    setGuardando(true);
    try {
      await updateLote(lote.id, { cultivos });
      toast.success(`Cultivos de "${lote.nombre}" actualizados.`);
      onGuardado();
    } catch (err) {
      toast.error(
        err instanceof ApiError
          ? normalizeBackendDetail(err.detail)
          : "No se pudieron guardar los cultivos. Probá nuevamente.",
      );
    } finally {
      setGuardando(false);
    }
  };

  return (
    <div className="rodeo-panel__detalle">
      <button type="button" className="rodeo-panel__volver" onClick={onVolver}>
        <IconArrowLeft size={16} stroke={1.75} />
        Volver a cultivos
      </button>

      <div className="rodeo-panel__detalle-nombre">{lote.nombre}</div>

      <div className="lotes-drawer__categorias">
        {CULTIVOS.map(({ value, label }) => (
          <button
            key={value}
            type="button"
            className={`lotes-drawer__chip${cultivos.includes(value) ? " lotes-drawer__chip--activo" : ""}`}
            onClick={() => toggleCultivo(value)}>
            {label}
          </button>
        ))}
      </div>

      <Button
        colorPalette="brand"
        loading={guardando}
        loadingText="Guardando..."
        onClick={guardar}>
        Guardar
      </Button>
    </div>
  );
}
