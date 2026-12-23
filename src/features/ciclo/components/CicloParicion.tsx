import { useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Button, Skeleton } from "@chakra-ui/react";
import { IconPlus } from "@tabler/icons-react";
import { Paginador } from "@/components/ui/Paginador";
import { toast } from "react-toastify";
import { PartoForm } from "@/features/reproduccion/components/PartoForm";
import { getParicion, registrarParto } from "@/features/reproduccion/reproduccionService";
import { RESULTADO_PARTO_LABELS } from "@/features/reproduccion/textos";
import type { GrupoParicion, Paricion, VacaParicion } from "@/features/reproduccion/types";
import { TIPO_PRENEZ_LABELS } from "@/features/servicios/constants";
import { estadoEtapa, formatDiaMes, formatRango } from "../fechas";
import { anioCorto, useCiclo } from "../indicadores";
import { Indicador } from "./Indicador";
import { ProximoPaso } from "./ProximoPaso";
import { SeccionLista } from "./SeccionLista";
import "@/features/servicios/components/servicios.css";
import "@/features/reproduccion/reproduccion.css";

type Filtro = GrupoParicion | "TODAS";

const FILTROS: { valor: Filtro; label: string }[] = [
  { valor: "TODAS", label: "Todas" },
  { valor: "POR_PARIR", label: "Por parir" },
  { valor: "VENCIDA", label: "Vencidas" },
  { valor: "PARIDA", label: "Paridas" },
  { valor: "PERDIDA", label: "Pérdidas" },
];

const GRUPO_LABELS: Record<GrupoParicion, string> = {
  POR_PARIR: "Por parir",
  VENCIDA: "Parto pendiente o posible pérdida",
  PARIDA: "Parida",
  PERDIDA: "Pérdida",
};

const POR_PAGINA = 50;

const porcentaje = (valor: number | null) => (valor === null ? "—" : `${valor}%`);

/** Parición del ciclo: los partos de las vacas servidas en el ciclo anterior.
 * Con la estructura de todas las etapas: próximo paso (registrar un parto se
 * abre adentro), indicadores, partos por semana y la lista de vacas por parir
 * (por FPP), vencidas, paridas y pérdidas. ?registrar=1 llega con el
 * formulario abierto. */
