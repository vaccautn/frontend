import { useEffect, useState } from "react";
import { Button, Dialog, Portal, Skeleton } from "@chakra-ui/react";
import { toast } from "react-toastify";
import { CULTIVOS } from "@/features/lotes/constants";
import { getCultivoDeLote, setCultivoDeLote } from "@/features/lotes/services/cultivoLoteService";
import { normalizeBackendDetail } from "@/features/auth";
import { ApiError } from "@/services/httpClient";
import "@/features/lotes/components/potrero-forms.css";

type Props = {
  lote: { id: number; nombre: string } | null;
  onClose: () => void;
  onGuardado: () => void;
};

/** Edita el cultivo de un lote (un potrero tiene uno solo, nunca varios a la
 * vez: elegir uno reemplaza al anterior; elegir el mismo que ya estaba
 * activo lo saca). Busca el cultivo actual al abrir en vez de confiar en lo
 * que ya trae `/lotes/mapa` (que solo manda el activo) — si no, destaparía
 * uno cosechado-pero-registrado al guardar sin que el usuario lo haya
 * tocado. */
export function EditarCultivosPotreroModal({ lote, onClose, onGuardado }: Props) {
  const [cultivo, setCultivo] = useState("");
  const [cargando, setCargando] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  // El modal se remonta con cada lote distinto (ver `key` en el llamador),
  // así que alcanza con un efecto simple al montar, sin dependencias extra.
  useEffect(() => {
    if (!lote) return;
    getCultivoDeLote(lote.id)
      .then((fila) => setCultivo(fila?.tipo_cultivo ?? ""))
      .catch(() => toast.error("No se pudo cargar el cultivo actual."))
      .finally(() => setCargando(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const elegirCultivo = (valor: string) => {
    setCultivo((actual) => (actual === valor ? "" : valor));
  };

  const guardar = async () => {
    if (!lote || isSaving) return;
    setIsSaving(true);
    try {
      await setCultivoDeLote(lote.id, cultivo || null);
      toast.success(`Cultivo de "${lote.nombre}" actualizado.`);
      onGuardado();
    } catch (err) {
      toast.error(
        err instanceof ApiError
          ? normalizeBackendDetail(err.detail)
          : "No se pudo guardar el cultivo. Probá nuevamente.",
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
            <Dialog.Header>
              <Dialog.Title>Cultivo de "{lote?.nombre}"</Dialog.Title>
            </Dialog.Header>
            <Dialog.Body display="flex" flexDirection="column" gap="3">
              {cargando ? (
                <div className="lotes-drawer__categorias" role="status" aria-busy="true">
                  <span className="sr-only">Cargando…</span>
                  {CULTIVOS.map(({ value }) => (
                    <Skeleton key={value} height="1.8rem" width="5rem" borderRadius="999px" />
                  ))}
                </div>
              ) : (
                <div className="lotes-drawer__categorias">
                  {CULTIVOS.map(({ value, label }) => (
                    <button
                      key={value}
                      type="button"
                      className={`lotes-drawer__chip${cultivo === value ? " lotes-drawer__chip--activo" : ""}`}
                      onClick={() => elegirCultivo(value)}>
                      {label}
                    </button>
                  ))}
                </div>
              )}
            </Dialog.Body>
            <Dialog.Footer>
              <Button variant="ghost" onClick={onClose} disabled={isSaving}>
                Cancelar
              </Button>
              <Button
                colorPalette="brand"
                loading={isSaving}
                loadingText="Guardando..."
                disabled={cargando}
                onClick={guardar}>
                Guardar
              </Button>
            </Dialog.Footer>
          </Dialog.Content>
        </Dialog.Positioner>
      </Portal>
    </Dialog.Root>
  );
}
