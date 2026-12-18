import { useMemo, useState, type ReactNode } from "react";
import { Button, Input } from "@chakra-ui/react";
import { IconCheck } from "@tabler/icons-react";
import { toast } from "react-toastify";
import { FechaInput } from "@/components/FechaInput";
import { Paginador } from "@/components/ui/Paginador";
import { ESTADO_ANIMAL_LABELS } from "@/features/animales/constants";
import type { Animal } from "@/features/animales/types";
import { nivelCC } from "@/features/animales/utils/ccColor";
import { normalizeBackendDetail } from "@/features/auth";
import { formatDiaMes } from "@/features/ciclo/fechas";
import { formatCC } from "@/features/configuracion/escalaCC";
import { TIPO_RECOMENDACION_LABELS } from "@/features/recomendaciones/constants";
import type { AptitudVaca } from "@/features/recomendaciones/types";
import { ApiError } from "@/services/httpClient";
import { localNaiveNow } from "@/utils/localDateTime";
import { ESTADO_RESULTADO_SERVICIO_LABELS, TIPO_PRENEZ_LABELS } from "../../constants";
import { cargarResultadosServicio } from "../../services/serviciosService";
import type { ParticipanteServicio, ServicioRead } from "../../types";
import { esCargable, esPrenada, esVacia, faltaTipo, type Diagnostico } from "../../utils/diagnostico";
import { DiagnosticoControles } from "../DiagnosticoControles";

type Filtro = "TODAS" | "SIN_TACTO" | "PRENADAS" | "VACIAS" | "CON_MEDIDA";

type Fila = {
  key: string;
  caravana: string;
  lote: string;
  aptitud?: AptitudVaca;
  participante?: ParticipanteServicio;
  motivo?: ReactNode;
};

type Props = {
  servicio: ServicioRead;
  participantes: ParticipanteServicio[];
  /** Planificado: los animales de los lotes, que todavía no son participantes. */
  vistaPrevia: { animal: Animal; lote: string }[] | null;
  aptitudes: Map<number, AptitudVaca>;
  reservicios: Map<number, ServicioRead>;
  tacto: boolean;
  onTactoTerminado: (participantes?: ParticipanteServicio[]) => void;
};


const medidaAceptada = (aptitud?: AptitudVaca) =>
  aptitud?.recomendaciones.find((r) => r.estado === "ACEPTADA");

/** Vientres del servicio en una tabla: CC pre-servicio, medida aplicada y
 * resultado, uno al lado del otro. En modo tacto, el resultado se carga en
 * la misma fila. */
export function VientresTabla({
  servicio,
  participantes,
  vistaPrevia,
  aptitudes,
  reservicios,
  tacto,
  onTactoTerminado,
}: Props) {
  const [filtro, setFiltro] = useState<Filtro>("TODAS");
  const [busqueda, setBusqueda] = useState("");

  const filas: Fila[] = useMemo(() => {
    if (vistaPrevia) {
      return vistaPrevia.map(({ animal, lote }) => ({
        key: `a${animal.id}`,
        caravana: animal.caravana ?? `#${animal.id}`,
        lote,
        aptitud: aptitudes.get(animal.id),
      }));
    }
    return participantes.map((p) => {
      const { animal, resultado, lote_actual, lote_participacion } = p;
      let motivo: ReactNode;
      if (animal.estado !== "ACTIVO") motivo = ESTADO_ANIMAL_LABELS[animal.estado] ?? animal.estado;
      else if (p.reservicio_id !== null)
        motivo = `En ${reservicios.get(p.reservicio_id)?.nombre || "reservicio"}`;
      else if (animal.lote_id !== resultado.lote_id)
        motivo = `Hoy en ${lote_actual ? lote_actual.nombre : "ningún lote"}`;
      return {
        key: `r${resultado.id}`,
        caravana: animal.caravana ?? `#${animal.id}`,
        lote: lote_participacion?.nombre ?? "Sin lote",
        aptitud: aptitudes.get(animal.id),
        participante: p,
        motivo,
      };
    });
  }, [vistaPrevia, participantes, aptitudes, reservicios]);

  const cuenta = (f: Filtro) => filas.filter((fila) => cumple(fila, f)).length;
  const visibles = filas.filter(
    (fila) => cumple(fila, filtro) && fila.caravana.toLowerCase().includes(busqueda.trim().toLowerCase()),
  );

  const filtros: { valor: Filtro; label: string }[] = vistaPrevia
    ? [
        { valor: "TODAS", label: "Todas" },
        { valor: "CON_MEDIDA", label: "Con medida" },
      ]
    : [
        { valor: "TODAS", label: "Todas" },
        { valor: "SIN_TACTO", label: "Sin tacto" },
        { valor: "PRENADAS", label: "Preñadas" },
        { valor: "VACIAS", label: "Vacías" },
        { valor: "CON_MEDIDA", label: "Con medida" },
      ];

  return (
    <section className="vientres" aria-labelledby="vientres-titulo">
      <div className="vientres__barra">
        <h2 id="vientres-titulo">
          Vientres <span>· {filas.length}</span>
        </h2>
        <Input
          size="sm"
          maxW="220px"
          bg="var(--panel)"
          placeholder="Buscar caravana…"
          value={busqueda}
          onChange={(e) => setBusqueda(e.target.value)}
        />
      </div>

      {vistaPrevia && (
        <p className="ciclo-etapa__vacio">
          Vista previa: los vientres quedan fijos el día que arranca el servicio.
        </p>
      )}

      <div className="vientres__filtros" role="group" aria-label="Filtrar vientres">
        {filtros.map(({ valor, label }) => (
          <button
            key={valor}
            type="button"
            aria-pressed={filtro === valor}
            className={`vientres__filtro${filtro === valor ? " vientres__filtro--activo" : ""}`}
            onClick={() => setFiltro(valor)}>
            {label} <span>{cuenta(valor)}</span>
          </button>
        ))}
      </div>

      {tacto && (
        <CargaTacto
          servicio={servicio}
          participantes={participantes}
          onTerminado={onTactoTerminado}
          render={(diagnosticoDe) => <Tabla filas={visibles} diagnosticoDe={diagnosticoDe} />}
        />
      )}
      {!tacto && <Tabla filas={visibles} />}
    </section>
  );
}

