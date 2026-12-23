import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Skeleton } from "@chakra-ui/react";
import { getCiclosAnimal } from "../cicloService";
import { formatDiaMes } from "../fechas";
import { nombreCiclo, type CicloAnimal } from "../types";
import { formatCC } from "@/features/configuracion/escalaCC";
import { ESTADO_RESULTADO_SERVICIO_LABELS } from "@/features/servicios/constants";
import "../ciclo.css";

/** Ficha del animal: su CC antes del parto y antes del servicio, y su
 * resultado, en cada ciclo en que tiene datos. */
export function AnimalCiclos({ animalId }: { animalId: number }) {
  const [filas, setFilas] = useState<CicloAnimal[] | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    getCiclosAnimal(animalId)
      .then(setFilas)
      .catch(() => setError(true));
  }, [animalId]);

  return (
    <section className="animal-detail__section reproduccion" aria-labelledby="ciclos-titulo">
      <div className="animal-detail__section-header">
        <div>
          <span className="animal-detail__section-eyebrow">Ciclo reproductivo</span>
          <h2 id="ciclos-titulo">Ciclos</h2>
        </div>
      </div>
      {error ? (
        <p className="reproduccion__vacio" role="alert">No se pudieron cargar los ciclos.</p>
      ) : filas === null ? (
        <div role="status" aria-busy="true">
          <span className="sr-only">Cargando ciclos…</span>
          <Skeleton height="120px" borderRadius="var(--radius-md)" />
        </div>
      ) : filas.length === 0 ? (
        <div className="reproduccion__vacio">
          <p>Todavía no tiene evaluaciones ni servicios en ningún ciclo.</p>
        </div>
      ) : (
        <div className="animal-ciclos__scroll">
          <table className="animal-ciclos">
            <thead>
              <tr>
                <th scope="col">Ciclo</th>
                <th scope="col">CC pre-parto</th>
                <th scope="col">CC pre-servicio</th>
                <th scope="col">Resultado del servicio</th>
              </tr>
            </thead>
            <tbody>
              {filas.map((f) => (
                <tr key={f.ciclo_id}>
                  <th scope="row">
                    <Link to={`/ciclo/${f.ciclo_id}`}>{nombreCiclo(f.anio).replace("Ciclo ", "")}</Link>
                  </th>
                  <td>{formatCC(f.cc_preparto)}</td>
                  <td>{formatCC(f.cc_preservicio)}</td>
                  <td>
                    {f.resultado ? (ESTADO_RESULTADO_SERVICIO_LABELS[f.resultado] ?? f.resultado) : "—"}
                    {f.resultado_parto &&
                      ` · ${f.resultado_parto === "ABORTO" ? "abortó" : f.resultado_parto === "MUERTO" ? "parió (ternero muerto)" : "parió"}${
                        f.fecha_parto ? ` el ${formatDiaMes(f.fecha_parto)}` : ""
                      }`}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
