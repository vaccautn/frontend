import { Link } from "react-router-dom";
import { diaDe, formatDiaMes, formatRango, mesesEntre } from "../fechas";
import { PASOS, estadoPaso, rangoPaso, type Paso } from "../pasos";
import type { CicloDetalle, SesionCiclo } from "../types";

const MES_CORTO = new Intl.DateTimeFormat("es-AR", { month: "short", timeZone: "UTC" });

/** El Gantt plegado a una sola línea, para las pestañas de etapa: un tramo por
 * etapa sobre el largo del ciclo (cada uno lleva a su pestaña). Dos marcas que
 * no se confunden: la etapa en curso va rellena en verde y la que se está
 * viendo se levanta con un aro oscuro y una flecha encima. A la izquierda,
 * las dos dichas con palabras. */
export function CicloUbicacion({
  detalle,
  base,
  paso,
  sesion,
}: {
  detalle: CicloDetalle;
  base: string;
  paso?: Paso;
  sesion?: SesionCiclo;
}) {
  const { ciclo, hoy } = detalle;
  const inicio = diaDe(ciclo.fecha_inicio);
  const largo = diaDe(ciclo.fecha_tacto) + 1 - inicio;
  const pct = (fecha: string) => Math.min(100, Math.max(0, ((diaDe(fecha) - inicio) / largo) * 100));
  const hoyDentro = diaDe(hoy) >= inicio && diaDe(hoy) < inicio + largo;
  const enCurso = PASOS.filter((p) => estadoPaso(p, detalle) === "actual");
  const viendoEnCurso = !!paso && enCurso.some((p) => p.ruta === paso.ruta);
  const otros = enCurso.filter((p) => p.ruta !== paso?.ruta);

  return (
    <div className="ciclo-corta">
      <ul className="ciclo-corta__claves">
        {paso && (
          <li className="ciclo-corta__clave ciclo-corta__clave--viendo">
            <span className="ciclo-corta__muestra" aria-hidden />
            Estás viendo <strong>{paso.nombre}</strong>
            {viendoEnCurso && " · en curso"}
          </li>
        )}
        {otros.length > 0 && (
          <li className="ciclo-corta__clave ciclo-corta__clave--ahora">
            <span className="ciclo-corta__muestra" aria-hidden />
            {viendoEnCurso ? "También en curso" : "Ahora"} <strong>{otros.map((p) => p.nombre).join(" y ")}</strong>
          </li>
        )}
      </ul>

      <div className="ciclo-corta__linea">
        <div className="ciclo-corta__pista">
          {PASOS.map((p) => {
            const rango = rangoPaso(p, detalle);
            if (!rango) return null;
            const { desde, hasta } = rango;
            const fechas = desde === hasta ? formatDiaMes(desde) : formatRango(desde, hasta);
            const esta = p.ruta === paso?.ruta;
            return (
              <Link
                key={p.ruta}
                to={base + p.ruta}
                className={`ciclo-corta__tramo ciclo-corta__tramo--${estadoPaso(p, detalle)}${
                  esta ? " ciclo-corta__tramo--viendo" : ""
                }`}
                style={{ left: `${pct(desde)}%`, width: `${pct(hasta) + 100 / largo - pct(desde)}%` }}
                aria-label={`${p.nombre} · ${fechas}`}
                title={`${p.nombre} · ${fechas}`}
              />
            );
          })}
          {sesion && (
            <span
              className="ciclo-corta__sesion"
              style={{ left: `${pct(sesion.fecha_inicio)}%` }}
              title={`Esta sesión · ${formatDiaMes(sesion.fecha_inicio)}`}
            />
          )}
          {hoyDentro && (
            <span className="ciclo-corta__hoy" style={{ left: `${pct(hoy)}%` }} title={`Hoy · ${formatDiaMes(hoy)}`} />
          )}
        </div>
        <div className="ciclo-corta__meses" aria-hidden>
          {mesesEntre(ciclo.fecha_inicio, ciclo.fecha_tacto).map((mes) => (
            <span key={mes} style={{ left: `${pct(mes)}%` }}>
              {MES_CORTO.format(new Date(diaDe(mes) * 86_400_000)).replace(".", "")}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
