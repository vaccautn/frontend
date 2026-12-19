import { useCallback, useEffect, useState } from "react";
import { NavLink, Outlet, useNavigate, useSearchParams } from "react-router-dom";
import { Button } from "@chakra-ui/react";
import { IconStack2 } from "@tabler/icons-react";
import { usePageState } from "@/hooks/usePageState";
import { useMapaLotes } from "@/features/mapa/hooks/useMapaLotes";
import { useRecomendaciones } from "@/features/mapa/hooks/useRecomendaciones";
import { AgregarAnimalBotones } from "@/features/animales/components/AgregarAnimalBotones";
import { LotesDrawer } from "@/features/lotes/components/LotesDrawer";
import { getLotes } from "@/features/lotes/services/lotesService";
import type { LoteOption } from "@/features/lotes/types";
import type { RodeoContexto } from "@/features/rodeo/contexto";
import "@/features/rodeo/rodeo.css";

const TABS = [
  { to: "/rodeo", label: "Animales", end: true },
  { to: "/rodeo/mapa", label: "Lotes", end: false },
];

/** Shell de Rodeo: trae los datos que comparten las dos pestañas (lotes del
 * mapa y recomendaciones de movimiento) y arma la navegación entre ellas, con
 * la misma estrategia de pestañas-con-ruta que usa Ciclo reproductivo. */
export function RodeoPage() {
  const navigate = useNavigate();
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

  // Lista simple de lotes (para selects/filtros) y el drawer para crearlos:
  // "Crear lote" vive acá, en el header, no en el dashboard de Animales.
  const [isLotesDrawerOpen, setIsLotesDrawerOpen] = useState(false);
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
      <LotesDrawer
        open={isLotesDrawerOpen}
        onClose={() => setIsLotesDrawerOpen(false)}
        lotes={lotesOptions}
        features={features}
        onChanged={() => {
          fetchLotesOptions();
          refetchLotes();
        }}
      />
      <div className="rodeo-shell__header">
        <h1>Gestión de animales</h1>
        <div className="rodeo-shell__header-acciones">
          <Button
            variant="outline"
            borderRadius="full"
            onClick={() => setIsLotesDrawerOpen(true)}
          >
            <IconStack2 size={18} stroke={1.75} />
            Crear lote
          </Button>
          <AgregarAnimalBotones
            onAgregar={() => navigate("/rodeo/nuevo")}
            onImportar={() => navigate("/rodeo/importar")}
          />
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
