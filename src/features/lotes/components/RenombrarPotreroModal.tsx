import { useState, type FormEvent } from "react";
import { Button, Dialog, Field, Input, Portal } from "@chakra-ui/react";
import { toast } from "react-toastify";
import { updateLote } from "@/features/lotes/services/lotesService";
import { normalizeBackendDetail } from "@/features/auth";
import { ApiError } from "@/services/httpClient";

type Props = {
  lote: { id: number; nombre: string } | null;
  onClose: () => void;
  onRenombrado: () => void;
};

export function RenombrarPotreroModal({ lote, onClose, onRenombrado }: Props) {
  const [nombre, setNombre] = useState(lote?.nombre ?? "");
  const [error, setError] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  // El modal se remonta con cada lote distinto (ver `key` en el llamador),
  // así que alcanza con derivar el valor inicial de `lote` sin useEffect.

  const guardar = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!lote || isSaving) return;
    const nombreLimpio = nombre.trim();
    if (!nombreLimpio) {
      setError("El nombre del potrero no puede quedar vacío.");
      return;
    }
    if (nombreLimpio === lote.nombre) {
      onClose();
      return;
    }

    setIsSaving(true);
    try {
      await updateLote(lote.id, { nombre: nombreLimpio });
      toast.success("Nombre del potrero actualizado.");
      onRenombrado();
    } catch (err) {
      setError(
        err instanceof ApiError
          ? normalizeBackendDetail(err.detail)
          : "No se pudo actualizar el potrero.",
      );
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Dialog.Root open={lote !== null} onOpenChange={(details) => !details.open && onClose()}>
      <Portal>
        <Dialog.Backdrop />
        <Dialog.Positioner>
          <Dialog.Content>
            <form onSubmit={guardar} noValidate>
              <Dialog.Header>
                <Dialog.Title>Renombrar potrero</Dialog.Title>
              </Dialog.Header>
              <Dialog.Body display="flex" flexDirection="column" gap="3">
                {error && (
                  <p className="status-message error" role="alert">
                    {error}
                  </p>
                )}
                <Field.Root>
                  <Field.Label>Nombre</Field.Label>
                  <Input
                    autoFocus
                    value={nombre}
                    onChange={(event) => {
                      setNombre(event.target.value);
                      setError("");
                    }}
                  />
                </Field.Root>
              </Dialog.Body>
              <Dialog.Footer>
                <Button variant="ghost" onClick={onClose} disabled={isSaving}>
                  Cancelar
                </Button>
                <Button type="submit" colorPalette="brand" loading={isSaving} loadingText="Guardando...">
                  Guardar
                </Button>
              </Dialog.Footer>
            </form>
          </Dialog.Content>
        </Dialog.Positioner>
      </Portal>
    </Dialog.Root>
  );
}
