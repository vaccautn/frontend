import { useState } from "react";
import { Input } from "@chakra-ui/react";
import { IconEdit } from "@tabler/icons-react";
import { Paginador } from "@/components/ui/Paginador";
import { EvaluacionFoto } from "@/features/animales/components/EvaluacionFoto";
import type { EvaluacionCC } from "@/features/animales/types";
import { getAnimalRfidLabel } from "@/features/animales/utils/animalRfid";
import { nivelCC } from "@/features/animales/utils/ccColor";
import { formatCC, VALORES_CC } from "@/features/configuracion/escalaCC";

const POR_PAGINA = 50;

type Props = {
  evaluaciones: EvaluacionCC[];
  onEdit: (evaluacion: EvaluacionCC) => void;
};

/** Evaluaciones de la sesión con filtro por CC: tabla en escritorio y
 * tarjetas con foto en el celular, donde la tabla no entra. */
export function SesionEvaluaciones({ evaluaciones, onEdit }: Props) {
  const [cc, setCc] = useState<number | "PENDIENTE" | null>(null);
  const [busqueda, setBusqueda] = useState("");
  const [pagina, setPagina] = useState(0);

  const caravana = (e: EvaluacionCC) => getAnimalRfidLabel(e.animal_rfid);
  const filtradas = evaluaciones.filter(
    (e) =>
      (cc === null || (cc === "PENDIENTE" ? e.valor_cc === null : e.valor_cc === cc)) &&
      caravana(e).toLowerCase().includes(busqueda.trim().toLowerCase()),
  );
  const actual = Math.min(pagina, Math.max(0, Math.ceil(filtradas.length / POR_PAGINA) - 1));
  const visibles = filtradas.slice(actual * POR_PAGINA, (actual + 1) * POR_PAGINA);
  const pendientes = evaluaciones.filter((e) => e.valor_cc === null).length;
  const elegir = (valor: typeof cc) => {
    setCc(valor);
    setPagina(0);
  };
  const nivel = (e: EvaluacionCC) => (e.valor_cc === null ? "pendiente" : nivelCC(e.valor_cc, e.fecha));

  return (
    <section className="vientres" aria-labelledby="evaluaciones-titulo">
      <div className="vientres__barra">
        <h2 id="evaluaciones-titulo">
          Evaluaciones <span>· {evaluaciones.length}</span>
        </h2>
        <Input
          size="sm"
          maxW="220px"
          bg="var(--panel)"
          placeholder="Buscar caravana…"
          value={busqueda}
          onChange={(e) => {
            setBusqueda(e.target.value);
            setPagina(0);
          }}
        />
      </div>

      <div className="vientres__filtros" role="group" aria-label="Filtrar por CC">
        <Filtro activo={cc === null} onClick={() => elegir(null)} label="Todas" cantidad={evaluaciones.length} />
        {VALORES_CC.map((valor) => (
          <Filtro
            key={valor}
            activo={cc === valor}
            onClick={() => elegir(valor)}
            label={`CC ${formatCC(valor)}`}
            cantidad={evaluaciones.filter((e) => e.valor_cc === valor).length}
          />
        ))}
        {pendientes > 0 && (
          <Filtro activo={cc === "PENDIENTE"} onClick={() => elegir("PENDIENTE")} label="Sin CC" cantidad={pendientes} />
        )}
      </div>

      {filtradas.length === 0 ? (
        <p className="ciclo-etapa__vacio">No hay evaluaciones con ese filtro.</p>
      ) : (
        <>
          <div className="vientres__scroll sesion-evaluaciones__tabla">
            <table className="vientres__tabla">
              <thead>
                <tr>
                  <th scope="col">Caravana</th>
                  <th scope="col">CC</th>
                  <th scope="col">Observaciones</th>
                  <th scope="col">
                    <span className="sr-only">Acciones</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {visibles.map((e) => (
                  <tr key={e.id}>
                    <th scope="row">{caravana(e)}</th>
                    <td>
                      <span className={`cc-punto cc-punto--${nivel(e)}`}>
                        {e.valor_cc === null ? "Sin CC" : formatCC(e.valor_cc)}
                      </span>
                    </td>
                    <td className="vientres__nada">{e.observaciones || "—"}</td>
                    <td>
                      <button
                        type="button"
                        className="sesion-evaluaciones__editar"
                        aria-label={`Editar la evaluación de ${caravana(e)}`}
                        onClick={() => onEdit(e)}>
                        <IconEdit size={16} stroke={1.5} />
                        Editar
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <ul className="sesion-tarjetas sesion-evaluaciones__tarjetas">
            {visibles.map((e) => (
              <li key={e.id}>
                <button
                  type="button"
                  className={`sesion-tarjeta sesion-tarjeta--compacta sesion-tarjeta--boton sesion-tarjeta--${nivel(e)}`}
                  aria-label={`Editar la evaluación de ${caravana(e)}`}
                  onClick={() => onEdit(e)}>
                  <div className="sesion-tarjeta__media">
                    <EvaluacionFoto evaluacionId={e.id} caravana={caravana(e)} />
                    <span className={`sesion-tarjeta__cc sesion-tarjeta__cc--${nivel(e)}`}>
                      {e.valor_cc === null ? "Pendiente de CC" : formatCC(e.valor_cc)}
                    </span>
                  </div>
                  <div className="sesion-tarjeta__cuerpo">
                    <strong className="sesion-tarjeta__caravana">{caravana(e)}</strong>
                    <span className="sesion-tarjeta__sub">{e.observaciones || "Sin observaciones"}</span>
                  </div>
                </button>
              </li>
            ))}
          </ul>

          <Paginador pagina={actual} total={filtradas.length} tamano={POR_PAGINA} onChange={setPagina} />
        </>
      )}
    </section>
  );
}

function Filtro({
  activo,
  onClick,
  label,
  cantidad,
}: {
  activo: boolean;
  onClick: () => void;
  label: string;
  cantidad: number;
}) {
  return (
    <button
      type="button"
      aria-pressed={activo}
      className={`vientres__filtro${activo ? " vientres__filtro--activo" : ""}`}
      onClick={onClick}>
      {label} <span>{cantidad}</span>
    </button>
  );
}
