import "./campo.css";
import { useEffect, useState, type ReactNode } from "react";
import { toast } from "react-toastify";
import { Menu, Portal } from "@chakra-ui/react";
import { IconCheck, IconFence, IconSelector } from "@tabler/icons-react";
import { getAccessToken } from "@/features/auth";
import { getJson, postJson } from "@/services/httpClient";
import {
  CLAVE_CAMPO_ACTIVO,
  CampoContext,
  cambiarCampo,
  cargarCampos,
  useCampoActivo,
  type Campo,
  type Invitacion,
} from "./contexto";

/** Todo pasa dentro de un campo. Antes de mostrar las pantallas se fija el campo
 * activo: el guardado en la pestaña si sigue disponible y, si no, el propio. */
export function CampoActivoProvider({ children }: { children: ReactNode }) {
  const [campos, setCampos] = useState<Campo[] | null>(null);
  const [invitaciones, setInvitaciones] = useState<Invitacion[]>([]);

  useEffect(() => {
    let cancelled = false;
    cargarCampos()
      .then((lista) => {
        if (cancelled) return;
        const guardado = Number(sessionStorage.getItem(CLAVE_CAMPO_ACTIVO));
        if (lista.length && !lista.some((c) => c.id === guardado))
          sessionStorage.setItem(CLAVE_CAMPO_ACTIVO, String(lista[0].id));
        setCampos(lista);
      })
      .catch(() => {
        // Sin la lista la aplicación sigue funcionando; solo falta el nombre arriba.
        if (!cancelled) setCampos([]);
      });
    // Invitaciones a otros campos: se avisan en el menú de la cuenta.
    // ponytail: se consultan al cargar la app; sondear si hace falta verlas en vivo.
    getJson<Invitacion[]>("/campos/invitaciones", getAccessToken())
      .then((lista) => !cancelled && setInvitaciones(lista))
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  const responderInvitacion = async (
    id: number,
    respuesta: "aceptar" | "rechazar",
  ) => {
    try {
      await postJson(
        `/campos/invitaciones/${id}/${respuesta}`,
        undefined,
        getAccessToken(),
      );
    } catch {
      toast.error("No se pudo responder la invitación.");
      return;
    }
    // Al aceptar se recarga para que el campo nuevo aparezca en el menú.
    if (respuesta === "aceptar") window.location.reload();
    else setInvitaciones((lista) => lista.filter((i) => i.id !== id));
  };

  if (campos === null) return null;
  const activo =
    campos.find(
      (c) => c.id === Number(sessionStorage.getItem(CLAVE_CAMPO_ACTIVO)),
    ) ?? null;
  return (
    <CampoContext.Provider
      value={{ campos, activo, invitaciones, responderInvitacion }}
    >
      {children}
    </CampoContext.Provider>
  );
}

/** Campo en el que se está trabajando: también el switcher para cambiar de campo. */
export function CampoActual() {
  const { campos, activo } = useCampoActivo();
  if (!activo) return null;
  return (
    <Menu.Root positioning={{ placement: "bottom-start" }}>
      <Menu.Trigger asChild>
        <button
          type="button"
          className="campo-actual"
          title={`Campo: ${activo.nombre}`}
        >
          <span className="campo-actual__nombre">{activo.nombre}</span>
          <IconSelector className="campo-actual__caret" size={18} stroke={1.75} />
        </button>
      </Menu.Trigger>
      <Portal>
        <Menu.Positioner>
          <Menu.Content className="campo-switcher__menu">
            <div className="campo-switcher__lista">
              {campos.map((campo) => (
                <Menu.Item
                  key={campo.id}
                  value={`campo-${campo.id}`}
                  aria-current={campo.id === activo.id ? "true" : undefined}
                  onSelect={() => campo.id !== activo.id && cambiarCampo(campo.id)}
                >
                  <IconFence stroke={1.5} size={18} />
                  <span className="campo-switcher__nombre">{campo.nombre}</span>
                  {campo.id === activo.id && (
                    <IconCheck stroke={2} size={16} aria-label="Campo actual" />
                  )}
                </Menu.Item>
              ))}
            </div>
          </Menu.Content>
        </Menu.Positioner>
      </Portal>
    </Menu.Root>
  );
}
