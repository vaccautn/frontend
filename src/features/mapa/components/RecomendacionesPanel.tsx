import { useState } from "react";
import { IconButton } from "@chakra-ui/react";
import {
  IconChevronDown,
  IconChevronUp,
  IconEye,
  IconEyeOff,
} from "@tabler/icons-react";
import type { Movimiento } from "../types";

type Props = {
  movimientos: Movimiento[];
  loading: boolean;
  visible: boolean;
  onToggleVisible: () => void;
};

export function RecomendacionesPanel({
  movimientos,
  loading,
  visible,
  onToggleVisible,
}: Props) {
  const [panelAbierto, setPanelAbierto] = useState(true);

  return (
    <div className="mapa-recomendaciones">
      <div className="mapa-recomendaciones__header">
        <h3>Movimientos recomendados</h3>
        <div className="mapa-recomendaciones__acciones">
          <IconButton
            size="sm"
            variant="ghost"
            onClick={onToggleVisible}
            title={visible ? "Ocultar flechas" : "Mostrar flechas"}
            aria-label={visible ? "Ocultar flechas" : "Mostrar flechas"}>
            {visible ? <IconEye size={18} stroke={1.75} /> : <IconEyeOff size={18} stroke={1.75} />}
          </IconButton>

          <IconButton
            size="sm"
            variant="ghost"
            onClick={() => setPanelAbierto((valor) => !valor)}
            title={panelAbierto ? "Contraer" : "Expandir"}
            aria-label={panelAbierto ? "Contraer" : "Expandir"}>
            {panelAbierto ? (
              <IconChevronUp size={18} stroke={1.75} />
            ) : (
              <IconChevronDown size={18} stroke={1.75} />
            )}
          </IconButton>
        </div>
      </div>

      {panelAbierto && (
        <>
          {loading && <p className="status-message">Calculando...</p>}

          {!loading && movimientos.length === 0 && (
            <p className="status-message">
              No hay lotes que necesiten aliviarse por ahora.
            </p>
          )}

          {!loading && movimientos.length > 0 && (
            <ul className="mapa-recomendaciones__lista">
              {movimientos.map((movimiento, indice) => (
                <li key={indice} className="mapa-recomendaciones__item">
                  <span>
                    {" "}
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
        </>
      )}
    </div>
  );
}
