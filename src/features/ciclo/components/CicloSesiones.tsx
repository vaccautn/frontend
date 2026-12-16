import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Button, Dialog, Portal } from "@chakra-ui/react";
import { IconPlus } from "@tabler/icons-react";
import { toast } from "react-toastify";
import { formatCC } from "@/features/configuracion/escalaCC";
import { crearSesion, eliminarSesion } from "@/features/sesiones/services/sesionesService";
import { ApiError } from "@/services/httpClient";
import { localNaiveNow } from "@/utils/localDateTime";
import { Indicador, IndicadorCC } from "./Indicador";
import { BarraSemaforo } from "./Semaforo";
import { anioCorto, porNivel, useCiclo } from "../indicadores";
import { estadoEtapa, formatDiaMes } from "../fechas";
import { MOMENTO_LABELS, type CCMomento, type MomentoSesion, type SesionCiclo } from "../types";

const GRUPOS: { momento: MomentoSesion; etapa?: "CC_PREPARTO" | "CC_PRESERVICIO"; indicador?: "cc_preparto" | "cc_preservicio" }[] = [
  { momento: "PRE_PARTO", etapa: "CC_PREPARTO", indicador: "cc_preparto" },
  { momento: "PRE_SERVICIO", etapa: "CC_PRESERVICIO", indicador: "cc_preservicio" },
  { momento: "OTRO" },
];

const plural = (n: number, uno: string, varios: string) => `${n} ${n === 1 ? uno : varios}`;

/** Pestaña Sesiones: las sesiones del ciclo agrupadas por momento, cada una
 * con lo que importa sin abrirla. */
