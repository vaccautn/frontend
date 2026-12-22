import { useState, type ReactNode } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Button } from "@chakra-ui/react";
import { IconPlus } from "@tabler/icons-react";
import { formatCC } from "@/features/configuracion/escalaCC";
// import { Indicador, IndicadorCC } from "./Indicador";
import { ProximoPaso } from "./ProximoPaso";
import { SeccionLista } from "./SeccionLista";
import { BarraSemaforo } from "./Semaforo";
import { anioCorto, porNivel, useCiclo } from "../indicadores";
import { estadoEtapa, formatDiaMes /* , relativoA */ } from "../fechas";
import { MOMENTO_LABELS, type SesionCiclo } from "../types";
import { useIniciarSesion } from "../useIniciarSesion";

type MomentoCC = "PRE_PARTO" | "PRE_SERVICIO";

const DEL_MOMENTO = {
  PRE_PARTO: { etapa: "CC_PREPARTO", indicador: "cc_preparto", titulo: "CC pre-parto" },
  PRE_SERVICIO: { etapa: "CC_PRESERVICIO", indicador: "cc_preservicio", titulo: "CC pre-servicio" },
} as const;

const plural = (n: number, uno: string, varios: string) => `${n} ${n === 1 ? uno : varios}`;

/** Pestaña CC pre-parto o CC pre-servicio, con la estructura de todas las
 * etapas: próximo paso, indicadores y la lista (acá, las sesiones del
 * momento). Una sesión en carga aparece en las dos CC hasta que se cierra y
 * toma su momento. */
export function CicloSesiones({ momento }: { momento: MomentoCC }) {
  const { detalle } = useCiclo();
  const navigate = useNavigate();
  const { anterior, sesiones, hoy } = detalle;
  const { iniciar, iniciando, dialogo } = useIniciarSesion();
  const { etapa: clave, indicador } = DEL_MOMENTO[momento];
  const etapa = detalle.etapas.find((e) => e.clave === clave);
  const estado = etapa ? estadoEtapa(etapa.desde, etapa.hasta, hoy) : "proxima";
  const previo = anterior?.[indicador];
  const nombre = MOMENTO_LABELS[momento].toLowerCase();

  const enCarga = sesiones.find((s) => s.estado === "ABIERTA");
  const cerradas = sesiones.filter((s) => s.estado !== "ABIERTA" && s.momento === momento);
  // const sinDecidir = cerradas.reduce((total, s) => total + s.sin_decidir, 0);
  // const evaluaciones = cerradas.reduce((total, s) => total + s.evaluaciones, 0);

  return (
    <>
      {enCarga ? (
        <ProximoPaso
          chip="En carga"
          tono="tarea"
          titulo={`Sesión del ${formatDiaMes(enCarga.fecha_inicio)} en carga`}
          detalle={`${plural(enCarga.evaluaciones, "evaluación confirmada", "evaluaciones confirmadas")}${
            enCarga.momento ? ` · ${MOMENTO_LABELS[enCarga.momento].toLowerCase()}` : ""
          }`}
          acciones={
            <Button size="md" colorPalette="brand" onClick={() => navigate(`/sesiones/${enCarga.id}/cargar`)}>
              Continuar carga
            </Button>
          }
        />
      ) : (
        <ProximoPaso
          chip={estado === "actual" ? "Ahora" : estado === "proxima" ? "Próxima" : "Hecha"}
          tono={estado === "actual" ? "ok" : "neutro"}
          titulo={`Cargar la CC ${nombre}`}
          detalle={
            (cerradas.length
              ? `${plural(cerradas.length, "sesión cerrada", "sesiones cerradas")} en este ciclo.`
              : `Todavía no hay sesiones ${nombre} en este ciclo.`) +
            (etapa ? ` Planificada para el ${formatDiaMes(etapa.desde)}.` : "")
          }
          acciones={
            <Button
              size="md"
              colorPalette={estado === "pasada" ? undefined : "brand"}
              variant={estado === "pasada" ? "outline" : "solid"}
              bg={estado === "pasada" ? "var(--panel)" : undefined}
              onClick={iniciar}
              loading={iniciando}>
              <IconPlus size={18} stroke={2.25} />
              Iniciar sesión
            </Button>
          }
        />
      )}

      {/*
      <div className="ciclo__indicadores">
        <IndicadorCC titulo={titulo} actual={indicadores[indicador]} anterior={previo} anio={anterior?.anio} />
        <Indicador
          titulo="Planificada"
          valor={etapa ? formatDiaMes(etapa.desde) : "—"}
          pie={etapa ? `Según la configuración del campo · ${relativoA(etapa.desde, hoy)}` : "Sin fecha"}
        />
        <Indicador titulo="Evaluaciones" valor={String(evaluaciones)} pie={`En ${plural(cerradas.length, "sesión", "sesiones")}`} />
        <Indicador
          titulo="Sin decidir"
          valor={String(sinDecidir)}
          pie={sinDecidir ? "Vacas con una medida recomendada sin aceptar" : "Todas las recomendaciones decididas"}
        />
      </div>
      */}

      <ListaSesiones
        id={`sesiones-${momento}`}
        sesiones={cerradas}
        derecha={
          previo?.promedio != null &&
          anterior && (
            <span className="vientres__nada">
              {anioCorto(anterior.anio)}: CC {formatCC(previo.promedio, 1)}
            </span>
          )
        }
        vacio={estado === "pasada" ? `No hubo sesión ${nombre}.` : "Las sesiones de esas fechas se suman solas."}
      />

      {dialogo}
    </>
  );
}

