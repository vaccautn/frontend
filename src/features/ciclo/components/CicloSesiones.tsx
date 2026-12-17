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
import { estadoEtapa, formatDiaMes, relativoA } from "../fechas";
import { MOMENTO_LABELS, type SesionCiclo } from "../types";

type MomentoCC = "PRE_PARTO" | "PRE_SERVICIO";

const DEL_MOMENTO = {
  PRE_PARTO: { etapa: "CC_PREPARTO", indicador: "cc_preparto", titulo: "CC pre-parto" },
  PRE_SERVICIO: { etapa: "CC_PRESERVICIO", indicador: "cc_preservicio", titulo: "CC pre-servicio" },
} as const;

const plural = (n: number, uno: string, varios: string) => `${n} ${n === 1 ? uno : varios}`;

/** Paso CC pre-parto o CC pre-servicio: las sesiones de ese momento, cada
 * una con lo que importa sin abrirla. Una sesión en carga aparece en los dos
 * pasos hasta que se cierra y toma su momento. */
export function CicloSesiones({ momento }: { momento: MomentoCC }) {
  const { detalle } = useCiclo();
  const navigate = useNavigate();
  const { indicadores, anterior, sesiones, hoy } = detalle;
  const [iniciando, setIniciando] = useState(false);
  const [sesionAbierta, setSesionAbierta] = useState<number | null>(null);
  const { etapa: clave, indicador, titulo } = DEL_MOMENTO[momento];
  const etapa = detalle.etapas.find((e) => e.clave === clave);
  const previo = anterior?.[indicador];

  const enCarga = sesiones.filter((s) => s.estado === "ABIERTA");
  const cerradas = sesiones.filter((s) => s.estado !== "ABIERTA" && s.momento === momento);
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
          {cerradas.length + enCarga.length === 0
            ? `Todavía no hay sesiones ${MOMENTO_LABELS[momento].toLowerCase()} en este ciclo.`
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

      <section className="ciclo-grupo" aria-labelledby={`grupo-${momento}`}>
        <header className="ciclo-grupo__header">
          <h2 id={`grupo-${momento}`}>
            <span className={`ley ley--${momento.toLowerCase()}`} aria-hidden />
            Sesiones {MOMENTO_LABELS[momento].toLowerCase()}
          </h2>
          {previo?.promedio != null && anterior && (
            <span>
              {anioCorto(anterior.anio)}: CC {formatCC(previo.promedio, 1)}
            </span>
          )}
        </header>
        {cerradas.length === 0 ? (
          <p className="ciclo-etapa__vacio">
            {etapa && estadoEtapa(etapa.desde, etapa.hasta, hoy) === "pasada"
              ? `No hubo sesión ${MOMENTO_LABELS[momento].toLowerCase()}.`
              : "Las sesiones de esas fechas se suman solas."}
          </p>
        ) : (
          <ul className="ciclo-sesiones">
            {cerradas.map((sesion) => (
              <FilaSesion key={sesion.id} sesion={sesion} />
            ))}
          </ul>
        )}
      </section>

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

export function FilaSesion({ sesion }: { sesion: SesionCiclo }) {
  const { base } = useCiclo();
  const conteo = porNivel(sesion.distribucion, sesion.fecha_inicio);
  return (
    <li className="ciclo-sesion">
      <Link to={`${base}/sesiones/${sesion.id}`} className="ciclo-sesion__fecha">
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
        <Link to={`${base}/sesiones/${sesion.id}#recomendaciones`} className="ciclo-etapa__chip ciclo-etapa__chip--tarea">
          {sesion.sin_decidir} sin decidir
        </Link>
      ) : (
        <span />
      )}
    </li>
  );
}
