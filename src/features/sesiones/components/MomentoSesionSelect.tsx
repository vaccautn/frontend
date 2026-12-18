import { useState } from "react";
import { Menu, Portal } from "@chakra-ui/react";
import { toast } from "react-toastify";
import { MOMENTO_LABELS, type MomentoSesion } from "@/features/ciclo/types";
import { actualizarSesion } from "../services/sesionesService";
import type { SesionCapturaRead } from "../types";

const MOMENTOS = Object.keys(MOMENTO_LABELS) as MomentoSesion[];

/** "Sesión pre-servicio · Cambiar": el momento se sugiere por la fecha y acá
 * se corrige. Cambiarlo recalcula las recomendaciones pendientes. */
export function MomentoSesionSelect({
  sesion,
  onCambio,
}: {
  sesion: SesionCapturaRead;
  onCambio: (sesion: SesionCapturaRead) => void;
}) {
  const [guardando, setGuardando] = useState(false);
  const actual = sesion.momento ?? "OTRO";

  const cambiar = async (momento: MomentoSesion) => {
    if (momento === actual) return;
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
    <span className="ciclo__eyebrow">
      Sesión {actual === "OTRO" ? "de otro momento" : MOMENTO_LABELS[actual].toLowerCase()}
      {sesion.estado !== "CANCELADA" && (
        <Menu.Root>
          <Menu.Trigger asChild>
            <button type="button" disabled={guardando}>
              Cambiar
            </button>
          </Menu.Trigger>
          <Portal>
            <Menu.Positioner>
              <Menu.Content>
                {MOMENTOS.map((m) => (
                  <Menu.Item key={m} value={m} onSelect={() => cambiar(m)}>
                    {MOMENTO_LABELS[m]}
                    {m === actual ? " ✓" : ""}
                  </Menu.Item>
                ))}
              </Menu.Content>
            </Menu.Positioner>
          </Portal>
        </Menu.Root>
      )}
    </span>
  );
}
