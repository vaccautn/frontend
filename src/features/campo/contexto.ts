import { createContext, useContext } from "react";
import { getAccessToken } from "@/features/auth";
import { ApiError, getJson } from "@/services/httpClient";

export type Campo = { id: number; nombre: string; es_propietario: boolean };

// El httpClient manda este id como X-Campo-ID en cada pedido.
export const CLAVE_CAMPO_ACTIVO = "vacca.campoActivo";

/** Invitación recibida para colaborar en un campo, sin responder. */
export type Invitacion = { id: number; campo: string; invitado_por: string };

export const CampoContext = createContext<{
  campos: Campo[];
  activo: Campo | null;
  invitaciones: Invitacion[];
  responderInvitacion: (
    id: number,
    respuesta: "aceptar" | "rechazar",
  ) => Promise<void>;
}>({
  campos: [],
  activo: null,
  invitaciones: [],
  responderInvitacion: async () => {},
});

export const useCampoActivo = () => useContext(CampoContext);

export function cargarCampos(): Promise<Campo[]> {
  return getJson<Campo[]>("/campos", getAccessToken()).catch((error) => {
    // Un campo guardado al que ya no se tiene acceso: se olvida y se vuelve a pedir.
    if (
      error instanceof ApiError &&
      error.status === 403 &&
      sessionStorage.getItem(CLAVE_CAMPO_ACTIVO)
    ) {
      sessionStorage.removeItem(CLAVE_CAMPO_ACTIVO);
      return cargarCampos();
    }
    throw error;
  });
}

export function cambiarCampo(id: number) {
  sessionStorage.setItem(CLAVE_CAMPO_ACTIVO, String(id));
  // Recarga completa: ningún dato del campo anterior queda en pantalla.
  window.location.assign("/inicio");
}
