import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@chakra-ui/react";
import { IconArrowRight } from "@tabler/icons-react";
import { getCicloActual } from "../cicloService";
import { estadoEtapa, formatRango, formatRangoConAnio, relativoA } from "../fechas";
import { nombreCiclo, type CicloDetalle } from "../types";
import { AvisoServicio } from "./AvisoServicio";
import "../ciclo.css";

const ESTADO_LABEL = { pasada: "Hecha", actual: "Ahora", proxima: "Próxima" };

/** Inicio: en qué etapa del ciclo está el rodeo y qué viene. */
export function CicloResumenInicio() {
  const navigate = useNavigate();
  const [detalle, setDetalle] = useState<CicloDetalle | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    getCicloActual()
      .then(setDetalle)
      .catch(() => setError(true));
  }, []);

  if (error) return null; // Inicio sigue funcionando sin la tarjeta del ciclo
  return (
    <section className="inicio__seccion" aria-labelledby="inicio-ciclo">
      <div className="inicio__seccion-header">
        <div>
          <h2 id="inicio-ciclo">Ciclo reproductivo</h2>
          {detalle && (
            <p className="inicio__seccion-meta">
              {nombreCiclo(detalle.ciclo.anio)} ·{" "}
              {formatRangoConAnio(detalle.ciclo.fecha_inicio, detalle.ciclo.fecha_tacto)}
            </p>
          )}
        </div>
        <Button variant="outline" bg="var(--panel)" onClick={() => navigate("/ciclo")}>
          Ver ciclo
          <IconArrowRight size={16} stroke={1.75} />
        </Button>
      </div>
      {!detalle ? (
        <p className="inicio__vacio">Cargando…</p>
      ) : (
        <>
          {detalle.aviso && <AvisoServicio aviso={detalle.aviso} />}
          <ol className="ciclo-mini">
            {detalle.etapas.map((etapa) => {
              const estado = estadoEtapa(etapa.desde, etapa.hasta, detalle.hoy);
              return (
                <li key={etapa.clave} className={`ciclo-mini__etapa ciclo-mini__etapa--${estado}`}>
                  <span className="ciclo-mini__estado">{ESTADO_LABEL[estado]}</span>
                  <strong>{etapa.nombre}</strong>
                  <span>{formatRango(etapa.desde, etapa.hasta)}</span>
                  {estado === "proxima" && (
                    <span className="ciclo-mini__cuando">{relativoA(etapa.desde, detalle.hoy)}</span>
                  )}
                </li>
              );
            })}
          </ol>
        </>
      )}
    </section>
  );
}
