import { useState } from "react";
import { NavLink, useLocation, useNavigate } from "react-router-dom";
import {
  Avatar,
  Dialog,
  IconButton,
  Menu,
  Portal,
  Tooltip,
} from "@chakra-ui/react";
import {
  IconAlertTriangle,
  IconCalendarEvent,
  IconCheck,
  IconFence,
  IconHistory,
  IconHome,
  IconMenu2,
  IconSelector,
  IconSettings,
  IconLogout,
  IconMail,
  IconTimelineEvent,
} from "@tabler/icons-react";
import { getStoredUser, useAuth } from "@/features/auth";
import { cambiarCampo, useCampoActivo } from "@/features/campo/contexto";
import { AvisoServicio } from "@/features/ciclo/components/AvisoServicio";
import { rutaDefinirServicio, type AvisoServicio as Aviso } from "@/features/ciclo/types";
import { VaccaIsotipo } from "@/components/ui/VaccaIsotipo";
import { VacaIcon } from "@/utils/icons";

/** "PRODUCTOR" → "Productor". */
const formatRol = (rol: string) =>
  rol.charAt(0).toUpperCase() + rol.slice(1).toLowerCase();

// A Inicio también se llega con el logo de arriba. Sesiones y servicios se
// recorren desde el ciclo reproductivo; Campo, Historial y Configuración están
// en el menú de la cuenta.
const navItems = [
  {
    label: "Inicio",
    to: "/inicio",
    icon: <IconHome size={20} stroke={1.5} />,
  },
  {
    label: "Rodeo",
    to: "/rodeo",
    icon: <VacaIcon size={20} />,
  },
  {
    label: "Ciclo reproductivo",
    to: "/ciclo",
    icon: <IconTimelineEvent size={20} stroke={1.5} />,
    // Las pantallas de sesiones y servicios cuelgan del ciclo.
    tambien: ["/sesiones", "/servicios"],
  },
];

type SidebarProps = {
  /** Falta definir el servicio: aviso al pie, arriba del usuario. */
  aviso?: Aviso | null;
  /** false mientras la advertencia (no la urgente) está oculta hasta mañana. */
  mostrarAviso?: boolean;
  onCerrarAviso?: () => void;
  isOpen: boolean;
  onToggle: () => void;
};

function getInitials(nombre: string, apellido: string) {
  return `${nombre.charAt(0)}${apellido.charAt(0)}`.toUpperCase();
}

