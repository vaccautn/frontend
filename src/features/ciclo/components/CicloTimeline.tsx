import { useEffect, useRef, type CSSProperties } from "react";
import { Link } from "react-router-dom";
import { formatCC } from "@/features/configuracion/escalaCC";
import {
  diaDe,
  estadoEtapa,
  formatDiaMes,
  formatRango,
  mesesEntre,
} from "../fechas";
import {
  MOMENTO_LABELS,
  type CicloDetalle,
  type Etapa,
  type MomentoSesion,
  type SesionCiclo,
} from "../types";

const MES_CORTO = new Intl.DateTimeFormat("es-AR", { month: "short", timeZone: "UTC" });

const MOMENTO_DE_ETAPA: Partial<Record<Etapa["clave"], MomentoSesion>> = {
  CC_PREPARTO: "PRE_PARTO",
  CC_PRESERVICIO: "PRE_SERVICIO",
};

const ESTADO_LABEL = { pasada: "Hecha", actual: "Ahora", proxima: "Próxima" };

/** La campaña como el calendario colgado en el galpón: una fila por etapa
 * sobre los meses reales del ciclo, con las sesiones y servicios cargados
 * encima de lo planificado y la marca de hoy. */
export function CicloTimeline({ detalle, base }: { detalle: CicloDetalle; base: string }) {
  const { ciclo, etapas, hoy, sesiones, servicios } = detalle;
  const inicio = diaDe(ciclo.fecha_inicio);
  const largo = diaDe(ciclo.fecha_tacto) + 1 - inicio;
  const pos = (fecha: string) =>
    Math.min(100, Math.max(0, ((diaDe(fecha) - inicio) / largo) * 100));
  const ancho = (desde: string, hasta: string) =>
    Math.max(0.8, pos(hasta) + 100 / largo - pos(desde));
  const hoyDentro = diaDe(hoy) >= inicio && diaDe(hoy) < inicio + largo;
  const serviciosVigentes = servicios.filter(
    (s) => s.servicio.estado !== "CANCELADO",
  );
  const otras = sesiones.filter((s) => s.momento === "OTRO" || s.momento === null);

  // En pantallas angostas la línea se desplaza: arranca mostrando hoy.
  const scrollRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = scrollRef.current;
    const marca = el?.querySelector<HTMLElement>(".ciclo-linea__hoy");
    if (el && marca && el.scrollWidth > el.clientWidth) {
      el.scrollLeft = marca.offsetLeft - el.clientWidth / 2;
    }
  }, [ciclo.id]);

  const puntoSesion = (sesion: SesionCiclo) => (
    <Link
      key={sesion.id}
      to={`${base}/sesiones/${sesion.id}`}
      className={`ciclo-linea__sesion ciclo-linea__sesion--${(sesion.momento ?? "OTRO").toLowerCase()}`}
      style={{ left: `${pos(sesion.fecha_inicio)}%` }}
      title={`Sesión del ${formatDiaMes(sesion.fecha_inicio)} · ${sesion.evaluaciones} evaluaciones${
        sesion.cc_promedio !== null ? ` · CC ${formatCC(sesion.cc_promedio, 1)}` : ""
      }`}
      aria-label={`Sesión ${MOMENTO_LABELS[sesion.momento ?? "OTRO"].toLowerCase()} del ${formatDiaMes(sesion.fecha_inicio)}`}
    />
  );

  return (
    <div className="ciclo-linea" aria-label="Línea de tiempo del ciclo">
      <div className="ciclo-linea__scroll" ref={scrollRef}>
        <div className="ciclo-linea__grilla">
          <div className="ciclo-linea__meses" aria-hidden>
            {mesesEntre(ciclo.fecha_inicio, ciclo.fecha_tacto).map((mes) => (
              <span key={mes} style={{ left: `${pos(mes)}%` }}>
                {MES_CORTO.format(new Date(diaDe(mes) * 86_400_000)).replace(".", "")}
              </span>
            ))}
          </div>

          {etapas.map((etapa) => {
            const estado = estadoEtapa(etapa.desde, etapa.hasta, hoy);
            const momento = MOMENTO_DE_ETAPA[etapa.clave];
            const puntual = etapa.desde === etapa.hasta;
            const servicioReal = etapa.clave === "SERVICIO" && serviciosVigentes.length > 0;
            return (
              <div key={etapa.clave} className={`ciclo-linea__fila ciclo-linea__fila--${estado}`}>
                <div className="ciclo-linea__etiqueta">
                  <strong>{etapa.nombre}</strong>
                  <span>
                    {formatRango(etapa.desde, etapa.hasta)} · {ESTADO_LABEL[estado]}
                  </span>
                </div>
                <div className="ciclo-linea__pista">
                  {servicioReal ? (
                    serviciosVigentes.map(({ servicio }) => (
                      <Link
                        key={servicio.id}
                        to={`${base}/servicio?servicio=${servicio.id}`}
                        className={`ciclo-linea__banda ciclo-linea__banda--real${
                          servicio.servicio_origen_id ? " ciclo-linea__banda--reservicio" : ""
                        }`}
                        style={{
                          left: `${pos(servicio.fecha_inicio)}%`,
                          width: `${ancho(servicio.fecha_inicio, servicio.fecha_fin ?? servicio.fecha_inicio)}%`,
                        }}
                        title={`${servicio.nombre || "Servicio"} · ${formatRango(servicio.fecha_inicio, servicio.fecha_fin ?? servicio.fecha_inicio)}`}
                      />
                    ))
                  ) : puntual ? (
                    <span
                      className={`ciclo-linea__hito ciclo-linea__hito--${estado}`}
                      style={{ left: `clamp(7px, ${pos(etapa.desde)}%, calc(100% - 7px))` }}
                      title={`${etapa.nombre} · ${formatDiaMes(etapa.desde)}`}
                    />
                  ) : (
                    <span
                      className={`ciclo-linea__banda ciclo-linea__banda--${
                        etapa.clave === "SERVICIO" ? "sin-definir" : "estimada"
                      }`}
                      style={{
                        left: `${pos(etapa.desde)}%`,
                        width: `${ancho(etapa.desde, etapa.hasta)}%`,
                      }}
                      title={`${etapa.nombre} · ${formatRango(etapa.desde, etapa.hasta)}${
                        etapa.clave === "SERVICIO" ? " · sin definir" : " · estimada"
                      }`}
                    />
                  )}
                  {momento &&
                    sesiones.filter((s) => s.momento === momento).map(puntoSesion)}
                </div>
              </div>
            );
          })}

          {otras.length > 0 && (
            <div className="ciclo-linea__fila ciclo-linea__fila--otras">
              <div className="ciclo-linea__etiqueta">
                <strong>Otras sesiones</strong>
                <span>
                  {otras.length} {otras.length === 1 ? "sesión" : "sesiones"}
                </span>
              </div>
              <div className="ciclo-linea__pista">{otras.map(puntoSesion)}</div>
            </div>
          )}

          {hoyDentro && (
            <div
              className="ciclo-linea__hoy"
              style={{ "--hoy": pos(hoy) / 100 } as CSSProperties}
              aria-label={`Hoy, ${formatDiaMes(hoy)}`}>
              <span>Hoy</span>
            </div>
          )}
        </div>
      </div>
      <ul className="ciclo-linea__leyenda">
        <li><span className="ley ley--real" />Servicio cargado</li>
        <li><span className="ley ley--reservicio" />Reservicio</li>
        <li><span className="ley ley--sin-definir" />Servicio sin definir</li>
        <li><span className="ley ley--estimada" />Estimada</li>
        <li><span className="ley ley--pre_parto" />Sesión pre-parto</li>
        <li><span className="ley ley--pre_servicio" />Sesión pre-servicio</li>
      </ul>
    </div>
  );
}
