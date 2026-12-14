import { useState } from "react";
import { Field } from "@chakra-ui/react";
import { ConfirmacionDialog } from "@/components/ui/ConfirmacionDialog";
import { SelectOpciones } from "@/components/SelectOpciones";
import { updateAnimal } from "@/features/animales/services/animalesService";
import type { Animal } from "@/features/animales/types";
import type { LoteOption } from "@/features/lotes/types";
import { normalizeBackendDetail } from "@/features/auth";
import { ApiError } from "@/services/httpClient";

type Props = {
  open: boolean;
  animal: Animal;
  lotes: LoteOption[];
  onClose: () => void;
  onReactivado: (animal: Animal) => void;
};

/**
 * Vuelve a poner ACTIVO a un animal dado de baja que volvió al rodeo. Como en la
 * importación, el animal reactivado tiene que quedar en un lote activo: si el suyo
 * lo está, vuelve ahí; si no (o no tiene), hay que elegir uno.
 */
export function ReactivarAnimalDialog({
  open,
  animal,
  lotes,
  onClose,
  onReactivado,
}: Props) {
  const [loteElegido, setLoteElegido] = useState("");
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState("");

  const loteActual = lotes.find((lote) => lote.id === animal.lote_id);
  const hayQueElegir = !loteActual?.activo;
  const activos = lotes.filter((lote) => lote.activo);

  const cerrar = () => {
    setLoteElegido("");
    setError("");
    onClose();
  };

  const reactivar = async () => {
    if (hayQueElegir && !loteElegido) {
      setError("Elegí el lote al que vuelve el animal.");
      return;
    }
    setGuardando(true);
    setError("");
    try {
      const actualizado = await updateAnimal(animal.id, {
        estado: "ACTIVO",
        ...(hayQueElegir ? { lote_id: Number(loteElegido) } : {}),
      });
      setLoteElegido("");
      onReactivado(actualizado);
    } catch (e) {
      setError(
        e instanceof ApiError
          ? (normalizeBackendDetail(e.detail) ??
              "No se pudo reactivar el animal.")
          : "No se pudo reactivar el animal. Probá nuevamente.",
      );
    } finally {
      setGuardando(false);
    }
  };

  return (
    <ConfirmacionDialog
      open={open}
      titulo="Reactivar animal"
      confirmar="Reactivar"
      pendiente={guardando}
      onClose={cerrar}
      onConfirm={() => void reactivar()}
    >
      {error && (
        <p className="status-message error" role="alert">
          {error}
        </p>
      )}
      {hayQueElegir ? (
        <>
          <p>
            {loteActual
              ? `Su lote (${loteActual.nombre}) está inactivo.`
              : "No tiene un lote activo."}{" "}
            Elegí a qué lote vuelve {animal.caravana ?? "el animal"}.
          </p>
          <Field.Root invalid={!!error && !loteElegido} marginTop="0.75rem">
            <Field.Label>Lote</Field.Label>
            <SelectOpciones
              aria-label="Lote al que vuelve"
              placeholder={
                activos.length ? "Seleccioná un lote" : "No tenés lotes activos"
              }
              opciones={activos.map((lote) => ({
                value: String(lote.id),
                label: lote.nombre,
              }))}
              value={loteElegido}
              onChange={(valor) => {
                setLoteElegido(valor);
                setError("");
              }}
            />
          </Field.Root>
        </>
      ) : (
        <p>
          {animal.caravana ?? "El animal"} vuelve a estar activo en el lote{" "}
          {loteActual?.nombre}.
        </p>
      )}
    </ConfirmacionDialog>
  );
}
