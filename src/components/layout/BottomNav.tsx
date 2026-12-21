import { NavLink } from "react-router-dom";
import { IconSearch, IconSettings, IconTimelineEvent } from "@tabler/icons-react";
import { useBuscadorAnimales } from "@/features/animales/components/buscadorAnimalesContexto";
import { VaccaIsotipo } from "@/components/ui/VaccaIsotipo";
import { VacaIcon } from "@/utils/icons";

const navItems = [
  {
    label: "Inicio",
    to: "/inicio",
    icon: <VaccaIsotipo size={22} variante="mono" />,
  },
  {
    label: "Potreros",
    to: "/potreros",
    icon: <VacaIcon size={22} />,
  },
  {
    label: "Ciclo",
    to: "/ciclo",
    icon: <IconTimelineEvent size={22} stroke={1.5} />,
  },
  {
    // Campo, historial y escala: todo lo que en escritorio está en el menú de la cuenta.
    label: "Ajustes",
    to: "/configuracion",
    icon: <IconSettings size={22} stroke={1.5} />,
  },
];

export function BottomNav({ cicloConAviso = false }: { cicloConAviso?: boolean }) {
  const { abrir: abrirBuscador } = useBuscadorAnimales();
  return (
    <nav className="bottom-nav" aria-label="Navegación principal">
      {navItems.map(({ label, to, icon }) => (
        <NavLink
          key={to}
          to={to}
          className={({ isActive }) =>
            `bottom-nav__link${isActive ? " bottom-nav__link--active" : ""}`
          }>
          <span className="bottom-nav__icon">
            {icon}
            {to === "/ciclo" && cicloConAviso && (
              <span className="sidebar__aviso" aria-label="Falta definir el servicio" />
            )}
          </span>
          {label}
        </NavLink>
      ))}
      <button
        type="button"
        className="bottom-nav__link"
        aria-label="Buscar animales por caravana o RFID"
        onClick={abrirBuscador}
      >
        <span className="bottom-nav__icon">
          <IconSearch size={22} stroke={1.5} />
        </span>
        Buscar
      </button>
    </nav>
  );
}
