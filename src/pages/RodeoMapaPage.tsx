import { NavLink, Outlet } from "react-router-dom";
import { useMapaLotes } from "@/features/mapa/hooks/useMapaLotes";
import { useRecomendaciones } from "@/features/mapa/hooks/useRecomendaciones";
import type { MapaPageContexto } from "@/features/mapa/contexto";
import "@/features/rodeo/rodeo.css";

const SUB_TABS = [
  { to: "/mapa", label: "Animales", end: true },
  { to: "/mapa/cultivos", label: "Cultivos", end: false },
];

/** Página "Mapa", de nivel superior (se accede desde el sidebar): trae los
 * datos que comparten sus sub-tabs (potreros del mapa y recomendaciones de
 * movimiento) y arma la navegación entre Animales y Cultivos, con la misma
 * estrategia de pestañas-con-ruta que usa RodeoPage para Potreros/Historial. */
export function RodeoMapaPage() {
  const { features, refetch: refetchLotes } = useMapaLotes();
  const {
    movimientos,
    loading: cargandoRecomendaciones,
    refetch: refetchRecomendaciones,
  } = useRecomendaciones();

  const contexto: MapaPageContexto = {
    features,
    refetchLotes,
    movimientos,
    cargandoRecomendaciones,
    refetchRecomendaciones,
  };

  return (
    <div className="rodeo-mapa-page">
      <div className="rodeo-shell__header">
        <h1>Mapa del campo</h1>
      </div>
      <nav className="rodeo-tabs" aria-label="Secciones del mapa">
        {SUB_TABS.map(({ to, label, end }) => (
          <NavLink key={to} to={to} end={end} className="rodeo-tabs__item">
            {label}
          </NavLink>
        ))}
      </nav>
      <div className="rodeo-mapa-page__outlet">
        <Outlet context={contexto} />
      </div>
    </div>
  );
}
