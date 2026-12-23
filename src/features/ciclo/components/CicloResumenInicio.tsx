import { useNavigate } from "react-router-dom";
import { Button, Skeleton } from "@chakra-ui/react";
import { IconArrowRight } from "@tabler/icons-react";
import { formatRangoConAnio } from "../fechas";
import { nombreCiclo } from "../types";
import { useCicloActual } from "../hooks/useCicloActual";
import { CicloTimeline } from "./CicloTimeline";
import "../ciclo.css";

/** Inicio: en qué etapa del ciclo está el rodeo y qué viene. */
export function CicloResumenInicio() {
  const navigate = useNavigate();
  const { detalle, error } = useCicloActual();

  if (error) return null; // Inicio sigue funcionando sin la tarjeta del ciclo
  return (
    <section
      className="inicio__seccion rodeo-dashboard-full__card"
      aria-labelledby="inicio-ciclo">
      <div className="inicio__seccion-header">
        <div>
          <h2 id="inicio-ciclo">
            {detalle
              ? `${nombreCiclo(detalle.ciclo.anio)} · ${formatRangoConAnio(detalle.ciclo.fecha_inicio, detalle.ciclo.fecha_tacto)}`
              : "Ciclo reproductivo"}
          </h2>
        </div>
        <Button variant="outline" bg="var(--panel)" onClick={() => navigate("/ciclo")}>
          Ver ciclo
          <IconArrowRight size={16} stroke={1.75} />
        </Button>
      </div>
      {!detalle ? (
        <div role="status" aria-busy="true">
          <span className="sr-only">Cargando…</span>
          <Skeleton height="140px" borderRadius="var(--radius-md)" />
        </div>
      ) : (
        <CicloTimeline detalle={detalle} base="/ciclo" />
      )}
    </section>
  );
}
