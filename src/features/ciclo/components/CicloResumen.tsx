import type { ReactNode } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Button } from "@chakra-ui/react";
import { formatCC } from "@/features/configuracion/escalaCC";
import { ESTADO_SERVICIO_LABELS } from "@/features/servicios/constants";
import { FilaSesion } from "./CicloSesiones";
import { CicloTimeline } from "./CicloTimeline";
import { Indicador, IndicadorCC } from "./Indicador";
import { delta, useCiclo } from "../indicadores";
import { estadoEtapa, formatDiaMes, formatRango, relativoA } from "../fechas";
import { MOMENTO_LABELS, type CicloDetalle, type Etapa, type MomentoSesion } from "../types";

/** Resumen: la línea del ciclo, los indicadores, una tarjeta por etapa y
 * las sesiones de otro momento, que no caen en ningún paso. */
export function CicloResumen() {
  const { detalle, base } = useCiclo();
  const { anterior, indicadores } = detalle;
  const { prenez } = indicadores;
  const otras = detalle.sesiones.filter((s) => s.estado !== "ABIERTA" && (s.momento ?? "OTRO") === "OTRO");

  return (
    <>
      <CicloTimeline detalle={detalle} base={base} />

      <div className="ciclo__indicadores">
        <Indicador titulo="Vientres en el rodeo" valor={String(detalle.vientres_activos)} pie="Vaquillas y vacas activas" />
        <IndicadorCC titulo="CC pre-parto" actual={indicadores.cc_preparto} anterior={anterior?.cc_preparto} anio={anterior?.anio} />
        <IndicadorCC titulo="CC pre-servicio" actual={indicadores.cc_preservicio} anterior={anterior?.cc_preservicio} anio={anterior?.anio} />
        <Indicador
          titulo="Preñez"
          valor={prenez.porcentaje === null ? "—" : `${prenez.porcentaje}%`}
          pie={
            prenez.porcentaje === null
              ? prenez.pendientes > 0
                ? `${prenez.pendientes} sin diagnóstico`
                : "Sin diagnósticos"
              : `${prenez.prenadas} preñadas (${prenez.cabeza} cabeza) · ${prenez.vacias} vacías${
                  prenez.pendientes ? ` · ${prenez.pendientes} sin diagnóstico` : ""
                }`
          }
          delta={
            anterior?.prenez.porcentaje != null && prenez.porcentaje !== null
              ? delta(prenez.porcentaje - anterior.prenez.porcentaje, " pts", 1, anterior.anio)
              : undefined
          }
        />
      </div>

      <div className="ciclo__etapas">
        {detalle.etapas.map((etapa) => (
          <TarjetaEtapa key={etapa.clave} etapa={etapa} detalle={detalle} />
        ))}
      </div>

      {otras.length > 0 && (
        <section className="ciclo-grupo" aria-labelledby="grupo-otras">
          <header className="ciclo-grupo__header">
            <h2 id="grupo-otras">
              <span className="ley ley--otro" aria-hidden />
              Sesiones de otro momento
            </h2>
          </header>
          <ul className="ciclo-sesiones">
            {otras.map((sesion) => (
              <FilaSesion key={sesion.id} sesion={sesion} />
            ))}
          </ul>
        </section>
      )}
    </>
  );
}

const ESTADO_CHIP = { pasada: "Hecha", actual: "En curso", proxima: "Próxima" };

const MOMENTO_DE_ETAPA: Partial<Record<Etapa["clave"], MomentoSesion>> = {
  CC_PREPARTO: "PRE_PARTO",
  CC_PRESERVICIO: "PRE_SERVICIO",
};