export function CicloSesiones() {
  const { detalle } = useCiclo();
  const navigate = useNavigate();
  const { indicadores, anterior, sesiones, hoy } = detalle;
  const [iniciando, setIniciando] = useState(false);
  const [sesionAbierta, setSesionAbierta] = useState<number | null>(null);

  const enCarga = sesiones.filter((s) => s.estado === "ABIERTA");
  const cerradas = sesiones.filter((s) => s.estado !== "ABIERTA");
  const sinDecidir = cerradas.reduce((total, s) => total + s.sin_decidir, 0);
  const evaluaciones = cerradas.reduce((total, s) => total + s.evaluaciones, 0);

  const iniciar = async (descartar?: number) => {
    setIniciando(true);
    try {
      if (descartar !== undefined) await eliminarSesion(descartar);
      const nueva = await crearSesion({ fecha_inicio: localNaiveNow() });
      navigate(`/sesiones/${nueva.id}/cargar`);
    } catch (error) {
      if (error instanceof ApiError && error.status === 409 && error.data?.sesion_id) {
        setSesionAbierta(error.data.sesion_id);
      } else {
        toast.error(error instanceof ApiError ? error.detail : "No se pudo iniciar la sesión de evaluación.");
      }
    } finally {
      setIniciando(false);
    }
  };

  return (
    <>
      <div className="ciclo-barra">
        <p className="ciclo-barra__texto">
          {sesiones.length === 0
            ? "Todavía no hay sesiones en este ciclo."
            : `${plural(cerradas.length, "sesión cerrada", "sesiones cerradas")}${
                enCarga.length ? ` · ${plural(enCarga.length, "en carga", "en carga")}` : ""
              }`}
        </p>
        <Button colorPalette="brand" size="sm" onClick={() => iniciar()} loading={iniciando}>
          <IconPlus size={16} stroke={2.25} />
          Iniciar sesión
        </Button>
      </div>

      {enCarga.map((sesion) => (
        <div key={sesion.id} className="ciclo-paso ciclo-paso--tarea">
          <span className="ciclo-etapa__chip ciclo-etapa__chip--tarea">En carga</span>
          <div className="ciclo-paso__texto">
            <strong>Sesión del {formatDiaMes(sesion.fecha_inicio)}</strong>
            <span>
              {plural(sesion.evaluaciones, "evaluación confirmada", "evaluaciones confirmadas")}
              {sesion.momento ? ` · ${MOMENTO_LABELS[sesion.momento].toLowerCase()}` : ""}
            </span>
          </div>
          <Button size="sm" colorPalette="brand" onClick={() => navigate(`/sesiones/${sesion.id}/cargar`)}>
            Continuar carga
          </Button>
        </div>
      ))}

      <div className="ciclo__indicadores">
        <IndicadorCC titulo="CC pre-parto" actual={indicadores.cc_preparto} anterior={anterior?.cc_preparto} anio={anterior?.anio} />
        <IndicadorCC titulo="CC pre-servicio" actual={indicadores.cc_preservicio} anterior={anterior?.cc_preservicio} anio={anterior?.anio} />
        <Indicador titulo="Evaluaciones" valor={String(evaluaciones)} pie={`En ${plural(cerradas.length, "sesión", "sesiones")}`} />
        <Indicador
          titulo="Sin decidir"
          valor={String(sinDecidir)}
          pie={sinDecidir ? "Vacas con una medida recomendada sin aceptar" : "Todas las recomendaciones decididas"}
        />
      </div>

      {GRUPOS.map(({ momento, etapa, indicador }) => {
        const delGrupo = cerradas.filter((s) => (s.momento ?? "OTRO") === momento);
        const etapaDelGrupo = detalle.etapas.find((e) => e.clave === etapa);
        if (!etapaDelGrupo && delGrupo.length === 0) return null;
        const previo: CCMomento | undefined = indicador && anterior ? anterior[indicador] : undefined;
        return (
          <section key={momento} className="ciclo-grupo" aria-labelledby={`grupo-${momento}`}>
            <header className="ciclo-grupo__header">
              <h2 id={`grupo-${momento}`}>
                <span className={`ley ley--${momento.toLowerCase()}`} aria-hidden />
                {MOMENTO_LABELS[momento]}
              </h2>
              {etapaDelGrupo && <span>Planificada el {formatDiaMes(etapaDelGrupo.desde)}</span>}
              {previo?.promedio != null && anterior && (
                <span>
                  {anioCorto(anterior.anio)}: CC {formatCC(previo.promedio, 1)}
                </span>
              )}
            </header>
            {delGrupo.length === 0 ? (
              <p className="ciclo-etapa__vacio">
                {etapaDelGrupo && estadoEtapa(etapaDelGrupo.desde, etapaDelGrupo.hasta, hoy) === "pasada"
                  ? `No hubo sesión ${MOMENTO_LABELS[momento].toLowerCase()}.`
                  : "Las sesiones de esas fechas se suman solas."}
              </p>
            ) : (
              <ul className="ciclo-sesiones">
                {delGrupo.map((sesion) => (
                  <FilaSesion key={sesion.id} sesion={sesion} />
                ))}
              </ul>
            )}
          </section>
        );
      })}

      <Dialog.Root open={sesionAbierta !== null} onOpenChange={(details) => !details.open && setSesionAbierta(null)}>
        <Portal>
          <Dialog.Backdrop />
          <Dialog.Positioner>
            <Dialog.Content>
              <Dialog.Header>
                <Dialog.Title>Hay una sesión abierta</Dialog.Title>
              </Dialog.Header>
              <Dialog.Body>¿Querés continuar cargándola o descartarla para iniciar una nueva?</Dialog.Body>
              <Dialog.Footer>
                <Button colorPalette="brand" onClick={() => sesionAbierta !== null && navigate(`/sesiones/${sesionAbierta}/cargar`)}>
                  Continuar cargando
                </Button>
                <Button
                  colorPalette="red"
                  loading={iniciando}
                  onClick={() => {
                    const id = sesionAbierta;
                    setSesionAbierta(null);
                    if (id !== null) void iniciar(id);
                  }}>
                  Descartar e iniciar nueva
                </Button>
              </Dialog.Footer>
            </Dialog.Content>
          </Dialog.Positioner>
        </Portal>
      </Dialog.Root>
    </>
  );
}

function FilaSesion({ sesion }: { sesion: SesionCiclo }) {
  const conteo = porNivel(sesion.distribucion, sesion.fecha_inicio);
  return (
    <li className="ciclo-sesion">
      <Link to={`/sesiones/${sesion.id}`} className="ciclo-sesion__fecha">
        {formatDiaMes(sesion.fecha_inicio)}
      </Link>
      <span className="ciclo-sesion__dato">{plural(sesion.evaluaciones, "evaluación", "evaluaciones")}</span>
      <span className="ciclo-sesion__dato">
        CC <strong>{formatCC(sesion.cc_promedio, 1)}</strong>
      </span>
      <span className="ciclo-sesion__semaforo">
        <BarraSemaforo conteo={conteo} />
        <span>{conteo.critico ? plural(conteo.critico, "crítica", "críticas") : "Ninguna crítica"}</span>
      </span>
      {sesion.sin_decidir > 0 ? (
        <Link to={`/sesiones/${sesion.id}#recomendaciones`} className="ciclo-etapa__chip ciclo-etapa__chip--tarea">
          {sesion.sin_decidir} sin decidir
        </Link>
      ) : (
        <span />
      )}
    </li>
  );
}
