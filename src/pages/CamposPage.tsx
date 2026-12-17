import { ConfirmacionDialog } from "@/components/ui/ConfirmacionDialog";
import "@/components/ui/gestion.css";
import { Button, Dialog, IconButton, Input, Portal } from "@chakra-ui/react";
import {
  IconHome,
  IconPencil,
  IconPlus,
  IconTrash,
  IconX,
} from "@tabler/icons-react";
import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { toast } from "react-toastify";
import {
  getJson,
  patchJson,
  postJson,
  deleteRequest,
} from "@/services/httpClient";
import { getAccessToken } from "@/features/auth";
import {
  CLAVE_CAMPO_ACTIVO,
  cambiarCampo,
  type Campo as CampoBase,
  useCampoActivo,
} from "@/features/campo/contexto";

// El campo principal guarda los datos de su propietario: no se elimina.
type Campo = CampoBase & { propietario_id: number; productor_id: number };
type Rol = "PROPIETARIO" | "COLABORADOR" | "INVITACION_PENDIENTE";
type Persona = {
  usuario_id: number;
  nombre: string;
  email: string;
  rol: Rol;
  id?: number; // membresía, para quitar el acceso
  invitacion_id?: number; // invitación pendiente, para cancelarla
};
type Quitar = { campo: Campo; persona: Persona };

const ROLES: Record<Rol, string> = {
  PROPIETARIO: "Propietario",
  COLABORADOR: "Colaborador",
  INVITACION_PENDIENTE: "Invitación pendiente",
};

/** Campos y colaboradores (sección de Configuración). Cambiar de campo se hace
 * desde el menú de la cuenta; acá se renombran y se administran los accesos.
 * Los cambios de nombre o de acceso recargan la página para que el menú y el
 * encabezado muestren lo nuevo. */
