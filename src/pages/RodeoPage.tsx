import { useCallback, useEffect, useState } from "react";
import { NavLink, Outlet } from "react-router-dom";
import { Button } from "@chakra-ui/react";
import { IconStack2 } from "@tabler/icons-react";
import { useMapaLotes } from "@/features/mapa/hooks/useMapaLotes";
import { useRecomendaciones } from "@/features/mapa/hooks/useRecomendaciones";
import { CrearPotreroModal } from "@/features/lotes/components/CrearPotreroModal";
import { getLotes } from "@/features/lotes/services/lotesService";
import type { LoteOption } from "@/features/lotes/types";
import type { RodeoContexto } from "@/features/rodeo/contexto";
import "@/features/rodeo/rodeo.css";

const TABS = [
  { to: "/potreros", label: "Potreros", end: true },
  { to: "/potreros/historial", label: "Historial", end: false },
];

/** Shell de Rodeo: trae los datos que comparten las pestañas (potreros del
 * mapa y recomendaciones de movimiento) y arma la navegación entre ellas, con
 * la misma estrategia de pestañas-con-ruta que usa Ciclo reproductivo. */
export function RodeoPage() {
  const { features, refetch: refetchLotes } = useMapaLotes();
  const {
    movimientos,
    loading: cargandoRecomendaciones,
    refetch: refetchRecomendaciones,
  } = useRecomendaciones();

  // Lista simple de lotes, para selects/filtros de otras pestañas.
  const [lotesOptions, setLotesOptions] = useState<LoteOption[]>([]);
  const [loadingLotes, setLoadingLotes] = useState(true);
  const fetchLotesOptions = useCallback(() => {
    setLoadingLotes(true);
    getLotes()
      .then(setLotesOptions)
      .finally(() => setLoadingLotes(false));
  }, []);
  useEffect(() => {
    void Promise.resolve().then(fetchLotesOptions);
  }, [fetchLotesOptions]);

  // "Crear potrero" vive acá, en el header, no en la tabla de potreros.
  const [isCrearPotreroOpen, setIsCrearPotreroOpen] = useState(false);

  const contexto: RodeoContexto = {
    features,
    refetchLotes,
    movimientos,
    cargandoRecomendaciones,
    refetchRecomendaciones,
    lotesOptions,
    loadingLotes,
  };

  return (
    <div className="rodeo-shell">
      <CrearPotreroModal
        open={isCrearPotreroOpen}
        onClose={() => setIsCrearPotreroOpen(false)}
        features={features}
        onCreado={() => {
          fetchLotesOptions();
          refetchLotes();
        }}
      />
      <div className="rodeo-shell__header">
        <h1>Gestión de potreros</h1>
        <div className="rodeo-shell__header-acciones">
          <Button
            variant="outline"
            borderRadius="full"
            onClick={() => setIsCrearPotreroOpen(true)}
          >
            <IconStack2 size={18} stroke={1.75} />
            Crear potrero
          </Button>
        </div>
      </div>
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
