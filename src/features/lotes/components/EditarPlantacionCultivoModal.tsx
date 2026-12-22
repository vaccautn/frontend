import { useState } from "react";
import { Button, Dialog, Field, Input, Portal } from "@chakra-ui/react";
import { toast } from "react-toastify";
import { SelectOpciones } from "@/components/SelectOpciones";
import { CULTIVOS } from "@/features/lotes/constants";
import { updateCultivoLote } from "@/features/lotes/services/cultivoLoteService";
import { normalizeBackendDetail } from "@/features/auth";
import { ApiError } from "@/services/httpClient";
import type { CultivoLoteDetalle } from "@/features/mapa/types";

export type PlantacionAEditar = {
  loteId: number;
  loteNombre: string;
  planting: CultivoLoteDetalle;
};

type Props = {
  datos: PlantacionAEditar | null;
  onClose: () => void;
  onGuardado: () => void;
};

/** Modal rico de una plantación puntual: tipo de cultivo, hectáreas
 * plantadas, fecha de siembra y fecha de fin (opcional — vacía o en el
 * futuro, sigue activa; en el pasado, deja de contar en la lista/mapa). */
export function EditarPlantacionCultivoModal({ datos, onClose, onGuardado }: Props) {
  const [tipoCultivo, setTipoCultivo] = useState(datos?.planting.tipo_cultivo ?? "");
  const [hectareas, setHectareas] = useState(datos?.planting.hectareas?.toString() ?? "");
  const [fechaSiembra, setFechaSiembra] = useState(datos?.planting.fecha_siembra ?? "");
  const [fechaFin, setFechaFin] = useState(datos?.planting.fecha_fin ?? "");
  const [error, setError] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  // El modal se remonta con cada plantación distinta (ver `key` en el
  // llamador), así que alcanza con derivar el valor inicial de `datos` sin
  // useEffect.

  const guardar = async () => {
    if (!datos || isSaving) return;
    setIsSaving(true);
    setError("");
    try {
      await updateCultivoLote(datos.loteId, {
        tipo_cultivo: tipoCultivo,
        hectareas: hectareas.trim() === "" ? null : Number(hectareas),
        fecha_siembra: fechaSiembra || null,
        fecha_fin: fechaFin || null,
      });
      toast.success(`Cultivo de "${datos.loteNombre}" actualizado.`);
      onGuardado();
    } catch (err) {
      setError(
        err instanceof ApiError
          ? normalizeBackendDetail(err.detail)
          : "No se pudo guardar. Probá nuevamente.",
      );
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Dialog.Root open={datos !== null} onOpenChange={(details) => !details.open && onClose()}>
      <Portal>
        <Dialog.Backdrop />
        <Dialog.Positioner>
          <Dialog.Content>
            <Dialog.Header>
              <Dialog.Title>Cultivo de "{datos?.loteNombre}"</Dialog.Title>
            </Dialog.Header>
            <Dialog.Body display="flex" flexDirection="column" gap="3">
              {error && (
                <p className="status-message error" role="alert">
                  {error}
                </p>
              )}
              <Field.Root>
                <Field.Label>Cultivo</Field.Label>
                <SelectOpciones
                  opciones={CULTIVOS.map(({ value, label }) => ({ value, label }))}
                  value={tipoCultivo}
                  onChange={setTipoCultivo}
                  placeholder="Elegí un cultivo"
                  aria-label="Cultivo"
                />
              </Field.Root>
              <Field.Root>
                <Field.Label>Hectáreas plantadas</Field.Label>
                <Input
                  type="number"
                  step="0.01"
                  min="0"
                  value={hectareas}
                  onChange={(event) => setHectareas(event.target.value)}
                />
              </Field.Root>
              <Field.Root>
                <Field.Label>Fecha de siembra</Field.Label>
                <Input
                  type="date"
                  value={fechaSiembra}
                  onChange={(event) => setFechaSiembra(event.target.value)}
                />
              </Field.Root>
              <Field.Root>
                <Field.Label>Fecha de fin (opcional)</Field.Label>
                <Input
                  type="date"
                  min={fechaSiembra || undefined}
                  value={fechaFin}
                  onChange={(event) => setFechaFin(event.target.value)}
                />
                {fechaFin && (
                  <button
                    type="button"
                    className="lotes-drawer__link-btn"
                    onClick={() => setFechaFin("")}>
                    Quitar fecha de fin
                  </button>
                )}
              </Field.Root>
            </Dialog.Body>
            <Dialog.Footer>
              <Button variant="ghost" onClick={onClose} disabled={isSaving}>
                Cancelar
              </Button>
              <Button colorPalette="brand" loading={isSaving} loadingText="Guardando..." onClick={guardar}>
                Guardar
              </Button>
            </Dialog.Footer>
          </Dialog.Content>
        </Dialog.Positioner>
      </Portal>
    </Dialog.Root>
  );
}
