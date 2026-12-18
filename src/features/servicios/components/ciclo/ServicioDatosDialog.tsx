import { useState, type FormEvent } from "react";
import { Button, Dialog, Field, Input, NativeSelect, Portal, Textarea } from "@chakra-ui/react";
import { toast } from "react-toastify";
import { FechaInput } from "@/components/FechaInput";
import { normalizeBackendDetail } from "@/features/auth";
import { ApiError } from "@/services/httpClient";
import { opcionesEstadoServicio } from "../../constants";
import { actualizarServicio } from "../../services/serviciosService";
import type { EstadoServicio, ServicioRead } from "../../types";
import {
  validateServicioEditarForm,
  type ServicioEditarFieldErrors,
  type ServicioEditarValues,
} from "../../utils/serviciosValidation";

type Props = {
  servicio: ServicioRead;
  onCerrar: () => void;
  onGuardado: (servicio: ServicioRead) => void;
};

/** Nombre, estado, fechas y observaciones del servicio. */
export function ServicioDatosDialog({ servicio, onCerrar, onGuardado }: Props) {
  const [valores, setValores] = useState<ServicioEditarValues>({
    nombre: servicio.nombre,
    fecha_inicio: servicio.fecha_inicio,
    fecha_fin: servicio.fecha_fin ?? "",
    estado: servicio.estado,
    observaciones: servicio.observaciones,
  });
  const [errores, setErrores] = useState<ServicioEditarFieldErrors>({});
  const [error, setError] = useState("");
  const [guardando, setGuardando] = useState(false);

  const cambiar = (campo: keyof ServicioEditarValues, valor: string) => {
    setValores((actual) => ({ ...actual, [campo]: valor }));
    setErrores((actual) => ({ ...actual, [campo]: undefined }));
    setError("");
  };

  const guardar = async (event: FormEvent) => {
    event.preventDefault();
    if (guardando) return;
    const nuevos = validateServicioEditarForm(valores);
    setErrores(nuevos);
    if (Object.keys(nuevos).length > 0) return;
    setGuardando(true);
    try {
      const actualizado = await actualizarServicio(servicio.id, {
        nombre: valores.nombre.trim(),
        fecha_inicio: valores.fecha_inicio,
        fecha_fin: valores.fecha_fin,
        estado: valores.estado as EstadoServicio,
        observaciones: valores.observaciones.trim(),
      });
      toast.success("Servicio actualizado.");
      onGuardado(actualizado);
    } catch (err) {
      setError(
        err instanceof ApiError
          ? (normalizeBackendDetail(err.detail) ?? "Error al actualizar el servicio.")
          : "No se pudo actualizar el servicio. Probá nuevamente.",
      );
      setGuardando(false);
    }
  };

  return (
    <Dialog.Root open onOpenChange={(d) => !d.open && onCerrar()}>
      <Portal>
        <Dialog.Backdrop />
        <Dialog.Positioner>
          <Dialog.Content>
            <form onSubmit={guardar} noValidate>
              <Dialog.Header>
                <Dialog.Title>Datos del servicio</Dialog.Title>
              </Dialog.Header>
              <Dialog.Body display="flex" flexDirection="column" gap="3">
                {error && (
                  <p className="status-message error" role="alert">
                    {error}
                  </p>
                )}
                <Field.Root>
                  <Field.Label>Nombre</Field.Label>
                  <Input value={valores.nombre} onChange={(e) => cambiar("nombre", e.target.value)} />
                </Field.Root>
                <Field.Root invalid={!!errores.estado}>
                  <Field.Label>Estado</Field.Label>
                  <NativeSelect.Root>
                    <NativeSelect.Field value={valores.estado} onChange={(e) => cambiar("estado", e.target.value)}>
                      {opcionesEstadoServicio(servicio.estado).map(({ value, label }) => (
                        <option key={value} value={value}>
                          {label}
                        </option>
                      ))}
                    </NativeSelect.Field>
                    <NativeSelect.Indicator />
                  </NativeSelect.Root>
                  <Field.ErrorText>{errores.estado}</Field.ErrorText>
                </Field.Root>
                <Field.Root invalid={!!errores.fecha_inicio}>
                  <Field.Label>Inicio</Field.Label>
                  <FechaInput value={valores.fecha_inicio} onChange={(v) => cambiar("fecha_inicio", v)} />
                  <Field.ErrorText>{errores.fecha_inicio}</Field.ErrorText>
                </Field.Root>
                <Field.Root invalid={!!errores.fecha_fin}>
                  <Field.Label>Fin</Field.Label>
                  <FechaInput value={valores.fecha_fin} onChange={(v) => cambiar("fecha_fin", v)} />
                  <Field.ErrorText>{errores.fecha_fin}</Field.ErrorText>
                </Field.Root>
                <Field.Root>
                  <Field.Label>Observaciones</Field.Label>
                  <Textarea rows={3} value={valores.observaciones} onChange={(e) => cambiar("observaciones", e.target.value)} />
                </Field.Root>
              </Dialog.Body>
              <Dialog.Footer>
                <Button variant="ghost" onClick={onCerrar} disabled={guardando}>
                  Cancelar
                </Button>
                <Button type="submit" colorPalette="brand" loading={guardando} loadingText="Guardando…">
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
