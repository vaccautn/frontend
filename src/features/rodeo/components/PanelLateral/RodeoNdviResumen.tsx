import { IconLoader2, IconRefresh } from "@tabler/icons-react";

import { formatFecha } from "@/features/animales/utils/formatDate";
import { useNdviLote } from "@/features/mapa/hooks/useNdviLote";

type Props = {
  loteId: number;
};

function formatearNdvi(valor: number): string {
  return Number.isFinite(valor) ? valor.toFixed(2) : "—";
}

function formatearFechaLectura(fecha: string): string {
  const soloFecha = fecha.slice(0, 10);
  return /^\d{4}-\d{2}-\d{2}$/.test(soloFecha) ? formatFecha(soloFecha) : fecha;
}

export function RodeoNdviResumen({ loteId }: Props) {
  const { lectura, loading, error, actualizando, actualizar } =
    useNdviLote(loteId);

  const fecha = lectura ? formatearFechaLectura(lectura.fecha_lectura) : null;
  const detalle = lectura
    ? `Última lectura: ${fecha} · máx ${formatearNdvi(lectura.ndvi_max)} / mín ${formatearNdvi(lectura.ndvi_min)}`
    : loading
      ? "Cargando última lectura…"
      : error || "Sin lecturas";

  return (
    <div className="rodeo-panel__ndvi">
      <div className="rodeo-panel__ndvi-info">
        <span className="rodeo-panel__ndvi-label">NDVI</span>
        <strong className="rodeo-panel__ndvi-valor" aria-live="polite">
          {loading ? "…" : lectura ? formatearNdvi(lectura.ndvi_promedio) : "—"}
        </strong>
        <span
          className={`rodeo-panel__ndvi-meta${error ? " rodeo-panel__ndvi-meta--error" : ""}`}
          title={
            lectura
              ? `NDVI promedio ${formatearNdvi(lectura.ndvi_promedio)} · máx ${formatearNdvi(lectura.ndvi_max)} · mín ${formatearNdvi(lectura.ndvi_min)} · nubosidad ${lectura.cloud_cover_percentage.toFixed(0)}%`
              : undefined
          }>
          {detalle}
        </span>
      </div>

      <button
        type="button"
        className="rodeo-panel__ndvi-btn"
        onClick={actualizar}
        disabled={loading || actualizando}
        title="Consultar Sentinel-2 de los últimos 15 días">
        {actualizando ? (
          <IconLoader2 size={14} className="rodeo-panel__ndvi-spinner" />
        ) : (
          <IconRefresh size={14} />
        )}
        {actualizando ? "Actualizando…" : "Actualizar"}
      </button>
    </div>
  );
}
