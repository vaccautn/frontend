import { IconButton } from "@chakra-ui/react";
import { IconCircleCheck, IconRefresh } from "@tabler/icons-react";
import type { LotePotreroPropiedades, Movimiento } from "@/features/mapa/types";

type Props = {
  lote: LotePotreroPropiedades | null;
  movimientos: Movimiento[];
  loading: boolean;
  onRecalcular: () => void;
};

export function RodeoPanelRecomendaciones({
  lote,
  movimientos,
  loading,
  onRecalcular,
}: Props) {
  const movimientosFiltrados = lote
    ? movimientos.filter(
        (movimiento) =>
          movimiento.origen_lote_id === lote.id ||
          movimiento.destino_lote_id === lote.id,
      )
    : movimientos;

  return (
    <div className="rodeo-panel__recomendaciones">
      <div className="rodeo-panel__titulo">
        <h2>{lote ? `Movimientos de ${lote.nombre}` : "Movimientos recomendados"}</h2>
        <IconButton
          size="2xs"
          variant="ghost"
          aria-label="Recalcular recomendaciones"
          title="Recalcular"
          onClick={onRecalcular}
          loading={loading}>
          <IconRefresh size={14} stroke={1.75} />
        </IconButton>
      </div>

      {loading && <p className="status-message">Calculando...</p>}

      {!loading && movimientosFiltrados.length === 0 && (
        <div className="rodeo-panel__vacio">
          <IconCircleCheck size={32} stroke={1.5} />
          <h3>{lote ? `${lote.nombre} está al día` : "Todo en orden"}</h3>
          <p>
            {lote
              ? "Este potrero no necesita aliviar su carga animal por ahora."
              : "Ningún potrero necesita aliviar su carga animal por ahora. Te avisamos acá apenas detectemos uno."}
          </p>
        </div>
      )}

      {!loading && movimientosFiltrados.length > 0 && (
        <ul className="mapa-recomendaciones__lista">
          {movimientosFiltrados.map((movimiento, indice) => (
            <li key={indice} className="mapa-recomendaciones__item">
              <span>
                <strong>{movimiento.origen_nombre}</strong> →{" "}
                <strong>{movimiento.destino_nombre}</strong>
              </span>
              <span className="mapa-recomendaciones__motivo">
                {movimiento.motivo}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