function cumple(fila: Fila, filtro: Filtro) {
  const resultado = fila.participante?.resultado;
  switch (filtro) {
    case "SIN_TACTO":
      return resultado?.estado === "PENDIENTE";
    case "PRENADAS":
      return !!resultado && esPrenada(resultado);
    case "VACIAS":
      return !!resultado && esVacia(resultado);
    case "CON_MEDIDA":
      return !!medidaAceptada(fila.aptitud);
    default:
      return true;
  }
}

type DiagnosticoDe = (fila: Fila) => ReactNode | null;

const POR_PAGINA = 50;

function Tabla({ filas, diagnosticoDe }: { filas: Fila[]; diagnosticoDe?: DiagnosticoDe }) {
  const [pagina, setPagina] = useState(0);
  if (filas.length === 0) return <p className="ciclo-etapa__vacio">No hay vientres con ese filtro.</p>;
  const actual = Math.min(pagina, Math.ceil(filas.length / POR_PAGINA) - 1);
  return (
    <div className="vientres__scroll">
      <Paginador pagina={actual} total={filas.length} tamano={POR_PAGINA} onChange={setPagina} />
      <table className="vientres__tabla">
        <thead>
          <tr>
            <th scope="col">Caravana</th>
            <th scope="col">Lote</th>
            <th scope="col">CC pre-servicio</th>
            <th scope="col">Medida</th>
            <th scope="col">Resultado</th>
          </tr>
        </thead>
        <tbody>
          {filas.slice(actual * POR_PAGINA, (actual + 1) * POR_PAGINA).map((fila) => {
            const evaluacion = fila.aptitud?.evaluacion;
            const aceptada = medidaAceptada(fila.aptitud);
            const pendiente = fila.aptitud?.recomendaciones.find((r) => r.estado === "PENDIENTE");
            const control = diagnosticoDe?.(fila);
            const resultado = fila.participante?.resultado;
            return (
              <tr key={fila.key} className={fila.motivo && !control ? "vientres__fila--apagada" : undefined}>
                <th scope="row">
                  {fila.caravana}
                  {fila.motivo && <small>{fila.motivo}</small>}
                </th>
                <td data-label="Lote">{fila.lote}</td>
                <td data-label="CC">
                  {evaluacion ? (
                    <span className={`cc-punto cc-punto--${nivelCC(evaluacion.valor_cc, evaluacion.fecha)}`}>
                      {formatCC(evaluacion.valor_cc)}
                    </span>
                  ) : (
                    <span className="vientres__nada">Sin CC</span>
                  )}
                </td>
                <td data-label="Medida">
                  {aceptada ? (
                    <span className="vientres__medida">
                      {TIPO_RECOMENDACION_LABELS[aceptada.tipo]}
                      <IconCheck size={14} stroke={2.25} aria-label="aceptada" />
                    </span>
                  ) : pendiente ? (
                    <span className="vientres__nada">{TIPO_RECOMENDACION_LABELS[pendiente.tipo]} · sin decidir</span>
                  ) : (
                    <span className="vientres__nada">—</span>
                  )}
                </td>
                <td data-label="Resultado">
                  {control ??
                    (resultado ? (
                      <span className={`resultado-badge resultado-badge--${resultado.estado}`}>
                        {resultado.estado === "PENDIENTE"
                          ? "Sin tacto"
                          : (ESTADO_RESULTADO_SERVICIO_LABELS[resultado.estado] ?? resultado.estado)}
                        {resultado.tipo_prenez && ` · ${TIPO_PRENEZ_LABELS[resultado.tipo_prenez]}`}
                        {resultado.resultado_parto &&
                          ` · ${resultado.resultado_parto === "ABORTO" ? "abortó" : "parió"}${
                            resultado.fecha_parto ? ` el ${formatDiaMes(resultado.fecha_parto)}` : ""
                          }`}
                      </span>
                    ) : (
                      <span className="vientres__nada">—</span>
                    ))}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

/** Estado de la carga de tacto: fecha, diagnósticos por vaca, avance y guardado. */
function CargaTacto({
  servicio,
  participantes,
  onTerminado,
  render,
}: {
  servicio: ServicioRead;
  participantes: ParticipanteServicio[];
  onTerminado: (participantes?: ParticipanteServicio[]) => void;
  render: (diagnosticoDe: DiagnosticoDe) => ReactNode;
}) {
  const [diagnosticos, setDiagnosticos] = useState(
    () =>
      new Map<number, Diagnostico>(
        participantes
          .filter((p) => esCargable(p.resultado.estado) && p.reservicio_id === null)
          .map((p) => [
            p.resultado.id,
            {
              estado: p.resultado.estado as Diagnostico["estado"],
              tipo: p.resultado.tipo_prenez ?? "",
              dias: p.resultado.edad_gestacional_dias ? String(p.resultado.edad_gestacional_dias) : "",
            },
          ]),
      ),
  );
  const [fecha, setFecha] = useState(localNaiveNow().slice(0, 10));
  const [mostrarErrores, setMostrarErrores] = useState(false);
  const [error, setError] = useState("");
  const [guardando, setGuardando] = useState(false);

  const diagnosticadas = [...diagnosticos.values()].filter((d) => d.estado !== "PENDIENTE").length;

  const cambiar = (resultadoId: number, cambio: Partial<Diagnostico>) => {
    setDiagnosticos((actual) => {
      const previo = actual.get(resultadoId);
      if (!previo) return actual;
      const siguiente = { ...previo, ...cambio };
      if (siguiente.estado !== "PRENADA") {
        siguiente.tipo = "";
        siguiente.dias = "";
      }
      return new Map(actual).set(resultadoId, siguiente);
    });
    setError("");
  };

  const guardar = async () => {
    if (guardando) return;
    setMostrarErrores(true);
    if (!fecha) {
      setError("La fecha del tacto es obligatoria.");
      return;
    }
    const sinTipo = [...diagnosticos.values()].filter(faltaTipo).length;
    if (sinTipo > 0) {
      setError(
        sinTipo === 1
          ? "Falta elegir cabeza, cuerpo o cola de 1 vaca preñada."
          : `Falta elegir cabeza, cuerpo o cola de ${sinTipo} vacas preñadas.`,
      );
      return;
    }
    setGuardando(true);
    try {
      const actualizados = await cargarResultadosServicio(servicio.id, {
        fecha_diagnostico: fecha,
        resultados: [...diagnosticos.entries()].map(([resultadoId, { estado, tipo, dias }]) => ({
          resultado_id: resultadoId,
          estado,
          ...(tipo ? { tipo_prenez: tipo } : {}),
          ...(dias ? { edad_gestacional_dias: Number(dias) } : {}),
        })),
      });
      toast.success("Tacto guardado.");
      onTerminado(actualizados);
    } catch (err) {
      setError(
        err instanceof ApiError
          ? (normalizeBackendDetail(err.detail) ?? "No se pudo guardar el tacto.")
          : "No se pudo guardar el tacto. Probá nuevamente.",
      );
      setGuardando(false);
    }
  };

  const diagnosticoDe: DiagnosticoDe = (fila) => {
    const resultado = fila.participante?.resultado;
    const diagnostico = resultado && diagnosticos.get(resultado.id);
    if (!resultado || !diagnostico) return null;
    return (
      <DiagnosticoControles
        resultadoId={resultado.id}
        caravana={fila.caravana}
        diagnostico={diagnostico}
        mostrarErrorTipo={mostrarErrores && faltaTipo(diagnostico)}
        onChange={(cambio) => cambiar(resultado.id, cambio)}
      />
    );
  };

  return (
    <>
      <div className="ciclo-paso ciclo-paso--tarea vientres__tacto">
        <label className="vientres__tacto-fecha">
          <span>Tacto del</span>
          <FechaInput max={localNaiveNow().slice(0, 10)} value={fecha} onChange={setFecha} />
        </label>
        <div className="ciclo-paso__texto">
          <strong>
            {diagnosticadas} de {diagnosticos.size} diagnosticadas
          </strong>
          <progress max={diagnosticos.size || 1} value={diagnosticadas} />
        </div>
        <div className="ciclo-barra__acciones">
          <Button variant="outline" bg="var(--panel)" size="sm" onClick={() => onTerminado()} disabled={guardando}>
            Cancelar
          </Button>
          <Button colorPalette="brand" size="sm" onClick={guardar} loading={guardando} disabled={diagnosticos.size === 0}>
            Guardar tacto
          </Button>
        </div>
        {error && (
          <p className="status-message error vientres__tacto-error" role="alert">
            {error}
          </p>
        )}
      </div>
      {render(diagnosticoDe)}
    </>
  );
}
