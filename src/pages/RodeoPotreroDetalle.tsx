import { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { IconArrowLeft } from "@tabler/icons-react";
import "@/components/ui/gestion.css";
import { useBreadcrumb } from "@/components/layout/breadcrumbContexto";
import { useMapaLotes } from "@/features/mapa/hooks/useMapaLotes";
import { useRecomendaciones } from "@/features/mapa/hooks/useRecomendaciones";
import { useAnimalesDashboard } from "@/features/animales/hooks/useAnimalesDashboard";
import { CATEGORIA_ANIMAL_LABELS } from "@/features/animales/constants";
import { CULTIVO_LABELS } from "@/features/lotes/constants";
import { getLotes } from "@/features/lotes/services/lotesService";
import type { LoteOption } from "@/features/lotes/types";
import { formatCC } from "@/features/configuracion/escalaCC";
import { AgregarAnimalBotones } from "@/features/animales/components/AgregarAnimalBotones";
import { RodeoPanelRecomendaciones } from "@/features/rodeo/components/PanelLateral/RodeoPanelRecomendaciones";
import { RodeoPotreroAnimales } from "@/features/rodeo/components/DashboardCompleto/RodeoPotreroAnimales";
import "@/features/animales/components/animales.css";
import "@/features/rodeo/rodeo.css";

function formatearNumero(valor: number | null, decimales = 1): string {
  return valor === null ? "—" : valor.toFixed(decimales);
}

/** Detalle de un potrero puntual: sus datos (categorías, cultivos, hectáreas,
 * stats), sus recomendaciones y la tabla de animales que tiene adentro —
 * reemplaza a la vieja tab "Animales" de nivel superior. Es una página
 * hermana de /potreros (como /animal/:id, el detalle de animal), no una
 * hija: no tiene el contexto de RodeoPage, así que trae sus propios datos. */
export function RodeoPotreroDetalle() {
  const navigate = useNavigate();
  const { loteId: loteIdParam } = useParams<{ loteId: string }>();
  const loteId = Number(loteIdParam);

  const { features } = useMapaLotes();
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

  const lote = useMemo(
    () => features.find((f) => f.properties.id === loteId)?.properties ?? null,
    [features, loteId],
  );

  const { data, loading: loadingCriticos } = useAnimalesDashboard(loteId);
  const criticos = data?.alertas.length ?? 0;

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

  return (
    <section className="gestion-page">
      <div className="rodeo-panel__detalle-header">
        <div className="rodeo-panel__detalle-nombre">{lote.nombre}</div>
        <AgregarAnimalBotones
          onCargaManual={() => navigate(`/potreros/${loteId}/carga-manual`)}
          onImportar={() => navigate(`/potreros/${loteId}/importar`)}
        />
      </div>

      <div className="rodeo-panel__detalle-chips">
        {lote.categorias.map((categoria) => (
          <span key={categoria} className="rodeo-panel__categoria-chip">
            {CATEGORIA_ANIMAL_LABELS[categoria] ?? categoria}
          </span>
        ))}
        {lote.cultivos.map((cultivo) => (
          <span key={cultivo} className="rodeo-panel__categoria-chip">
            {CULTIVO_LABELS[cultivo] ?? cultivo}
          </span>
        ))}
      </div>

      <div className="rodeo-panel__detalle-ha">{formatearNumero(lote.superficie_ha)} ha</div>

      <div className="rodeo-panel__stats-grid">
        <div className="rodeo-panel__stat">
          <span>Animales</span>
          <strong>{lote.cantidad_animales}</strong>
        </div>
        <div className="rodeo-panel__stat">
          <span>Carga actual</span>
          <strong>
            {formatearNumero(lote.carga_animales_ha, 2)}
            <small> cab/ha</small>
          </strong>
        </div>
        <div className="rodeo-panel__stat">
          <span>CC promedio</span>
          <strong>{formatCC(lote.cc_promedio, 2)}</strong>
        </div>
        <div className="rodeo-panel__stat">
          <span>Críticos</span>
          <strong style={{ color: criticos > 0 ? "var(--rojo-alerta)" : undefined }}>
            {loadingCriticos ? "…" : criticos}
          </strong>
        </div>
      </div>

      <RodeoPanelRecomendaciones
        lote={lote}
        movimientos={movimientos}
        loading={cargandoRecomendaciones}
        onRecalcular={refetchRecomendaciones}
      />

      <RodeoPotreroAnimales loteId={loteId} lotesOptions={lotesOptions} loadingLotes={loadingLotes} />
    </section>
  );
}
