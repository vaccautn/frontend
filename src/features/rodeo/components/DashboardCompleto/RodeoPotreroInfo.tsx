import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { IconButton } from "@chakra-ui/react";
import { IconPencil, IconPolygon } from "@tabler/icons-react";
import { CATEGORIA_ANIMAL_LABELS } from "@/features/animales/constants";
import { CULTIVO_LABELS } from "@/features/lotes/constants";
import { EditarCultivosPotreroModal } from "@/features/lotes/components/EditarCultivosPotreroModal";
import { EditarFormaPotreroModal } from "@/features/lotes/components/EditarFormaPotreroModal";
import { formatCC } from "@/features/configuracion/escalaCC";
import { usePotreroDetalleContexto } from "@/features/lotes/contexto";
import { RodeoMinimapa } from "./RodeoMinimapa";
import { RodeoPanelRecomendaciones } from "../PanelLateral/RodeoPanelRecomendaciones";

function formatearNumero(valor: number | null, decimales = 1): string {
  return valor === null ? "—" : valor.toFixed(decimales);
}

/** Tab "Información" del detalle de un potrero: su geografía (mini-mapa),
 * categorías, cultivo (editable), hectáreas (con la forma editable), stats
 * y los movimientos recomendados para este lote. */
export function RodeoPotreroInfo() {
  const navigate = useNavigate();
  const {
    loteId,
    lote,
    features,
    refetchLotes,
    movimientos,
    cargandoRecomendaciones,
    refetchRecomendaciones,
    dashboard,
    loadingDashboard,
  } = usePotreroDetalleContexto();
  // Garantizado: `lote` salió de buscar este mismo loteId en `features`.
  const loteFeature = features.find((f) => f.properties.id === loteId)!;

  const [editandoCultivos, setEditandoCultivos] = useState(false);
  const [editandoForma, setEditandoForma] = useState(false);
  const criticos = dashboard?.alertas.length ?? 0;

  return (
    <div className="rodeo-potrero-info">
      <RodeoMinimapa
        features={[loteFeature]}
        loteSeleccionadoId={loteId}
        onLoteClick={() => {}}
        onAbrirMapa={() => navigate("/mapa")}
      />

      <div className="rodeo-panel__detalle-chips">
        {lote.categorias.map((categoria) => (
          <span key={categoria} className="rodeo-panel__categoria-chip">
            {CATEGORIA_ANIMAL_LABELS[categoria] ?? categoria}
          </span>
        ))}
        {lote.cultivo && (
          <span className="rodeo-panel__categoria-chip">
            {CULTIVO_LABELS[lote.cultivo.tipo_cultivo] ?? lote.cultivo.tipo_cultivo}
          </span>
        )}
        <IconButton
          size="2xs"
          variant="ghost"
          aria-label="Editar cultivo"
          title="Editar cultivo"
          onClick={() => setEditandoCultivos(true)}>
          <IconPencil size={14} stroke={1.75} />
        </IconButton>
      </div>

      <div className="rodeo-panel__detalle-ha">
        {formatearNumero(lote.superficie_ha)} ha
        <IconButton
          size="2xs"
          variant="ghost"
          aria-label="Editar forma del potrero"
          title="Editar forma"
          onClick={() => setEditandoForma(true)}>
          <IconPolygon size={14} stroke={1.75} />
        </IconButton>
      </div>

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
            {loadingDashboard ? "…" : criticos}
          </strong>
        </div>
      </div>

      <RodeoPanelRecomendaciones
        lote={lote}
        movimientos={movimientos}
        loading={cargandoRecomendaciones}
        onRecalcular={refetchRecomendaciones}
      />

      <EditarCultivosPotreroModal
        key={editandoCultivos ? lote.id : undefined}
        lote={editandoCultivos ? { id: lote.id, nombre: lote.nombre } : null}
        onClose={() => setEditandoCultivos(false)}
        onGuardado={() => {
          setEditandoCultivos(false);
          refetchLotes();
        }}
      />

      {editandoForma && (
        <EditarFormaPotreroModal
          lote={{ id: lote.id, nombre: lote.nombre }}
          features={features}
          onClose={() => setEditandoForma(false)}
          onGuardado={() => {
            setEditandoForma(false);
            refetchLotes();
          }}
        />
      )}
    </div>
  );
}
