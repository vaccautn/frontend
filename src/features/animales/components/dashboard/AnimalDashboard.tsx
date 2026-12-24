import type { ReactNode } from "react";
import { Skeleton } from "@chakra-ui/react";
import { Link } from "react-router-dom";
import type { Animal, DashboardAnimalData } from "@/features/animales/types";
import { CATEGORIA_ANIMAL_LABELS } from "@/features/animales/constants";
import {
  NIVEL_CC_HEX,
  nivelCC,
  nivelDistribucionCC,
} from "@/features/animales/utils/ccColor";
import { formatFecha, formatFechaDeTimestamp } from "@/features/animales/utils/formatDate";
import { formatCC } from "@/features/configuracion/escalaCC";
import { AnimalEvolucion } from "./AnimalEvolucion";
import { HistorialCriticos } from "./HistorialCriticos";
import "./animal-dashboard.css";

type DashboardProps = {
  data: DashboardAnimalData | null;
  loading: boolean;
  error: string;
};

// Críticas según el semáforo mes × CC (nivelCC), igual que los badges de las
// tablas. `historial_peores` del backend usa el criterio viejo (CC 1 o 5), por
// eso no se usa.
function evaluacionesCriticas(data: DashboardAnimalData | null) {
  return (data?.evolucion ?? [])
    .filter((punto) => nivelCC(punto.valor_cc, punto.fecha) === "critico")
    .reverse();
}

type ResumenProps = DashboardProps & {
  animal: Animal;
  lote: { id: number; nombre: string } | undefined;
  /** Carga de una CC nueva, dentro de la tarjeta de condición corporal. */
  accion?: ReactNode;
  /** Ocupa la columna derecha, del alto de las tarjetas. */
  foto: ReactNode;
  onVerFicha: () => void;
};

/** Primera vista del animal: tarjetas con lo importante a la izquierda y la
 * foto a la derecha (misma distribución que el detalle de un potrero). */
export function AnimalResumen({
  animal,
  lote,
  data,
  loading,
  error,
  accion,
  foto,
  onVerFicha,
}: ResumenProps) {
  const evolucion = data?.evolucion ?? [];
  const ultima = evolucion.at(-1);
  const criticas = evaluacionesCriticas(data).length;
  const promedio = evolucion.length
    ? evolucion.reduce((suma, punto) => suma + punto.valor_cc, 0) / evolucion.length
    : null;
  const histograma = data?.histograma ?? [];
  const maximo = Math.max(1, ...histograma.map((bin) => bin.cantidad));
  const cargando = loading && !data;
  const numero = (contenido: ReactNode) =>
    cargando ? <Skeleton height="2rem" width="4rem" /> : contenido;

  return (
    <div className="animal-resumen">
      <div className="animal-resumen__tarjetas" aria-busy={loading}>
        {error && (
          <p className="status-message error animal-resumen__ancha" role="alert">
            {error}
          </p>
        )}

        <section className="animal-resumen__tarjeta animal-resumen__ancha">
          <h2>Condición corporal actual</h2>
          {numero(
            <p className="animal-resumen__valor">
              {ultima ? (
                <>
                  <strong style={{ color: NIVEL_CC_HEX[nivelCC(ultima.valor_cc, ultima.fecha)] }}>
                    {formatCC(ultima.valor_cc, 1)}
                  </strong>
                  <span>{formatFechaDeTimestamp(ultima.fecha)}</span>
                </>
              ) : (
                <strong>—</strong>
              )}
            </p>,
          )}
          {accion}
        </section>

        <section className="animal-resumen__tarjeta">
          <h2>Datos</h2>
          <p className="animal-resumen__destacado">
            {CATEGORIA_ANIMAL_LABELS[animal.categoria] ?? animal.categoria}
          </p>
          <p>{animal.raza || "Sin raza"}</p>
          <p>
            {animal.fecha_nacimiento
              ? `Nacimiento: ${formatFecha(animal.fecha_nacimiento)}`
              : "Sin fecha de nacimiento"}
          </p>
          <p>
            {lote ? <Link to={`/potreros/${lote.id}`}>{lote.nombre}</Link> : animal.lote_id ? null : "Sin potrero"}
          </p>
          <button type="button" className="animal-resumen__link" onClick={onVerFicha}>
            Ver ficha completa
          </button>
        </section>

        <section className="animal-resumen__tarjeta">
          <h2>Evaluaciones</h2>
          {numero(
            <p className="animal-resumen__valor">
              <strong>{data?.cantidad_evaluaciones ?? 0}</strong>
              <span>{data?.cantidad_evaluaciones === 1 ? "confirmada" : "confirmadas"}</span>
            </p>,
          )}
          {!cargando && ultima && (
            <p
              className={`animal-resumen__estado${criticas > 0 ? " animal-resumen__estado--alerta" : ""}`}>
              {criticas > 0 ? "Tuvo evaluaciones críticas" : "Sin evaluaciones críticas"}
            </p>
          )}
          <a className="animal-resumen__link" href="#historial-evaluaciones">
            Ver historial
          </a>
        </section>

        <section className="animal-resumen__tarjeta animal-resumen__ancha">
          <h2>Distribución de CC</h2>
          {cargando ? (
            <Skeleton height="76px" borderRadius="var(--radius-md)" />
          ) : (
            <div className="animal-resumen__distribucion">
              <p className="animal-resumen__metrica">
                <strong>{promedio === null ? "—" : formatCC(promedio, 1)}</strong>
                <span>CC promedio</span>
              </p>
              <ol className="animal-resumen__barras">
                {histograma.map(({ valor_cc, cantidad }) => (
                  <li
                    key={valor_cc}
                    aria-label={`CC ${formatCC(valor_cc)}: ${cantidad} ${cantidad === 1 ? "evaluación" : "evaluaciones"}`}
                    title={`${cantidad} ${cantidad === 1 ? "evaluación" : "evaluaciones"}`}>
                    <span
                      className="animal-resumen__barra"
                      style={{
                        height: `${Math.max(3, (cantidad / maximo) * 52)}px`,
                        background: cantidad
                          ? NIVEL_CC_HEX[nivelDistribucionCC(valor_cc)]
                          : undefined,
                      }}
                    />
                    <span aria-hidden="true">{formatCC(valor_cc)}</span>
                  </li>
                ))}
              </ol>
              <p className="animal-resumen__metrica animal-resumen__metrica--derecha">
                <strong>{criticas}</strong>
                <span>{criticas === 1 ? "Crítica" : "Críticas"}</span>
              </p>
            </div>
          )}
        </section>
      </div>

      <div className="animal-resumen__foto">{foto}</div>
    </div>
  );
}

/** Seguimiento de la CC en el tiempo: evolución y evaluaciones críticas. */
export function AnimalSeguimientoCC({ data, loading }: Omit<DashboardProps, "error">) {
  return (
    <div className="animal-seguimiento">
      <section className="animal-resumen__tarjeta" aria-label="Evolución de la condición corporal">
        <AnimalEvolucion evolucion={data?.evolucion ?? []} loading={loading} />
      </section>
      <section className="animal-resumen__tarjeta" aria-label="Calificaciones críticas">
        <HistorialCriticos historial={evaluacionesCriticas(data)} loading={loading} />
      </section>
    </div>
  );
}
