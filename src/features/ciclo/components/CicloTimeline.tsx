import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { formatCC } from "@/features/configuracion/escalaCC";
import { enCarriles } from "../carriles";
import {
  diaDe,
  estadoEtapa,
  formatDiaMes,
  formatRango,
  mesesEntre,
  type EstadoEtapa,
} from "../fechas";
import { pasoDeEtapa } from "../pasos";
import type { CicloDetalle, SesionCiclo } from "../types";

const MES_CORTO = new Intl.DateTimeFormat("es-AR", {
  month: "short",
  timeZone: "UTC",
});

const ESTADO_LABEL: Record<EstadoEtapa, string> = {
  pasada: "Hecha",
  actual: "En curso",
  proxima: "Próxima",
};

/** La campaña como un Gantt en el inicio del ciclo: una fila por etapa con su
 * nombre, fechas y estado a la izquierda (lleva a la página de la etapa). Las
 * ventanas planificadas van claras y lo cargado (sesiones, servicios) encima;
 * lo que está en curso va en verde y una raya marca hoy. */
export function CicloTimeline({
  detalle,
  base,
}: {
  detalle: CicloDetalle;
  base: string;
}) {
  const { ciclo, etapas, hoy, sesiones, servicios } = detalle;
  const inicio = diaDe(ciclo.fecha_inicio);
  const largo = diaDe(ciclo.fecha_tacto) + 1 - inicio;
  const pct = (fecha: string) =>
    Math.min(100, Math.max(0, ((diaDe(fecha) - inicio) / largo) * 100));
  const ancho = (desde: string, hasta: string) =>
    Math.max(0.6, pct(hasta) + 100 / largo - pct(desde));
  const hoyDentro = diaDe(hoy) >= inicio && diaDe(hoy) < inicio + largo;
  const vigentes = servicios.filter((s) => s.servicio.estado !== "CANCELADO");
  const otras = sesiones.filter(
    (s) => s.estado !== "ABIERTA" && (s.momento ?? "OTRO") === "OTRO",
  );

  // En pantallas angostas la línea se desplaza: arranca mostrando hoy.
  const scrollRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = scrollRef.current;
    if (!el || !hoyDentro) return;
    // Después de que el navegador terminó de ubicar la grilla.
    const frame = requestAnimationFrame(() => {
      const marca = el.querySelector<HTMLElement>(".ciclo-linea__hoy");
      if (marca && el.scrollWidth > el.clientWidth) {
        el.scrollLeft +=
          marca.getBoundingClientRect().left -
          el.getBoundingClientRect().left -
          el.clientWidth / 2;
      }
    });
    return () => cancelAnimationFrame(frame);
    // Solo al cambiar de ciclo: después el usuario desplaza a gusto.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ciclo.id]);

  const banda = (
    desde: string,
    hasta: string,
    clase: string,
    {
      to,
      title,
      key,
      carril = 0,
    }: { to?: string; title: string; key?: string; carril?: number },
  ) => {
    const style = {
      left: `${pct(desde)}%`,
      width: `${ancho(desde, hasta)}%`,
      "--carril": carril,
    } as CSSProperties;
    const className = `ciclo-linea__banda ciclo-linea__banda--${clase}`;
    return to ? (
      <Link
        key={key}
        to={to}
        className={className}
        style={style}
        title={title}
        aria-label={title}
      />
    ) : (
      <span key={key} className={className} style={style} title={title} />
    );
  };

  const punto = (sesion: SesionCiclo) => (
    <Link
      key={sesion.id}
      to={`${base}/sesiones/${sesion.id}`}
      className={`ciclo-linea__sesion${sesion.momento && sesion.momento !== "OTRO" ? "" : " ciclo-linea__sesion--otra"}`}
      style={{ left: `${pct(sesion.fecha_inicio)}%` }}
      title={`Sesión del ${formatDiaMes(sesion.fecha_inicio)} · ${sesion.evaluaciones} evaluaciones${
        sesion.cc_promedio !== null
          ? ` · CC ${formatCC(sesion.cc_promedio, 1)}`
          : ""
      }`}
      aria-label={`Sesión del ${formatDiaMes(sesion.fecha_inicio)}`}
    />
  );

  const filas = etapas.map((etapa) => {
    const estado = estadoEtapa(etapa.desde, etapa.hasta, hoy);
    const paso = pasoDeEtapa(etapa.clave);
    const momento = paso?.momento;
    const ruta = base + (paso?.ruta ?? "");
    const rango =
      etapa.desde === etapa.hasta
        ? formatDiaMes(etapa.desde)
        : formatRango(etapa.desde, etapa.hasta);
    let carriles = 1;
    let pista: ReactNode;

    if (momento) {
      // CC: la ventana planificada y encima un punto por sesión cargada.
      const propias = sesiones.filter(
        (s) => s.momento === momento && s.estado !== "CANCELADA",
      );
      pista = (
        <>
          {etapa.desde === etapa.hasta ? (
            <span
              className={`ciclo-linea__plan ciclo-linea__plan--${estado}`}
              style={{ left: `${pct(etapa.desde)}%` }}
              title={`${etapa.nombre} planificada · ${rango}`}
            />
          ) : (
            banda(etapa.desde, etapa.hasta, `plan-${estado}`, {
              title: `${etapa.nombre} planificada · ${rango}`,
            })
          )}
          {propias.map(punto)}
        </>
      );
    } else if (etapa.clave === "SERVICIO" && vigentes.length) {
      // Un tramo por servicio; los que se superponen van en carriles.
      const ubicados = enCarriles(
        vigentes.map(({ servicio }) => {
          // Sin fecha de fin, el servicio ocupa lo planificado para la etapa.
          const hasta =
            servicio.fecha_fin ??
            (diaDe(etapa.hasta) > diaDe(servicio.fecha_inicio)
              ? etapa.hasta
              : servicio.fecha_inicio);
          return {
            servicio,
            hasta,
            inicio: diaDe(servicio.fecha_inicio),
            fin: diaDe(hasta),
          };
        }),
      );
      carriles = Math.max(1, ...ubicados.map((u) => u.carril + 1));
      pista = ubicados.map(({ servicio, hasta, carril }) =>
        banda(
          servicio.fecha_inicio,
          hasta,
          estadoEtapa(servicio.fecha_inicio, hasta, hoy),
          {
            key: String(servicio.id),
            to: `${base}/servicio?servicio=${servicio.id}`,
            title: `${servicio.nombre || "Servicio"} · ${formatRango(servicio.fecha_inicio, hasta)}`,
            carril,
          },
        ),
      );
    } else if (etapa.desde === etapa.hasta) {
      pista = (
        <Link
          to={ruta}
          className={`ciclo-linea__hito ciclo-linea__hito--${estado}`}
          style={{ left: `${pct(etapa.desde)}%` }}
          title={`${etapa.nombre} · ${rango}`}
          aria-label={`${etapa.nombre} · ${rango}`}
        />
      );
    } else {
      const clase =
        etapa.clave === "SERVICIO" && estado !== "pasada"
          ? "sin-definir"
          : estado;
      pista = banda(etapa.desde, etapa.hasta, clase, {
        to: ruta,
        title: `${etapa.nombre} · ${rango}${clase === "sin-definir" ? " · sin definir" : ""}`,
      });
    }

    return { etapa, estado, ruta, rango, carriles, pista };
  });

  return (
    <div className="ciclo-linea">
      <div className="ciclo-linea__scroll" ref={scrollRef}>
        <div className="ciclo-linea__grilla">
          <div
            className="ciclo-linea__fila ciclo-linea__fila--meses"
            aria-hidden
          >
            <span />
            <div className="ciclo-linea__pista">
              {mesesEntre(ciclo.fecha_inicio, ciclo.fecha_tacto).map((mes) => (
                <span
                  key={mes}
                  className="ciclo-linea__mes"
                  style={{ left: `${pct(mes)}%` }}
                >
                  {MES_CORTO.format(new Date(diaDe(mes) * 86_400_000)).replace(
                    ".",
                    "",
                  )}
                </span>
              ))}
            </div>
          </div>

          {filas.map(({ etapa, estado, ruta, rango, carriles, pista }) => (
            <div
              key={etapa.clave}
              className={`ciclo-linea__fila ciclo-linea__fila--${estado}`}
              style={{ "--carriles": carriles } as CSSProperties}
            >
              <Link to={ruta} className="ciclo-linea__etiqueta">
                <strong>{etapa.nombre}</strong>
                <span>
                  {rango} · {ESTADO_LABEL[estado]}
                </span>
              </Link>
              <div className="ciclo-linea__pista">{pista}</div>
            </div>
          ))}

          {otras.length > 0 && (
            <div className="ciclo-linea__fila">
              <span className="ciclo-linea__etiqueta">
                <strong>Otras sesiones</strong>
                <span>
                  {otras.length === 1 ? "1 sesión" : `${otras.length} sesiones`}
                </span>
              </span>
              <div className="ciclo-linea__pista">{otras.map(punto)}</div>
            </div>
          )}

          {hoyDentro && (
            <div
              className="ciclo-linea__fila ciclo-linea__fila--hoy"
              aria-hidden
            >
              <span />
              <div className="ciclo-linea__pista">
                <span
                  className="ciclo-linea__hoy"
                  style={{ left: `${pct(hoy)}%` }}
                >
                  <span>Hoy · {formatDiaMes(hoy)}</span>
                </span>
              </div>
            </div>
          )}
        </div>
      </div>
      <ul className="ciclo-linea__leyenda">
        <li>
          <span className="ley ley--actual" />
          En curso
        </li>
        <li>
          <span className="ley ley--pasada" />
          Hecho
        </li>
        <li>
          <span className="ley ley--plan" />
          Planificado
        </li>
        {vigentes.length === 0 && (
          <li>
            <span className="ley ley--sin-definir" />
            Servicio sin definir
          </li>
        )}
        <li>
          <span className="ley ley--sesion" />
          Sesión de CC
        </li>
        {otras.length > 0 && (
          <li>
            <span className="ley ley--otro" />
            Otra sesión
          </li>
        )}
        <li>
          <span className="ley ley--hoy" />
          Hoy
        </li>
      </ul>
    </div>
  );
}