export function CicloParicion() {
  const { detalle, recargar } = useCiclo();
  const cicloId = detalle.ciclo.id;
  const [datos, setDatos] = useState<{ cicloId: number; paricion: Paricion } | null>(null);
  const [error, setError] = useState(false);
  const [revision, setRevision] = useState(0);
  const [filtro, setFiltro] = useState<Filtro>("TODAS");
  const [pagina, setPagina] = useState(0);
  const [madre, setMadre] = useState({ caravana: "", clave: 0 });
  const [params, setParams] = useSearchParams();
  const [registrando, setRegistrando] = useState(params.get("registrar") === "1");
  const formulario = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let activo = true;
    getParicion(cicloId)
      .then((paricion) => {
        if (!activo) return;
        setDatos({ cicloId, paricion });
        setError(false);
      })
      .catch(() => activo && setError(true));
    return () => {
      activo = false;
    };
  }, [cicloId, revision]);

  if (error) return <p className="ciclo-etapa__vacio">No se pudo cargar la parición.</p>;
  if (!datos || datos.cicloId !== cicloId) {
    return (
      <div role="status" aria-busy="true">
        <span className="sr-only">Cargando parición…</span>
        <Skeleton height="110px" borderRadius="var(--radius-lg)" mb="4" />
        <Skeleton height="240px" borderRadius="var(--radius-lg)" />
      </div>
    );
  }
  const { paricion } = datos;
  const { indicadores: ind } = paricion;

  if (!paricion.ciclo_servicio || ind.vacas_en_servicio === 0) {
    return (
      <div className="ciclo-paso ciclo-paso--neutro">
        <div className="ciclo-paso__texto">
          <strong>Sin vacas servidas en el ciclo anterior</strong>
          <p>
            La parición de este ciclo es la de las vacas servidas el ciclo anterior. Cuando haya un servicio
            con vientres, sus partos se cargan acá.
          </p>
        </div>
      </div>
    );
  }

  const parir = (vaca: VacaParicion) => {
    setMadre({ caravana: vaca.caravana ?? "", clave: madre.clave + 1 });
    setRegistrando(true);
    requestAnimationFrame(() => formulario.current?.scrollIntoView({ behavior: "smooth", block: "start" }));
  };
  const cerrarFormulario = () => {
    setRegistrando(false);
    if (params.has("registrar")) setParams({}, { replace: true });
  };
  const etapa = detalle.etapas.find((e) => e.clave === "PARICION");
  const estado = etapa ? estadoEtapa(etapa.desde, etapa.hasta, detalle.hoy) : "proxima";
  const pendientes = ind.por_parir + ind.vencidas;
  const filtradas = paricion.vacas.filter((v) => filtro === "TODAS" || v.grupo === filtro);
  const actual = Math.min(pagina, Math.max(0, Math.ceil(filtradas.length / POR_PAGINA) - 1));
  const visibles = filtradas.slice(actual * POR_PAGINA, (actual + 1) * POR_PAGINA);
  const cuenta = (f: Filtro) => paricion.vacas.filter((v) => f === "TODAS" || v.grupo === f).length;
  const maxSemana = Math.max(1, ...ind.por_semana.map((s) => s.partos));
  const { dias_posparto: posparto } = ind;

  return (
    <>
      <div ref={formulario}>
        <ProximoPaso
          chip={ind.vencidas ? "Pendiente" : estado === "actual" ? "Ahora" : estado === "proxima" ? "Próxima" : "Hecha"}
          tono={ind.vencidas ? "tarea" : estado === "actual" ? "ok" : "neutro"}
          titulo={pendientes ? `${pendientes} ${pendientes === 1 ? "vaca por parir" : "vacas por parir"}` : "Sin vacas por parir"}
          detalle={
            ind.vencidas
              ? `${ind.vencidas} ${ind.vencidas === 1 ? "pasó" : "pasaron"} de la FPP: cargá el parto o la pérdida.`
              : `Parición estimada ${formatRango(paricion.desde, paricion.hasta)}.`
          }
          acciones={
            registrando ? (
              <Button size="md" variant="ghost" onClick={cerrarFormulario}>
                Cerrar
              </Button>
            ) : (
              <Button size="md" colorPalette="brand" onClick={() => setRegistrando(true)}>
                <IconPlus size={18} stroke={2.25} />
                Registrar parto
              </Button>
            )
          }>
          {registrando && (
            <PartoForm
              key={madre.clave}
              titulo="Registrar parto"
              conCaravana
              caravanaInicial={madre.caravana}
              onGuardar={async (parto) => {
                const registrado = await registrarParto(parto);
                toast.success(`Parto de ${registrado.caravana} registrado.`);
                setMadre({ caravana: "", clave: madre.clave + 1 });
                setRevision((v) => v + 1);
                recargar();
              }}
            />
          )}
        </ProximoPaso>
      </div>

      <div className="ciclo-barra">
        <p className="ciclo-barra__texto">
          <strong>Preñeces del servicio {anioCorto(paricion.ciclo_servicio.anio)}</strong> · parición estimada{" "}
          {formatRango(paricion.desde, paricion.hasta)}
        </p>
      </div>

      <div className="ciclo__indicadores">
        <Indicador
          titulo="Parición"
          valor={porcentaje(ind.porcentaje_paricion)}
          pie={`${ind.paridas} ${ind.paridas === 1 ? "parida" : "paridas"} de ${ind.vacas_en_servicio} vacas en servicio`}
        />
        <Indicador
          titulo="Pérdida"
          valor={porcentaje(ind.porcentaje_perdida)}
          pie={`${ind.perdidas} de ${ind.prenadas} preñadas no parieron un ternero vivo`}
        />
        <Indicador
          titulo="Por parir"
          valor={String(ind.por_parir + ind.vencidas)}
          pie={ind.vencidas ? `${ind.vencidas} pasadas de la FPP` : "Ninguna pasada de la FPP"}
        />
        <Indicador
          titulo="Días posparto al servicio"
          valor={posparto.promedio === null ? "—" : String(posparto.promedio)}
          pie={
            posparto.promedio === null
              ? `Al ${formatDiaMes(paricion.inicio_servicio)}, sin partos antes`
              : `Promedio de ${posparto.vacas} al ${formatDiaMes(paricion.inicio_servicio)} · de ${posparto.minimo} a ${posparto.maximo}`
          }
        />
      </div>

      {ind.por_semana.length > 0 && (
        <section className="distribucion-cc" aria-labelledby="partos-semana">
          <header>
            <h2 id="partos-semana">Partos por semana</h2>
          </header>
          <table className="distribucion-cc__tabla">
            <tbody>
              {ind.por_semana.map(({ semana, partos }) => (
                <tr key={semana}>
                  <th scope="row">Sem. {formatDiaMes(semana)}</th>
                  <td className="distribucion-cc__pista">
                    {partos > 0 && (
                      <span
                        className="distribucion-cc__barra distribucion-cc__barra--normal"
                        style={{ width: `${(100 * partos) / maxSemana}%` }}
                      />
                    )}
                  </td>
                  <td className="distribucion-cc__valor">{partos}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}

      <SeccionLista
        id="vacas-paricion"
        titulo="Vacas"
        cantidad={paricion.vacas.length}
        filtros={FILTROS.map(({ valor, label }) => ({ valor, label, cuenta: cuenta(valor) }))}
        filtro={filtro}
        onFiltro={(valor) => {
          setFiltro(valor);
          setPagina(0);
        }}>
        {visibles.length === 0 ? (
          <p className="ciclo-etapa__vacio">No hay vacas con ese filtro.</p>
        ) : (
          <div className="vientres__scroll">
            <Paginador pagina={actual} total={filtradas.length} tamano={POR_PAGINA} onChange={setPagina} />
            <table className="vientres__tabla">
              <thead>
                <tr>
                  <th scope="col">Caravana</th>
                  <th scope="col">Preñez</th>
                  <th scope="col">FPP</th>
                  <th scope="col">Parto</th>
                  <th scope="col">
                    <span className="sr-only">Acciones</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {visibles.map((v) => (
                  <tr key={v.resultado_id}>
                    <th scope="row">
                      <Link to={`/animal/${v.animal_id}`}>{v.caravana ?? `#${v.animal_id}`}</Link>
                      <small className={`paricion__grupo--${v.grupo}`}>{GRUPO_LABELS[v.grupo]}</small>
                    </th>
                    <td data-label="Preñez">
                      {v.tipo_prenez ? TIPO_PRENEZ_LABELS[v.tipo_prenez] : v.fecha_diagnostico ? "Preñada" : "Sin tacto"}
                    </td>
                    <td data-label="FPP">{v.fpp_desde && v.fpp_hasta ? formatRango(v.fpp_desde, v.fpp_hasta) : "—"}</td>
                    <td data-label="Parto">
                      {v.resultado_parto ? (
                        <>
                          {v.fecha_parto ? `${formatDiaMes(v.fecha_parto)} · ` : ""}
                          {RESULTADO_PARTO_LABELS[v.resultado_parto]}
                        </>
                      ) : (
                        <span className="vientres__nada">—</span>
                      )}
                    </td>
                    <td>
                      {(v.grupo === "POR_PARIR" || v.grupo === "VENCIDA") && (
                        <button type="button" className="sesion-evaluaciones__editar" onClick={() => parir(v)}>
                          Parió
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </SeccionLista>
    </>
  );
}
