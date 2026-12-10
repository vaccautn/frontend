import { useState } from "react";
import { NativeSelect } from "@chakra-ui/react";
import { toast } from "react-toastify";
import { MOMENTO_LABELS, type MomentoSesion } from "@/features/ciclo/types";
import { actualizarSesion } from "../services/sesionesService";
import type { SesionCapturaRead } from "../types";

const MOMENTOS = Object.keys(MOMENTO_LABELS) as MomentoSesion[];

/** Momento de la sesión dentro del ciclo. Se sugiere solo por la fecha; acá
 * se corrige. Cambiarlo recalcula las recomendaciones pendientes. */
export function MomentoSesionSelect({
  sesion,
  onCambio,
}: {
  sesion: SesionCapturaRead;
  onCambio: (sesion: SesionCapturaRead) => void;
}) {
  const [guardando, setGuardando] = useState(false);

  const cambiar = async (momento: MomentoSesion) => {
    setGuardando(true);
    try {
      onCambio(await actualizarSesion(sesion.id, { momento }));
      toast.success(`Sesión marcada como ${MOMENTO_LABELS[momento].toLowerCase()}.`);
    } catch {
      toast.error("No se pudo cambiar el momento de la sesión.");
    } finally {
      setGuardando(false);
    }
  };

  return (
    <label className="sesion-momento">
      <span>Momento</span>
      <NativeSelect.Root size="sm" width="auto" disabled={guardando || sesion.estado === "CANCELADA"}>
        <NativeSelect.Field
          value={sesion.momento ?? "OTRO"}
          onChange={(e) => cambiar(e.target.value as MomentoSesion)}>
          {MOMENTOS.map((m) => (
            <option key={m} value={m}>
              {MOMENTO_LABELS[m]}
            </option>
          ))}
        </NativeSelect.Field>
        <NativeSelect.Indicator />
      </NativeSelect.Root>
    </label>
  );
}
