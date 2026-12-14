import { useEffect, useState, type ReactNode } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { Button } from "@chakra-ui/react";
import {
  IconArrowRight,
  IconChevronLeft,
  IconChevronRight,
} from "@tabler/icons-react";
import { getCiclo, getCicloActual } from "@/features/ciclo/cicloService";
import { AvisoServicio } from "@/features/ciclo/components/AvisoServicio";
import { CicloTimeline } from "@/features/ciclo/components/CicloTimeline";
import {
  diaDe,
  estadoEtapa,
  formatDiaMes,
  formatRango,
  formatRangoConAnio,
  relativoA,
} from "@/features/ciclo/fechas";
import {
  MOMENTO_LABELS,
  nombreCiclo,
  rutaDefinirServicio,
  type CCMomento,
  type CicloDetalle,
  type Etapa,
  type MomentoSesion,
} from "@/features/ciclo/types";
import { aEscala, formatCC } from "@/features/configuracion/escalaCC";
import { ESTADO_SERVICIO_LABELS } from "@/features/servicios/constants";
import "@/features/ciclo/ciclo.css";

/** Pantalla del ciclo reproductivo: dónde estamos en la campaña, qué falta
 * hacer y cómo viene contra el ciclo anterior. /ciclo es el actual;
 * /ciclo/:id, uno anterior o el siguiente. */
export function CicloPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [detalle, setDetalle] = useState<CicloDetalle | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelado = false;
    (id ? getCiclo(Number(id)) : getCicloActual())
      .then((data) => {
        if (cancelado) return;
        setDetalle(data);
        setError("");
      })
      .catch(() => !cancelado && setError("No se pudo cargar el ciclo."));
    return () => {
      cancelado = true;
    };
  }, [id]);

  if (error) return <p className="status-message error">{error}</p>;
  if (!detalle) return <p role="status">Cargando ciclo…</p>;

  const { ciclo, hoy, anterior, indicadores } = detalle;
  const enCurso =
    diaDe(ciclo.fecha_inicio) <= diaDe(hoy) && diaDe(hoy) <= diaDe(ciclo.fecha_tacto);
  const etapaActual = detalle.etapas.find(
    (e) => estadoEtapa(e.desde, e.hasta, hoy) === "actual",
  );
  const proxima = detalle.etapas.find(
    (e) => estadoEtapa(e.desde, e.hasta, hoy) === "proxima",
  );

  return (
    <section className="ciclo">
      <header className="ciclo__header">
        <div>
          <span className="ciclo__eyebrow">Ciclo reproductivo</span>
          <h1>{nombreCiclo(ciclo.anio)}</h1>
          <p className="ciclo__meta">
            {formatRangoConAnio(ciclo.fecha_inicio, ciclo.fecha_tacto)}
            {enCurso
              ? ` · ${etapaActual ? `ahora: ${etapaActual.nombre.toLowerCase()}` : "en curso"}${
                  proxima ? ` · sigue ${proxima.nombre.toLowerCase()} ${relativoA(proxima.desde, hoy)}` : ""
                }`
              : diaDe(hoy) < diaDe(ciclo.fecha_inicio)
                ? " · próximo ciclo"
                : " · terminado"}
          </p>
        </div>
        <nav className="ciclo__nav" aria-label="Otros ciclos">
          {anterior && (
            <Button variant="outline" bg="var(--panel)" size="sm" onClick={() => navigate(`/ciclo/${anterior.id}`)}>
              <IconChevronLeft size={16} stroke={2} />
              {nombreCiclo(anterior.anio)}
            </Button>
          )}
          {id && !enCurso && (
            <Button variant="outline" bg="var(--panel)" size="sm" onClick={() => navigate("/ciclo")}>
              Ciclo actual
            </Button>
          )}
          {detalle.siguiente_id && (
            <Button variant="outline" bg="var(--panel)" size="sm" onClick={() => navigate(`/ciclo/${detalle.siguiente_id}`)}>
              {nombreCiclo(ciclo.anio + 1)}
              <IconChevronRight size={16} stroke={2} />
            </Button>
          )}
        </nav>
      </header>

      {detalle.aviso && <AvisoServicio aviso={detalle.aviso} />}

      <CicloTimeline detalle={detalle} />

      <div className="ciclo__indicadores">
        <Indicador titulo="Vientres en el rodeo" valor={String(detalle.vientres_activos)} pie="Vaquillas y vacas activas" />
        <IndicadorCC titulo="CC pre-parto" actual={indicadores.cc_preparto} anterior={anterior?.cc_preparto} anio={anterior?.anio} />
        <IndicadorCC titulo="CC pre-servicio" actual={indicadores.cc_preservicio} anterior={anterior?.cc_preservicio} anio={anterior?.anio} />
        <Indicador
          titulo="Preñez"
          valor={indicadores.prenez.porcentaje === null ? "—" : `${indicadores.prenez.porcentaje}%`}
          pie={
            indicadores.prenez.porcentaje === null
              ? indicadores.prenez.pendientes > 0
                ? `${indicadores.prenez.pendientes} sin diagnóstico`
                : "Sin diagnósticos"
              : `${indicadores.prenez.prenadas} preñadas · ${indicadores.prenez.vacias} vacías${
                  indicadores.prenez.pendientes ? ` · ${indicadores.prenez.pendientes} sin diagnóstico` : ""
                }`
          }
          delta={
            anterior?.prenez.porcentaje != null && indicadores.prenez.porcentaje !== null
              ? deltaTexto(indicadores.prenez.porcentaje - anterior.prenez.porcentaje, " pts", 1, anterior.anio)
              : undefined
          }
        />
      </div>

      <div className="ciclo__etapas">
        {detalle.etapas.map((etapa) => (
          <TarjetaEtapa key={etapa.clave} etapa={etapa} detalle={detalle} />
        ))}
      </div>

      <footer className="ciclo__pie">
        <Link to="/sesiones">Todas las sesiones <IconArrowRight size={14} /></Link>
        <Link to="/servicios">Todos los servicios <IconArrowRight size={14} /></Link>
      </footer>
    </section>
  );
}