function TarjetaEtapa({ etapa, detalle }: { etapa: Etapa; detalle: CicloDetalle }) {
  const navigate = useNavigate();
  const { base } = useCiclo();
  const { hoy } = detalle;
  const estado = estadoEtapa(etapa.desde, etapa.hasta, hoy);
  const momento = MOMENTO_DE_ETAPA[etapa.clave];
  let cuerpo: ReactNode;

  if (momento) {
    const sesiones = detalle.sesiones.filter((s) => s.momento === momento);
    cuerpo = sesiones.length ? (
      <ul className="ciclo-etapa__lista">
        {sesiones.map((s) => (
          <li key={s.id}>
            <Link to={`${base}/sesiones/${s.id}`}>Sesión del {formatDiaMes(s.fecha_inicio)}</Link>
            <span>
              {s.evaluaciones} {s.evaluaciones === 1 ? "evaluación" : "evaluaciones"}
              {s.cc_promedio !== null && ` · CC ${formatCC(s.cc_promedio, 1)}`}
            </span>
          </li>
        ))}
      </ul>
    ) : (
      <p className="ciclo-etapa__vacio">
        {estado === "pasada"
          ? `No hubo sesión ${MOMENTO_LABELS[momento].toLowerCase()}.`
          : `Planificada para el ${formatDiaMes(etapa.desde)}. Las sesiones de esas fechas se suman solas.`}
      </p>
    );
  } else if (etapa.clave === "PARICION") {
    cuerpo = (
      <p className="ciclo-etapa__vacio">
        Estimada desde el servicio anterior (283 días de gestación). Los partos se cargan en{" "}
        <Link to={`${base}/paricion`}>Parición</Link>.
      </p>
    );
  } else if (etapa.clave === "SERVICIO") {
    const vigentes = detalle.servicios.filter((s) => s.servicio.estado !== "CANCELADO");
    cuerpo = vigentes.length ? (
      <ul className="ciclo-etapa__lista">
        {vigentes.map(({ servicio, participantes, pendientes }) => (
          <li key={servicio.id}>
            <Link to={`${base}/servicio?servicio=${servicio.id}`}>
              {servicio.nombre || (servicio.servicio_origen_id ? "Reservicio" : "Servicio")}
            </Link>
            <span>
              {ESTADO_SERVICIO_LABELS[servicio.estado]} · {participantes} vientres
              {pendientes ? ` · ${pendientes} sin diagnóstico` : ""}
            </span>
          </li>
        ))}
      </ul>
    ) : estado === "pasada" ? (
      <p className="ciclo-etapa__vacio">No se registró servicio en este ciclo.</p>
    ) : (
      <div className="ciclo-etapa__accion">
        <p className="ciclo-etapa__vacio">
          Sin definir. Elegí qué lotes van; entran los animales que estén en ellos cuando arranque.
        </p>
        <Button size="sm" variant="outline" bg="var(--panel)" onClick={() => navigate(`${base}/servicio?definir=1`)}>
          Definir servicio
        </Button>
      </div>
    );
  } else {
    const { prenez } = detalle.indicadores;
    cuerpo =
      prenez.prenadas + prenez.vacias + prenez.pendientes > 0 ? (
        <p className="ciclo-etapa__vacio">
          {prenez.prenadas} preñadas · {prenez.vacias} vacías
          {prenez.pendientes ? ` · ${prenez.pendientes} sin diagnóstico` : ""}
        </p>
      ) : (
        <p className="ciclo-etapa__vacio">
          El tacto se carga en la pestaña <Link to={`${base}/servicio`}>Servicio y tacto</Link>.
        </p>
      );
  }

  return (
    <article className={`ciclo-etapa ciclo-etapa--${estado}`}>
      <header>
        <h2>{etapa.nombre}</h2>
        <span className={`ciclo-etapa__chip ciclo-etapa__chip--${estado}`}>{ESTADO_CHIP[estado]}</span>
      </header>
      <p className="ciclo-etapa__fecha">
        {formatRango(etapa.desde, etapa.hasta)}
        {estado !== "pasada" && ` · ${relativoA(etapa.desde, hoy)}`}
      </p>
      {cuerpo}
    </article>
  );
}
