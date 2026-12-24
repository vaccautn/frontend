import { useEffect, useState } from "react";
import { NavLink, Outlet, useNavigate, useParams } from "react-router-dom";
import { Button } from "@chakra-ui/react";
import { IconArrowLeft, IconPencil } from "@tabler/icons-react";
import "@/components/ui/gestion.css";
import { EsqueletoPagina } from "@/components/ui/EsqueletoPagina";
import { useBreadcrumb } from "@/components/layout/breadcrumbContexto";
import { useMapaLotes } from "@/features/mapa/hooks/useMapaLotes";
import { useAnimalesDashboard } from "@/features/animales/hooks/useAnimalesDashboard";
import { getLotes } from "@/features/lotes/services/lotesService";
import type { LoteOption } from "@/features/lotes/types";
import { EditarPotreroModal } from "@/features/lotes/components/EditarPotreroModal";
import type { PotreroDetalleContexto } from "@/features/lotes/contexto";
import { AgregarAnimalBotones } from "@/features/animales/components/AgregarAnimalBotones";
import "@/features/animales/components/animales.css";
import "@/features/rodeo/rodeo.css";
import "@/features/rodeo/components/DashboardCompleto/potrero-detalle.css";

/** Shell del detalle de un potrero puntual: su nombre (editable), el botón
 * para agregar animales, las tabs Información/Animales y lo que comparten
 * (datos del lote, animales del campo) vía Outlet context.
 * Es una página hermana de /potreros (como /animal/:id, el detalle de
 * animal), no una hija: no tiene el contexto de RodeoPage, así que trae sus
 * propios datos — mismo criterio que RodeoMapaPage para sus sub-tabs. */
export function RodeoPotreroDetalle() {
  const navigate = useNavigate();
  const { loteId: loteIdParam } = useParams<{ loteId: string }>();
  const loteId = Number(loteIdParam);

  const {
    features,
    loading: cargandoLotes,
    error: errorLotes,
    refetch: refetchLotes,
  } = useMapaLotes();
  const [lotesOptions, setLotesOptions] = useState<LoteOption[]>([]);
  const [loadingLotes, setLoadingLotes] = useState(true);
  useEffect(() => {
    getLotes()
      .then(setLotesOptions)
      .finally(() => setLoadingLotes(false));
  }, []);

  const loteFeature = features.find((f) => f.properties.id === loteId);
  const lote = loteFeature?.properties ?? null;

  const {
    data: dashboard,
    loading: loadingDashboard,
    refetch: refetchDashboard,
  } = useAnimalesDashboard(loteId);

  const [editando, setEditando] = useState(false);

  useBreadcrumb(
    lote ? [{ label: "Potreros", to: "/potreros" }, { label: lote.nombre }] : [],
  );

  if (!lote && cargandoLotes) {
    return (
      <section className="gestion-page">
        <EsqueletoPagina />
      </section>
    );
  }

  if (!lote) {
    return (
      <section className="gestion-page">
        <div className="section-header">
          <h1>{errorLotes ? "No se pudo cargar el potrero" : "Potrero no encontrado"}</h1>
        </div>
        {errorLotes && (
          <button type="button" className="rodeo-panel__volver" onClick={() => void refetchLotes()}>
            Reintentar
          </button>
        )}
        <button type="button" className="rodeo-panel__volver" onClick={() => navigate("/potreros")}>
          <IconArrowLeft size={16} stroke={1.75} />
          Volver a potreros
        </button>
      </section>
    );
  }

  const TABS = [
    { to: `/potreros/${loteId}`, label: "Información", end: true },
    { to: `/potreros/${loteId}/animales`, label: "Animales", end: false },
  ];

  const contexto: PotreroDetalleContexto = {
    loteId,
    lote,
    features,
    refetchLotes,
    editarPotrero: () => setEditando(true),
    lotesOptions,
    loadingLotes,
    dashboard,
    loadingDashboard,
    refetchDashboard,
  };

  return (
    <section className="gestion-page potrero-detalle">
      <div className="rodeo-panel__detalle-header">
        <h1 className="rodeo-panel__detalle-nombre">{lote.nombre}</h1>
        <div className="potrero-detalle__acciones">
          <Button variant="outline" borderRadius="full" onClick={() => setEditando(true)}>
            <IconPencil size={18} stroke={1.75} />
            Editar
          </Button>
          <AgregarAnimalBotones
            onCargaManual={() => navigate(`/potreros/${loteId}/carga-manual`)}
            onImportar={() => navigate(`/potreros/${loteId}/importar`)}
          />
        </div>
      </div>

      <nav className="rodeo-tabs rodeo-tabs--sin-sangria" aria-label="Secciones del potrero">
        {TABS.map(({ to, label, end }) => (
          <NavLink key={to} to={to} end={end} className="rodeo-tabs__item">
            {label}
          </NavLink>
        ))}
      </nav>

      <Outlet context={contexto} />

      {editando && loteFeature && (
        <EditarPotreroModal
          lote={loteFeature}
          features={features}
          onClose={() => setEditando(false)}
          onActualizado={refetchLotes}
        />
      )}
    </section>
  );
}
