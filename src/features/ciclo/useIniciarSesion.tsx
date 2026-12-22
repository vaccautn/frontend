import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Button, Dialog, Portal } from "@chakra-ui/react";
import { toast } from "react-toastify";
import { crearSesion, eliminarSesion } from "@/features/sesiones/services/sesionesService";
import type { MomentoSesion } from "@/features/ciclo/types";
import { ApiError } from "@/services/httpClient";
import { localNaiveNow } from "@/utils/localDateTime";

/** Iniciar una sesión de CC y abrir su carga. Si ya hay una abierta, el
 * diálogo pregunta si seguirla o descartarla. Lo usan la pestaña de cada CC y
 * el Resumen.
 *
 * `momento`, si se pasa, fija el momento de la sesión (lo usan las pestañas
 * de CC pre-parto/pre-servicio): sin esto, el momento se infiere de la fecha
 * contra la ventana del ciclo, y una carga atrasada (fuera de ventana) queda
 * clasificada "Otro momento" — invisible después en esa misma pestaña. */
export function useIniciarSesion(momento?: MomentoSesion) {
  const navigate = useNavigate();
  const [iniciando, setIniciando] = useState(false);
  const [abierta, setAbierta] = useState<number | null>(null);

  const iniciar = async (descartar?: number) => {
    setIniciando(true);
    try {
      if (descartar !== undefined) await eliminarSesion(descartar);
      const nueva = await crearSesion({ fecha_inicio: localNaiveNow(), momento });
      navigate(`/sesiones/${nueva.id}/cargar`);
    } catch (error) {
      if (error instanceof ApiError && error.status === 409 && error.data?.sesion_id) {
        setAbierta(error.data.sesion_id);
      } else {
        toast.error(error instanceof ApiError ? error.detail : "No se pudo iniciar la sesión de evaluación.");
      }
    } finally {
      setIniciando(false);
    }
  };

  const dialogo = (
    <Dialog.Root open={abierta !== null} onOpenChange={(details) => !details.open && setAbierta(null)}>
      <Portal>
        <Dialog.Backdrop />
        <Dialog.Positioner>
          <Dialog.Content>
            <Dialog.Header>
              <Dialog.Title>Hay una sesión abierta</Dialog.Title>
            </Dialog.Header>
            <Dialog.Body>¿Querés continuar cargándola o descartarla para iniciar una nueva?</Dialog.Body>
            <Dialog.Footer>
              <Button colorPalette="brand" onClick={() => abierta !== null && navigate(`/sesiones/${abierta}/cargar`)}>
                Continuar cargando
              </Button>
              <Button
                colorPalette="red"
                loading={iniciando}
                onClick={() => {
                  const id = abierta;
                  setAbierta(null);
                  if (id !== null) void iniciar(id);
                }}>
                Descartar e iniciar nueva
              </Button>
            </Dialog.Footer>
          </Dialog.Content>
        </Dialog.Positioner>
      </Portal>
    </Dialog.Root>
  );

  return { iniciar: () => iniciar(), iniciando, dialogo };
}
