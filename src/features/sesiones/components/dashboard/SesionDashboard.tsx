import { Skeleton } from "@chakra-ui/react";
import { nivelCC, nivelDistribucionCC } from "@/features/animales/utils/ccColor";
import { Indicador } from "@/features/ciclo/components/Indicador";
import { NIVELES, type Delta } from "@/features/ciclo/indicadores";
import { formatCC, rangoEscalaCC, VALORES_CC } from "@/features/configuracion/escalaCC";
import type { AptitudVaca } from "@/features/recomendaciones/types";
import type { DashboardSesionData } from "@/features/sesiones/types";
import "@/features/ciclo/ciclo.css";

type Props = {
  data: DashboardSesionData | null;
  loading: boolean;
  error: string;
  /** Fecha de la sesión: el semáforo de CC depende del mes. */
  fecha: string;
  /** Vacas con alguna recomendación pendiente. */
  requierenMedida: AptitudVaca[];
  requierenMedidaLoading: boolean;
  /** CC promedio contra el mismo momento del ciclo anterior. */
  delta?: Delta;
};

const MES = new Intl.DateTimeFormat("es-AR", { month: "long", timeZone: "UTC" });
const plural = (n: number, uno: string, varios: string) => `${n} ${n === 1 ? uno : varios}`;

/** Indicadores de la sesión y la distribución de CC: números con su
 * comparación, sin velocímetro ni dona. */
export function SesionDashboard({ data, loading, error, fecha, requierenMedida, requierenMedidaLoading, delta }: Props) {
  if (error) {
    return (
      <p className="status-message error" role="alert">
        {error}
      </p>
    );
  }
  if (loading || !data) return <Skeleton height="150px" borderRadius="24px" />;

  const cantidad = (cc: number) => data.histograma.find((b) => b.valor_cc === cc)?.cantidad ?? 0;
  const total = VALORES_CC.reduce((suma, cc) => suma + cantidad(cc), 0);
  const conteo = { critico: 0, atencion: 0, normal: 0 };
  for (const cc of VALORES_CC) conteo[nivelCC(cc, fecha)] += cantidad(cc);
  const cobertura = data.total_animales ? Math.round((100 * data.animales_evaluados) / data.total_animales) : null;
  const mes = MES.format(new Date(`${fecha.slice(0, 10)}T00:00:00Z`));

  return (
    <>
      <div className="ciclo__indicadores">
        <Indicador
          titulo="CC promedio"
          valor={formatCC(data.promedio, 1)}
          pie={`Escala ${rangoEscalaCC()}`}
          delta={delta}
        />
        <Indicador
          titulo="Cobertura"
          valor={cobertura === null ? "—" : `${cobertura}%`}
          pie={`${data.animales_evaluados} de ${plural(data.total_animales, "animal", "animales")}`}
        />
        <Indicador
          titulo="En estado crítico"
          valor={String(conteo.critico)}
          pie={`${conteo.atencion} en atención · semáforo de ${mes}`}
        />
        <Indicador
          titulo="Sin decidir"
          valor={requierenMedidaLoading ? "…" : String(requierenMedida.length)}
          pie={requierenMedida.length ? "Vacas con una medida recomendada" : "Ninguna medida pendiente"}
        />
      </div>

      <section className="distribucion-cc" aria-labelledby="distribucion-titulo">
        <header>
          <h2 id="distribucion-titulo">Distribución de CC</h2>
          <ul className="distribucion-cc__leyenda">
            {NIVELES.map(({ nivel, label }) => (
              <li key={nivel}>
                <span className={`cc-punto cc-punto--${nivel}`}>{label}</span>
              </li>
            ))}
          </ul>
        </header>
        {total === 0 ? (
          <p className="ciclo-etapa__vacio">Sin evaluaciones con CC.</p>
        ) : (
          <table className="distribucion-cc__tabla">
            <tbody>
              {VALORES_CC.map((cc) => {
                const n = cantidad(cc);
                const nivel = nivelDistribucionCC(cc);
                const pct = Math.round((100 * n) / total);
                const etiqueta = NIVELES.find((x) => x.nivel === nivel)?.label ?? "";
                return (
                  <tr key={cc} title={`CC ${formatCC(cc)}: ${plural(n, "animal", "animales")} (${pct}%) · ${etiqueta}`}>
                    <th scope="row">CC {formatCC(cc)}</th>
                    <td className="distribucion-cc__pista">
                      {n > 0 && (
                        <span
                          className={`distribucion-cc__barra distribucion-cc__barra--${nivel}`}
                          style={{ width: `${(100 * n) / Math.max(...VALORES_CC.map(cantidad))}%` }}
                        />
                      )}
                    </td>
                    <td className="distribucion-cc__valor">
                      {n} <span>· {pct}%</span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </section>
    </>
  );
}