export function CamposPage() {
  const [campos, setCampos] = useState<Campo[]>([]);
  const [personas, setPersonas] = useState<Record<number, Persona[]>>({});
  const { invitaciones, responderInvitacion } = useCampoActivo();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [revision, setRevision] = useState(0);
  const [aQuitar, setAQuitar] = useState<Quitar | null>(null);
  const [editando, setEditando] = useState<number | null>(null);
  const [creando, setCreando] = useState(false);
  const [aEliminar, setAEliminar] = useState<Campo | null>(null);

  useEffect(() => {
    let cancel = false;
    const token = getAccessToken();
    getJson<Campo[]>("/campos", token)
      .then(async (lista) => {
        const filas = await Promise.all(
          lista.map((c) =>
            getJson<Persona[]>(`/campos/${c.id}/miembros`, token),
          ),
        );
        if (cancel) return;
        setCampos(lista);
        setPersonas(Object.fromEntries(lista.map((c, i) => [c.id, filas[i]])));
      })
      .catch(() => {
        if (!cancel) setError("No se pudieron cargar los campos.");
      });
    return () => {
      cancel = true;
    };
  }, [revision]);

  const actuar = async (fn: () => Promise<unknown>, recargar = false) => {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      await fn();
      if (recargar) window.location.reload();
      else setRevision((v) => v + 1);
    } catch (e) {
      setError(e instanceof Error ? e.message : "No se pudo guardar");
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="gestion-page">
      <div className="section-header">
        <h1>Campos y colaboradores</h1>
      </div>
      <p className="gestion-page__intro">
        Los colaboradores consultan y gestionan el rodeo del campo. Solo el
        propietario cambia el nombre y administra los accesos. Para cambiar de
        campo, usá el menú de tu cuenta.
      </p>
      {error && (
        <p role="alert" className="status-message error">
          {error}
        </p>
      )}

      {invitaciones.map((inv) => (
        <article className="gestion-card" key={inv.id}>
          <h2>Invitación a {inv.campo}</h2>
          <p className="gestion-card__meta">
            {inv.invitado_por} te invitó a colaborar en este campo.
          </p>
          <div className="gestion-actions">
            <Button
              colorPalette="brand"
              type="button"
              disabled={busy}
              onClick={() =>
                void actuar(() => responderInvitacion(inv.id, "aceptar"))
              }
            >
              Aceptar
            </Button>
            <Button
              colorPalette="brand"
              variant="outline"
              type="button"
              disabled={busy}
              onClick={() =>
                void actuar(() => responderInvitacion(inv.id, "rechazar"))
              }
            >
              Rechazar
            </Button>
          </div>
        </article>
      ))}

      <article className="gestion-card">
        <div className="gestion-card__header">
          <h2>Tus campos</h2>
          <Button
            colorPalette="brand"
            size="sm"
            rounded="full"
            onClick={() => setCreando(true)}
          >
            <IconPlus size={18} stroke={2} />
            Agregar campo
          </Button>
        </div>
        <ul className="campos-lista">
          {campos.map((campo) => {
            const cantidad = (personas[campo.id] ?? []).filter(
              (p) => p.rol !== "PROPIETARIO",
            ).length;
            const abierto = editando === campo.id;
            const principal =
              campo.es_propietario &&
              campo.productor_id === campo.propietario_id;
            return (
              <li key={campo.id}>
                <div className="campos-lista__fila">
                  {abierto && campo.es_propietario ? (
                    <RenombrarCampo campo={campo} busy={busy} actuar={actuar} />
                  ) : (
                    <span className="campos-lista__texto">
                      <strong>
                        <span>{campo.nombre}</span>
                        {principal && (
                          <IconHome
                            size={16}
                            stroke={1.75}
                            aria-label="Campo principal"
                          >
                            <title>
                              Campo principal: guarda los datos de tu cuenta y
                              no se puede eliminar
                            </title>
                          </IconHome>
                        )}
                      </strong>
                      <span>
                        {campo.es_propietario
                          ? "Tu campo"
                          : "Compartido con vos"}
                        {" · "}
                        {cantidad === 1
                          ? "1 colaborador"
                          : `${cantidad} colaboradores`}
                      </span>
                    </span>
                  )}
                  <IconButton
                    aria-label={`Editar ${campo.nombre}`}
                    title={
                      campo.es_propietario ? "Editar" : "Ver colaboradores"
                    }
                    aria-expanded={abierto}
                    variant={abierto ? "subtle" : "ghost"}
                    size="sm"
                    onClick={() => setEditando(abierto ? null : campo.id)}
                  >
                    <IconPencil size={18} stroke={1.75} />
                  </IconButton>
                  {campo.es_propietario && !principal && (
                    <IconButton
                      aria-label={`Eliminar ${campo.nombre}`}
                      title="Eliminar"
                      variant="ghost"
                      colorPalette="red"
                      size="sm"
                      disabled={busy}
                      onClick={() => setAEliminar(campo)}
                    >
                      <IconTrash size={18} stroke={1.75} />
                    </IconButton>
                  )}
                </div>
                {abierto && (
                  <div className="campos-lista__detalle">
                    <EditarCampo
                      campo={campo}
                      personas={personas[campo.id] ?? []}
                      busy={busy}
                      actuar={actuar}
                      onQuitar={(persona) => setAQuitar({ campo, persona })}
                    />
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      </article>

      {creando && (
        <Ventana titulo="Nuevo campo" onClose={() => setCreando(false)}>
          <NuevoCampo busy={busy} actuar={actuar} />
        </Ventana>
      )}

      <ConfirmacionDialog
        open={aEliminar !== null}
        titulo="Eliminar campo"
        confirmar="Eliminar campo"
        peligro
        pendiente={busy}
        onClose={() => setAEliminar(null)}
        onConfirm={() => {
          if (!aEliminar) return;
          const id = aEliminar.id;
          void actuar(async () => {
            await deleteRequest(`/campos/${id}`, getAccessToken());
            if (sessionStorage.getItem(CLAVE_CAMPO_ACTIVO) === String(id))
              sessionStorage.removeItem(CLAVE_CAMPO_ACTIVO);
            setAEliminar(null);
          }, true);
        }}
      >
        <p>
          {aEliminar?.nombre} se elimina junto con sus colaboradores e
          invitaciones. Solo se puede eliminar un campo sin animales, lotes ni
          servicios.
        </p>
      </ConfirmacionDialog>

      <ConfirmacionDialog
        open={aQuitar !== null}
        titulo={
          aQuitar?.persona.invitacion_id
            ? "Cancelar invitación"
            : "Quitar acceso al campo"
        }
        confirmar={
          aQuitar?.persona.invitacion_id
            ? "Cancelar invitación"
            : "Quitar acceso"
        }
        peligro
        pendiente={busy}
        onClose={() => setAQuitar(null)}
        onConfirm={() => {
          if (!aQuitar) return;
          const { campo, persona } = aQuitar;
          const ruta = persona.invitacion_id
            ? `/campos/${campo.id}/invitaciones/${persona.invitacion_id}`
            : `/campos/${campo.id}/miembros/${persona.id}`;
          void actuar(async () => {
            await deleteRequest(ruta, getAccessToken());
            setAQuitar(null);
          });
        }}
      >
        <p>
          {aQuitar?.persona.invitacion_id
            ? `La invitación a ${aQuitar.persona.nombre} deja de valer.`
            : `${aQuitar?.persona.nombre} dejará de tener acceso a ${aQuitar?.campo.nombre}.`}
        </p>
      </ConfirmacionDialog>
    </section>
  );
}

/** Ventana para editar o crear un campo. */
function Ventana({
  titulo,
  onClose,
  children,
}: {
  titulo: string;
  onClose: () => void;
  children: ReactNode;
}) {
  return (
    <Dialog.Root open onOpenChange={(e) => !e.open && onClose()}>
      <Portal>
        <Dialog.Backdrop className="sesion-edit__backdrop" />
        <Dialog.Positioner>
          <Dialog.Content className="sesion-edit__dialog campos-dialog">
            <Dialog.Header>
              <Dialog.Title>{titulo}</Dialog.Title>
              <Dialog.CloseTrigger asChild>
                <IconButton aria-label="Cerrar" variant="ghost" size="sm">
                  <IconX size={18} />
                </IconButton>
              </Dialog.CloseTrigger>
            </Dialog.Header>
            <Dialog.Body>{children}</Dialog.Body>
          </Dialog.Content>
        </Dialog.Positioner>
      </Portal>
    </Dialog.Root>
  );
}

/** Nombre del campo editable en la misma fila del listado. */
function RenombrarCampo({
  campo,
  busy,
  actuar,
}: {
  campo: Campo;
  busy: boolean;
  actuar: (fn: () => Promise<unknown>, recargar?: boolean) => Promise<void>;
}) {
  const [nombre, setNombre] = useState(campo.nombre);
  const renombrar = (e: FormEvent) => {
    e.preventDefault();
    void actuar(
      () => patchJson(`/campos/${campo.id}`, { nombre }, getAccessToken()),
      true,
    );
  };
  return (
    <form className="campos-inline" onSubmit={renombrar}>
      <Input
        aria-label="Nombre del campo"
        required
        maxLength={120}
        value={nombre}
        onChange={(e) => setNombre(e.target.value)}
      />
      <Button
        colorPalette="brand"
        type="submit"
        disabled={busy || !nombre.trim() || nombre.trim() === campo.nombre}
      >
        Guardar
      </Button>
    </form>
  );
}

/** Colaboradores del campo; al final de la lista, la invitación a uno nuevo. */
function EditarCampo({
  campo,
  personas,
  busy,
  actuar,
  onQuitar,
}: {
  campo: Campo;
  personas: Persona[];
  busy: boolean;
  actuar: (fn: () => Promise<unknown>, recargar?: boolean) => Promise<void>;
  onQuitar: (persona: Persona) => void;
}) {
  const [email, setEmail] = useState("");

  const invitar = (e: FormEvent) => {
    e.preventDefault();
    void actuar(async () => {
      const r = await postJson<{ correo_enviado: boolean }, { email: string }>(
        `/campos/${campo.id}/miembros`,
        { email },
        getAccessToken(),
      );
      toast[r.correo_enviado ? "success" : "warning"](
        r.correo_enviado
          ? `Le mandamos la invitación a ${email}.`
          : `La invitación quedó creada, pero no se pudo mandar el correo. ${email} la ve al entrar a Configuración.`,
      );
      setEmail("");
    });
  };

  return (
    <>
      <h3 className="campos-colaboradores__titulo">Colaboradores</h3>
      <ul className="campos-colaboradores">
        {personas.map((p) => (
          <li key={`${p.rol}-${p.usuario_id}`}>
            <span className="campos-colaboradores__persona">
              <strong>{p.nombre}</strong> {p.email}
            </span>
            <span className="campos-colaboradores__rol">{ROLES[p.rol]}</span>
            {campo.es_propietario && p.rol !== "PROPIETARIO" && (
              <Button
                colorPalette="red"
                variant="ghost"
                size="sm"
                type="button"
                disabled={busy}
                onClick={() => onQuitar(p)}
              >
                {p.invitacion_id ? "Cancelar invitación" : "Quitar acceso"}
              </Button>
            )}
          </li>
        ))}
        {campo.es_propietario && (
          <li>
            <form className="campos-inline" onSubmit={invitar}>
              <Input
                type="email"
                required
                aria-label="Email del colaborador"
                placeholder="Invitar por email (cuenta de VACCA)"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
              <Button colorPalette="brand" type="submit" disabled={busy}>
                Invitar
              </Button>
            </form>
          </li>
        )}
      </ul>
    </>
  );
}

/** Un campo nuevo arranca vacío; al crearlo se pasa a trabajar en él. */
function NuevoCampo({
  busy,
  actuar,
}: {
  busy: boolean;
  actuar: (fn: () => Promise<unknown>) => Promise<void>;
}) {
  const [nombre, setNombre] = useState("");
  const crear = (e: FormEvent) => {
    e.preventDefault();
    void actuar(async () => {
      const campo = await postJson<Campo, { nombre: string }>(
        "/campos",
        { nombre },
        getAccessToken(),
      );
      cambiarCampo(campo.id);
    });
  };
  return (
    <>
      <p className="gestion-card__meta">
        Cada campo tiene su propio rodeo, lotes, servicios, ciclos y
        colaboradores.
      </p>
      <form className="gestion-form" onSubmit={crear}>
        <label>
          Nombre del campo
          <Input
            required
            maxLength={120}
            value={nombre}
            onChange={(e) => setNombre(e.target.value)}
          />
        </label>
        <Button
          colorPalette="brand"
          type="submit"
          disabled={busy || !nombre.trim()}
        >
          Crear campo
        </Button>
      </form>
    </>
  );
}
