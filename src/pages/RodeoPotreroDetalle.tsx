import { useEffect, useState } from "react";
import { NavLink, Outlet, useNavigate, useParams } from "react-router-dom";
import { IconButton } from "@chakra-ui/react";
import { IconArrowLeft, IconPencil } from "@tabler/icons-react";
import "@/components/ui/gestion.css";
import { useBreadcrumb } from "@/components/layout/breadcrumbContexto";
import { useMapaLotes } from "@/features/mapa/hooks/useMapaLotes";
import { useRecomendaciones } from "@/features/mapa/hooks/useRecomendaciones";
import { useAnimalesDashboard } from "@/features/animales/hooks/useAnimalesDashboard";
import { getLotes } from "@/features/lotes/services/lotesService";
import type { LoteOption } from "@/features/lotes/types";
import { RenombrarPotreroModal } from "@/features/lotes/components/RenombrarPotreroModal";
import type { PotreroDetalleContexto } from "@/features/lotes/contexto";
import { AgregarAnimalBotones } from "@/features/animales/components/AgregarAnimalBotones";
import "@/features/animales/components/animales.css";
import "@/features/rodeo/rodeo.css";

/** Shell del detalle de un potrero puntual: su nombre (editable), el botón
 * para agregar animales, las tabs Información/Animales y lo que comparten
 * (datos del lote, recomendaciones, animales del campo) vía Outlet context.
 * Es una página hermana de /potreros (como /animal/:id, el detalle de
 * animal), no una hija: no tiene el contexto de RodeoPage, así que trae sus
 * propios datos — mismo criterio que RodeoMapaPage para sus sub-tabs. */
export function RodeoPotreroDetalle() {
  const navigate = useNavigate();
  const { loteId: loteIdParam } = useParams<{ loteId: string }>();
  const loteId = Number(loteIdParam);

  const { features, refetch: refetchLotes } = useMapaLotes();
  const {
    movimientos,
    loading: cargandoRecomendaciones,
    refetch: refetchRecomendaciones,
  } = useRecomendaciones();
  const [lotesOptions, setLotesOptions] = useState<LoteOption[]>([]);
  const [loadingLotes, setLoadingLotes] = useState(true);
  useEffect(() => {
    getLotes()
      .then(setLotesOptions)
      .finally(() => setLoadingLotes(false));
  }, []);

  const lote = features.find((f) => f.properties.id === loteId)?.properties ?? null;

  const { data: dashboard, loading: loadingDashboard } = useAnimalesDashboard(loteId);

  const [renombrando, setRenombrando] = useState(false);

  useBreadcrumb(
    lote ? [{ label: "Potreros", to: "/potreros" }, { label: lote.nombre }] : [],
  );

  if (!lote) {
    return (
      <section className="gestion-page">
        <div className="section-header">
          <h1>Potrero no encontrado</h1>
        </div>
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
    movimientos,
    cargandoRecomendaciones,
    refetchRecomendaciones,
    lotesOptions,
    loadingLotes,
    dashboard,
    loadingDashboard,
  };

  return (
    <section className="gestion-page">
      <div className="rodeo-panel__detalle-header">
        <div className="rodeo-panel__detalle-nombre-grupo">
          <span className="rodeo-panel__detalle-nombre">{lote.nombre}</span>
          <IconButton
            size="2xs"
            variant="ghost"
            aria-label="Renombrar potrero"
            title="Renombrar"
            onClick={() => setRenombrando(true)}>
            <IconPencil size={14} stroke={1.75} />
          </IconButton>
        </div>
        <AgregarAnimalBotones
          onCargaManual={() => navigate(`/potreros/${loteId}/carga-manual`)}
          onImportar={() => navigate(`/potreros/${loteId}/importar`)}
        />
      </div>

      <nav className="rodeo-tabs rodeo-tabs--sin-sangria" aria-label="Secciones del potrero">
        {TABS.map(({ to, label, end }) => (
          <NavLink key={to} to={to} end={end} className="rodeo-tabs__item">
            {label}
          </NavLink>
        ))}
      </nav>

      <Outlet context={contexto} />

      <RenombrarPotreroModal
        key={renombrando ? lote.id : undefined}
        lote={renombrando ? { id: lote.id, nombre: lote.nombre } : null}
        onClose={() => setRenombrando(false)}
        onRenombrado={() => {
          setRenombrando(false);
          refetchLotes();
        }}
      />
    </section>
  );
}
