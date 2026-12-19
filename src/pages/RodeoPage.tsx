import { useEffect } from "react";
import { NavLink, Outlet, useSearchParams } from "react-router-dom";
import { usePageState } from "@/hooks/usePageState";
import { useMapaLotes } from "@/features/mapa/hooks/useMapaLotes";
import { useRecomendaciones } from "@/features/mapa/hooks/useRecomendaciones";
import type { RodeoContexto } from "@/features/rodeo/contexto";
import "@/features/rodeo/rodeo.css";

const TABS = [
  { to: "/rodeo", label: "Animales", end: true },
  { to: "/rodeo/mapa", label: "Mapa", end: false },
];

/** Shell de Rodeo: trae los datos que comparten las dos pestañas (lotes del
 * mapa y recomendaciones de movimiento) y arma la navegación entre ellas, con
 * la misma estrategia de pestañas-con-ruta que usa Ciclo reproductivo. */
export function RodeoPage() {
  const { features, refetch: refetchLotes } = useMapaLotes();
  const {
    movimientos,
    loading: cargandoRecomendaciones,
    refetch: refetchRecomendaciones,
  } = useRecomendaciones();

  const [, setLoteSeleccionadoId] = usePageState<number | null>(
    "rodeo.lote",
    null,
  );

  // /rodeo?lote=N (por ejemplo, desde el historial) abre ese lote.
  const [params, setParams] = useSearchParams();
  const loteDelLink = params.get("lote");
  useEffect(() => {
    if (!loteDelLink) return;
    setLoteSeleccionadoId(Number(loteDelLink));
    setParams(
      (actual) => {
        actual.delete("lote");
        return actual;
      },
      { replace: true },
    );
  }, [loteDelLink, setLoteSeleccionadoId, setParams]);

  const contexto: RodeoContexto = {
    features,
    refetchLotes,
    movimientos,
    cargandoRecomendaciones,
    refetchRecomendaciones,
  };

  return (
    <div className="rodeo-shell">
      <nav className="rodeo-tabs" aria-label="Secciones de Rodeo">
        {TABS.map(({ to, label, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            className="rodeo-tabs__item"
          >
            {label}
          </NavLink>
        ))}
      </nav>
      <div className="rodeo-shell__outlet">
        <Outlet context={contexto} />
      </div>
    </div>
  );
}