type FiltroSesion = "TODAS" | "CRITICAS" | "SIN_DECIDIR";

/** Sesiones de un momento en tabla, con filtros: la lista de las pestañas de CC. */
function ListaSesiones({
  id,
  sesiones,
  derecha,
  vacio,
}: {
  id: string;
  sesiones: SesionCiclo[];
  derecha?: ReactNode;
  vacio: string;
}) {
  const { base } = useCiclo();
  const [filtro, setFiltro] = useState<FiltroSesion>("TODAS");
  const filas = sesiones.map((sesion) => ({ sesion, conteo: porNivel(sesion.distribucion, sesion.fecha_inicio) }));
  const pasa = (f: FiltroSesion, fila: (typeof filas)[number]) =>
    f === "TODAS" || (f === "CRITICAS" ? fila.conteo.critico > 0 : fila.sesion.sin_decidir > 0);
  const visibles = filas.filter((fila) => pasa(filtro, fila));
  const filtros = (
    [
      ["TODAS", "Todas"],
      ["CRITICAS", "Con críticas"],
      ["SIN_DECIDIR", "Sin decidir"],
    ] as const
  ).map(([valor, label]) => ({ valor, label, cuenta: filas.filter((fila) => pasa(valor, fila)).length }));

  return (
    <SeccionLista
      id={id}
      titulo="Sesiones"
      cantidad={sesiones.length}
      derecha={derecha}
      filtros={sesiones.length ? filtros : undefined}
      filtro={filtro}
      onFiltro={setFiltro}>
      {visibles.length === 0 ? (
        <p className="ciclo-etapa__vacio">{sesiones.length ? "No hay sesiones con ese filtro." : vacio}</p>
      ) : (
        <div className="vientres__scroll">
          <table className="vientres__tabla">
            <thead>
              <tr>
                <th scope="col">Sesión</th>
                <th scope="col">Evaluaciones</th>
                <th scope="col">CC</th>
                <th scope="col">Semáforo</th>
                <th scope="col">Recomendaciones</th>
              </tr>
            </thead>
            <tbody>
              {visibles.map(({ sesion, conteo }) => (
                <tr key={sesion.id} className="vientres__fila--link">
                  <th scope="row">
                    <Link to={`${base}/sesiones/${sesion.id}`}>{formatDiaMes(sesion.fecha_inicio)}</Link>
                    {sesion.estado === "CANCELADA" && <small>Cancelada</small>}
                  </th>
                  <td data-label="Evaluaciones">{sesion.evaluaciones}</td>
                  <td data-label="CC">
                    {sesion.cc_promedio === null ? (
                      <span className="vientres__nada">—</span>
                    ) : (
                      <strong>{formatCC(sesion.cc_promedio, 1)}</strong>
                    )}
                  </td>
                  <td data-label="Semáforo">
                    <span className="ciclo-sesion__semaforo">
                      <BarraSemaforo conteo={conteo} />
                      <span>{conteo.critico ? plural(conteo.critico, "crítica", "críticas") : "Ninguna crítica"}</span>
                    </span>
                  </td>
                  <td data-label="Recomendaciones">
                    {sesion.sin_decidir > 0 ? (
                      <Link
                        to={`${base}/sesiones/${sesion.id}#recomendaciones`}
                        className="ciclo-etapa__chip ciclo-etapa__chip--tarea">
                        {sesion.sin_decidir} sin decidir
                      </Link>
                    ) : (
                      <span className="vientres__nada">Decididas</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </SeccionLista>
  );
}
