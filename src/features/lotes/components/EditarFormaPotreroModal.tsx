import { Dialog, Portal } from "@chakra-ui/react";
import { toast } from "react-toastify";
import { LoteFormaEditor } from "@/features/lotes/components/LoteFormaEditor";
import {
  guardarGeometriaLote,
  eliminarGeometriaLote,
} from "@/features/mapa/services/mapaService";
import type { LotePotreroFeature } from "@/features/mapa/types";
import { normalizeBackendDetail } from "@/features/auth";
import { ApiError } from "@/services/httpClient";
import "@/features/lotes/components/potrero-forms.css";

type Props = {
  lote: { id: number; nombre: string } | null;
  features: LotePotreroFeature[];
  onClose: () => void;
  onGuardado: () => void;
};

export function EditarFormaPotreroModal({ lote, features, onClose, onGuardado }: Props) {
  const poligonoActual =
    lote !== null
      ? (features.find((f) => f.properties.id === lote.id)?.geometry ?? null)
      : null;

  const handlePoligonoListo = async (geom: GeoJSON.Polygon) => {
    if (!lote) return;
    try {
      await guardarGeometriaLote(lote.id, { geom });
      toast.success(`Forma de "${lote.nombre}" guardada.`);
      onGuardado();
    } catch (err) {
      toast.error(
        err instanceof ApiError
          ? normalizeBackendDetail(err.detail)
          : "No se pudo guardar la forma del potrero.",
      );
    }
  };

  const handleQuitar = async () => {
    if (!lote) return;
    try {
      await eliminarGeometriaLote(lote.id);
      toast.success(`Se quitó el polígono de "${lote.nombre}".`);
      onGuardado();
    } catch (err) {
      toast.error(
        err instanceof ApiError
          ? normalizeBackendDetail(err.detail)
          : "No se pudo quitar el polígono.",
      );
    }
  };

  return (
    <Dialog.Root open={lote !== null} onOpenChange={(details) => !details.open && onClose()}>
      <Portal>
        <Dialog.Backdrop />
        <Dialog.Positioner>
          <Dialog.Content className="potrero-modal">
            <Dialog.Header>
              <Dialog.Title>Forma de "{lote?.nombre}"</Dialog.Title>
            </Dialog.Header>
            <Dialog.Body className="potrero-modal__forma">
              {lote && (
                <LoteFormaEditor
                  features={features}
                  poligonoInicial={poligonoActual}
                  onPoligonoListo={handlePoligonoListo}
                  onQuitar={poligonoActual ? handleQuitar : undefined}
                />
              )}
            </Dialog.Body>
          </Dialog.Content>
        </Dialog.Positioner>
      </Portal>
    </Dialog.Root>
  );
}