export function Sidebar({
  aviso = null,
  mostrarAviso = false,
  onCerrarAviso,
  isOpen,
  onToggle,
}: SidebarProps) {
  const cicloConAviso =
    aviso?.nivel === "ADVERTENCIA" || aviso?.nivel === "URGENTE";
  const user = getStoredUser();
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { campos, activo, invitaciones, responderInvitacion } =
    useCampoActivo();
  const [respondiendo, setRespondiendo] = useState(false);
  const { logout } = useAuth();
  const [isLogoutConfirmOpen, setIsLogoutConfirmOpen] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const toggleLabel = isOpen
    ? "Contraer menú lateral"
    : "Expandir menú lateral";

  const handleConfirmLogout = async () => {
    setIsLoggingOut(true);
    try {
      await logout();
    } finally {
      setIsLoggingOut(false);
      setIsLogoutConfirmOpen(false);
    }
  };

  return (
    <aside
      className={`sidebar${isOpen ? "" : " sidebar--collapsed"}`}
      aria-label="Navegación principal"
    >
      <div className="sidebar__top">
        <NavLink
          to="/inicio"
          className="sidebar__brand"
          aria-label="Vacca, ir al inicio"
          title="Inicio"
        >
          <VaccaIsotipo size={32} conContorno />
          {isOpen && (
            <span className="sidebar__brand-texto">
              <span className="vacca-wordmark">vacca</span>
              <span className="sidebar__brand-lema">Gestión bovina</span>
            </span>
          )}
        </NavLink>
        <IconButton
          aria-label={toggleLabel}
          title={toggleLabel}
          variant="ghost"
          size="md"
          className="sidebar__toggle"
          onClick={onToggle}
        >
          <IconMenu2 size={24} stroke={1.75} />
        </IconButton>
      </div>

      <nav className="sidebar__nav">
        {navItems.map(({ label, to, icon, tambien = [] }) => {
          const isActive = [to, ...tambien].some(
            (ruta) => pathname === ruta || pathname.startsWith(`${ruta}/`),
          );
          const conAviso = to === "/ciclo" && cicloConAviso;
          return (
            <Tooltip.Root
              key={to}
              disabled={isOpen}
              openDelay={100}
              positioning={{ placement: "right" }}
            >
              <Tooltip.Trigger asChild>
                <NavLink
                  to={to}
                  className={`sidebar__link${isActive ? " sidebar__link--active" : ""}`}
                >
                  <span className="sidebar__icon">
                    {icon}
                    {conAviso && (
                      <span
                        className="sidebar__aviso"
                        aria-label="Falta definir el servicio"
                      />
                    )}
                  </span>
                  {isOpen && label}
                </NavLink>
              </Tooltip.Trigger>
              <Portal>
                <Tooltip.Positioner>
                  <Tooltip.Content className="sidebar__tooltip">
                    {label}
                  </Tooltip.Content>
                </Tooltip.Positioner>
              </Portal>
            </Tooltip.Root>
          );
        })}
      </nav>

      {user && mostrarAviso && aviso && (
        <div className="sidebar__aviso-wrap">
          {/* Falta definir el servicio: abierta, la tarjeta completa; colapsada,
              un ícono lleva directo a definirlo. */}
          {isOpen ? (
            <AvisoServicio
              aviso={aviso}
              variante="sidebar"
              onCerrar={aviso.nivel === "URGENTE" ? undefined : onCerrarAviso}
            />
          ) : (
            <NavLink
              to={rutaDefinirServicio(aviso.ciclo_id)}
              className="sidebar__link"
              aria-label="Falta definir el servicio"
              title="Falta definir el servicio"
            >
              <span className="sidebar__icon">
                {aviso.nivel === "URGENTE" ? (
                  <IconAlertTriangle size={20} stroke={1.5} />
                ) : (
                  <IconCalendarEvent size={20} stroke={1.5} />
                )}
                <span className="sidebar__aviso" />
              </span>
            </NavLink>
          )}
        </div>
      )}

      {user && (
        <div className="sidebar__footer">
          {/* Invitaciones a campos: abierta, se responden acá; colapsada, un
              aviso lleva a Configuración, donde están las mismas tarjetas. */}
          {isOpen
            ? invitaciones.map((inv) => (
                <div className="sidebar__invitacion" key={inv.id}>
                  <p>
                    <strong>{inv.invitado_por}</strong> te invitó a{" "}
                    <strong>{inv.campo}</strong>
                  </p>
                  <div>
                    <button
                      type="button"
                      className="sidebar__invitacion-aceptar"
                      disabled={respondiendo}
                      onClick={() => {
                        setRespondiendo(true);
                        void responderInvitacion(inv.id, "aceptar").finally(
                          () => setRespondiendo(false),
                        );
                      }}
                    >
                      Aceptar
                    </button>
                    <button
                      type="button"
                      disabled={respondiendo}
                      onClick={() => {
                        setRespondiendo(true);
                        void responderInvitacion(inv.id, "rechazar").finally(
                          () => setRespondiendo(false),
                        );
                      }}
                    >
                      Rechazar
                    </button>
                  </div>
                </div>
              ))
            : invitaciones.length > 0 && (
                <NavLink
                  to="/configuracion?seccion=campos"
                  className="sidebar__link"
                  aria-label="Tenés invitaciones a campos"
                  title="Tenés invitaciones a campos"
                >
                  <span className="sidebar__icon">
                    <IconMail size={20} stroke={1.5} />
                    <span className="sidebar__aviso" />
                  </span>
                </NavLink>
              )}
          <Menu.Root
            positioning={{
              // Abierta: el menú sube y toma el ancho del botón. Colapsada: sale
              // hacia la derecha, alineado con el avatar.
              placement: isOpen ? "top" : "right-end",
              sameWidth: isOpen,
              gutter: 8,
            }}
          >
            <Menu.Trigger asChild>
              <button
                type="button"
                className="sidebar__user"
                aria-label={`Cuenta de ${user.nombre} ${user.apellido}`}
                title={isOpen ? undefined : `${user.nombre} ${user.apellido}`}
              >
                <span className="sidebar__icon">
                  <Avatar.Root
                    size="sm"
                    variant="solid"
                    colorPalette="brand"
                    className="sidebar__avatar"
                  >
                    <Avatar.Fallback>
                      {getInitials(user.nombre, user.apellido)}
                    </Avatar.Fallback>
                  </Avatar.Root>
                </span>
                {isOpen && (
                  <>
                    <div className="sidebar__user-info">
                      <span className="sidebar__user-name">
                        {user.nombre} {user.apellido}
                      </span>
                      <span className="sidebar__user-role">
                        {formatRol(user.rol)}
                      </span>
                    </div>
                    <IconSelector
                      className="sidebar__user-caret"
                      size={16}
                      stroke={1.75}
                    />
                  </>
                )}
              </button>
            </Menu.Trigger>
            <Portal>
              <Menu.Positioner>
                <Menu.Content className="sidebar__user-menu">
                  {/* <Menu.Item
                    value="editar-perfil"
                    onSelect={() => {
                      // TODO: sin funcionalidad todavía, no existe la página de perfil.
                    }}>
                    <IconUserEdit stroke={1.5} size={18} />
                    Editar perfil
                  </Menu.Item> */}
                  <Menu.ItemGroup>
                    <Menu.ItemGroupLabel className="sidebar__user-menu-label">
                      Campo
                    </Menu.ItemGroupLabel>
                    <div className="sidebar__user-menu-campos">
                      {campos.map((campo) => (
                        <Menu.Item
                          key={campo.id}
                          value={`campo-${campo.id}`}
                          aria-current={
                            campo.id === activo?.id ? "true" : undefined
                          }
                          onSelect={() =>
                            campo.id !== activo?.id && cambiarCampo(campo.id)
                          }
                        >
                          <IconFence stroke={1.5} size={18} />
                          <span className="sidebar__user-menu-campo">
                            {campo.nombre}
                          </span>
                          {campo.id === activo?.id && (
                            <IconCheck
                              stroke={2}
                              size={16}
                              aria-label="Campo actual"
                            />
                          )}
                        </Menu.Item>
                      ))}
                    </div>
                  </Menu.ItemGroup>
                  <Menu.Separator />
                  <Menu.Item
                    value="historial"
                    onSelect={() => navigate("/historial")}
                  >
                    <IconHistory stroke={1.5} size={18} />
                    Historial
                  </Menu.Item>
                  <Menu.Item
                    value="configuracion"
                    onSelect={() => navigate("/configuracion")}
                  >
                    <IconSettings stroke={1.5} size={18} />
                    Configuración
                  </Menu.Item>
                  <Menu.Separator />
                  <Menu.Item
                    value="cerrar-sesion"
                    className="sidebar__user-menu-item--danger"
                    onSelect={() => setIsLogoutConfirmOpen(true)}
                  >
                    <IconLogout stroke={1.5} size={18} />
                    Cerrar sesión
                  </Menu.Item>
                </Menu.Content>
              </Menu.Positioner>
            </Portal>
          </Menu.Root>
        </div>
      )}

      <Dialog.Root
        open={isLogoutConfirmOpen}
        onOpenChange={(details) => setIsLogoutConfirmOpen(details.open)}
        role="alertdialog"
      >
        <Portal>
          <Dialog.Backdrop className="logout-confirm__backdrop" />
          <Dialog.Positioner>
            <Dialog.Content className="logout-confirm">
              <Dialog.Header>
                <Dialog.Title>Cerrar sesión</Dialog.Title>
              </Dialog.Header>
              <Dialog.Body>
                <p>¿Estás seguro de que querés cerrar sesión?</p>
              </Dialog.Body>
              <Dialog.Footer className="logout-confirm__footer">
                <button
                  type="button"
                  className="logout-confirm__cancel"
                  onClick={() => setIsLogoutConfirmOpen(false)}
                  disabled={isLoggingOut}
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  className="logout-confirm__confirm"
                  onClick={handleConfirmLogout}
                  disabled={isLoggingOut}
                >
                  {isLoggingOut ? "Cerrando..." : "Cerrar sesión"}
                </button>
              </Dialog.Footer>
            </Dialog.Content>
          </Dialog.Positioner>
        </Portal>
      </Dialog.Root>
    </aside>
  );
}