function deltaTexto(diferencia: number, unidad: string, decimales: number, anio: number) {
  const signo = diferencia > 0 ? "+" : diferencia < 0 ? "−" : "±";
  return `${signo}${Math.abs(diferencia).toFixed(decimales)}${unidad} vs ${nombreCiclo(anio).replace("Ciclo ", "")}`;
}

function Indicador({ titulo, valor, pie, delta }: { titulo: string; valor: string; pie: string; delta?: string }) {
  return (
    <div className="ciclo-indicador">
      <span className="ciclo-indicador__titulo">{titulo}</span>
      <strong className="ciclo-indicador__valor">{valor}</strong>
      <span className="ciclo-indicador__pie">{pie}</span>
      {delta && <span className="ciclo-indicador__delta">{delta}</span>}
    </div>
  );
}

function IndicadorCC({
  titulo,
  actual,
  anterior,
  anio,
}: {
  titulo: string;
  actual: CCMomento;
  anterior?: CCMomento;
  anio?: number;
}) {
  return (
    <Indicador
      titulo={titulo}
      valor={formatCC(actual.promedio, 1)}
      pie={
        actual.evaluaciones
          ? `Promedio de ${actual.evaluaciones} ${actual.evaluaciones === 1 ? "evaluación" : "evaluaciones"}`
          : "Sin evaluaciones"
      }
      delta={
        anterior?.promedio != null && actual.promedio !== null && anio
          ? deltaTexto(aEscala(actual.promedio) - aEscala(anterior.promedio), "", 1, anio)
          : undefined
      }
    />
  );
}

const ESTADO_CHIP = { pasada: "Hecha", actual: "En curso", proxima: "Próxima" };

const MOMENTO_DE_ETAPA: Partial<Record<Etapa["clave"], MomentoSesion>> = {
  CC_PREPARTO: "PRE_PARTO",
  CC_PRESERVICIO: "PRE_SERVICIO",
};

function TarjetaEtapa({ etapa, detalle }: { etapa: Etapa; detalle: CicloDetalle }) {
  const navigate = useNavigate();
  const { hoy, ciclo } = detalle;
  const estado = estadoEtapa(etapa.desde, etapa.hasta, hoy);
  const momento = MOMENTO_DE_ETAPA[etapa.clave];
  let cuerpo: ReactNode;

  if (momento) {
    const sesiones = detalle.sesiones.filter((s) => s.momento === momento);
    cuerpo = sesiones.length ? (
      <ul className="ciclo-etapa__lista">
        {sesiones.map((s) => (
          <li key={s.id}>
            <Link to={`/sesiones/${s.id}`}>Sesión del {formatDiaMes(s.fecha_inicio)}</Link>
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
        Estimada desde el servicio anterior (283 días de gestación).
      </p>
    );
  } else if (etapa.clave === "SERVICIO") {
    const vigentes = detalle.servicios.filter((s) => s.servicio.estado !== "CANCELADO");
    const inicio = diaDe(hoy) > diaDe(etapa.desde) ? hoy : etapa.desde;
    const duracion = diaDe(etapa.hasta) - diaDe(etapa.desde);
    const fin = new Date((diaDe(inicio) + duracion) * 86_400_000).toISOString().slice(0, 10);
    cuerpo = vigentes.length ? (
      <ul className="ciclo-etapa__lista">
        {vigentes.map(({ servicio, participantes, pendientes }) => (
          <li key={servicio.id}>
            <Link to={`/servicios/${servicio.id}`}>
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
        <Button size="sm" variant="outline" bg="var(--panel)" onClick={() => navigate(rutaDefinirServicio(ciclo.id, inicio, fin))}>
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
        <p className="ciclo-etapa__vacio">El diagnóstico se carga en el detalle de cada servicio.</p>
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
