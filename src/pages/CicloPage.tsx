import {
  Suspense,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import {
  Link,
  Outlet,
  useLocation,
  useNavigate,
  useParams,
} from "react-router-dom";
import { Button } from "@chakra-ui/react";
import { IconChevronLeft, IconChevronRight } from "@tabler/icons-react";
import { getCiclo, getCicloActual } from "@/features/ciclo/cicloService";
import { AvisoServicio } from "@/features/ciclo/components/AvisoServicio";
import { CicloTimeline } from "@/features/ciclo/components/CicloTimeline";
import { CicloUbicacion } from "@/features/ciclo/components/CicloUbicacion";
import type { CicloContexto } from "@/features/ciclo/indicadores";
import {
  diaDe,
  estadoEtapa,
  formatRangoConAnio,
  relativoA,
} from "@/features/ciclo/fechas";
import { PASOS, estadoPaso, ubicar } from "@/features/ciclo/pasos";
import { nombreCiclo, type CicloDetalle } from "@/features/ciclo/types";
import "@/features/ciclo/ciclo.css";

/** Ciclo reproductivo. Arriba, siempre, la banda del ciclo: nombre, otros
 * años, las pestañas (Resumen y una por etapa, en el orden del año) y la
 * línea del ciclo. En el Resumen la línea es el Gantt detallado; en una etapa
 * se pliega a una sola línea que marca la etapa en curso y la que se está
 * viendo. /ciclo es el actual; /ciclo/:id, otro. */
export function CicloPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [detalle, setDetalle] = useState<CicloDetalle | null>(null);
  const [error, setError] = useState("");
  const [revision, setRevision] = useState(0);
  const recargar = useCallback(() => setRevision((r) => r + 1), []);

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
  }, [id, revision]);

  // Cada página del ciclo arranca desde arriba.
  const raiz = useRef<HTMLElement>(null);
  // Y en el celular, la pestaña elegida queda a la vista dentro de su fila.
  useLayoutEffect(() => {
    const main = raiz.current?.closest("main");
    if (main) main.scrollTop = 0;
  }, [pathname]);
  useLayoutEffect(() => {
    const tabs = raiz.current?.querySelector<HTMLElement>(".ciclo-tabs");
    const elegida = tabs?.querySelector<HTMLElement>("[aria-current]");
    if (tabs && elegida) {
      const izquierda = elegida.offsetLeft - tabs.offsetLeft;
      if (
        izquierda < tabs.scrollLeft ||
        izquierda + elegida.offsetWidth > tabs.scrollLeft + tabs.clientWidth
      ) {
        tabs.scrollLeft = izquierda - 16;
      }
    }
  }, [pathname, detalle]);

  if (error) return <p className="status-message error">{error}</p>;
  if (!detalle || (id && detalle.ciclo.id !== Number(id)))
    return <p role="status">Cargando ciclo…</p>;

  const { ciclo, hoy, anterior } = detalle;
  const base = id ? `/ciclo/${id}` : "/ciclo";
  const { paso, sesionId, sesion } = ubicar(
    pathname.slice(base.length),
    detalle,
  );
  const enResumen = !paso && !sesionId;
  const enCurso =
    diaDe(ciclo.fecha_inicio) <= diaDe(hoy) &&
    diaDe(hoy) <= diaDe(ciclo.fecha_tacto);
  const futuro = diaDe(hoy) < diaDe(ciclo.fecha_inicio);
  const etapaActual = detalle.etapas.find(
    (e) => estadoEtapa(e.desde, e.hasta, hoy) === "actual",
  );
  const proxima = detalle.etapas.find(
    (e) => estadoEtapa(e.desde, e.hasta, hoy) === "proxima",
  );
  const contexto: CicloContexto = { detalle, base, recargar };
  // Al pasar de ciclo se queda en la misma pestaña.
  const irA = (cicloId?: number) =>
    navigate(`${cicloId ? `/ciclo/${cicloId}` : "/ciclo"}${paso?.ruta ?? ""}`);

  return (
    <section className="ciclo" ref={raiz}>
      <header className="ciclo-banda">
        <div className="ciclo-banda__cabecera">
          <div className="ciclo-banda__texto">
            <div className="ciclo-banda__nombre">
              <h1>{nombreCiclo(ciclo.anio)}</h1>
              <span
                className={`ciclo-banda__chip${enCurso ? " ciclo-banda__chip--actual" : ""}`}>
                {enCurso ? "Ciclo actual" : futuro ? "Próximo" : "Terminado"}
              </span>
            </div>
            <p className="ciclo__meta">
              {formatRangoConAnio(ciclo.fecha_inicio, ciclo.fecha_tacto)}
              {enCurso &&
                (etapaActual
                  ? ` · ahora: ${etapaActual.nombre.toLowerCase()}`
                  : "") +
                  (proxima
                    ? ` · sigue ${proxima.nombre.toLowerCase()} ${relativoA(proxima.desde, hoy)}`
                    : "")}
            </p>
          </div>
          <nav className="ciclo__nav" aria-label="Otros ciclos">
            {anterior && (
              <Button
                variant="outline"
                bg="var(--panel)"
                size="sm"
                onClick={() => irA(anterior.id)}>
                <IconChevronLeft size={16} stroke={2} />
                {nombreCiclo(anterior.anio)}
              </Button>
            )}
            {id && !enCurso && (
              <Button
                variant="outline"
                bg="var(--panel)"
                size="sm"
                onClick={() => irA()}>
                Ciclo actual
              </Button>
            )}
            {detalle.siguiente_id && (
              <Button
                variant="outline"
                bg="var(--panel)"
                size="sm"
                onClick={() => irA(detalle.siguiente_id!)}>
                {nombreCiclo(ciclo.anio + 1)}
                <IconChevronRight size={16} stroke={2} />
              </Button>
            )}
          </nav>
        </div>

        <nav className="ciclo-tabs" aria-label="Etapas del ciclo">
          <Link
            to={base}
            className="ciclo-tabs__item"
            aria-current={enResumen ? "page" : undefined}>
            Resumen
          </Link>
          {PASOS.map((p) => {
            const ahora = estadoPaso(p, detalle) === "actual";
            return (
              <Link
                key={p.ruta}
                to={base + p.ruta}
                className={`ciclo-tabs__item${ahora ? " ciclo-tabs__item--ahora" : ""}`}
                aria-current={
                  p.ruta === paso?.ruta
                    ? sesionId
                      ? "true"
                      : "page"
                    : undefined
                }
                title={ahora ? `${p.nombre} · en curso` : undefined}>
                {ahora && (
                  <span className="ciclo-tabs__punto" aria-label="En curso" />
                )}
                {p.nombre}
              </Link>
            );
          })}
        </nav>

        {/* Las dos líneas están siempre: al cambiar de pestaña una se pliega y la otra se abre. */}
        <div className="ciclo-lineas">
          <div
            className={`ciclo-plegable${enResumen ? "" : " ciclo-plegable--cerrado"}`}
            inert={!enResumen}>
            <div>
              <CicloTimeline detalle={detalle} base={base} />
            </div>
          </div>
          <div
            className={`ciclo-plegable${enResumen ? " ciclo-plegable--cerrado" : ""}`}
            inert={enResumen}>
            <div>
              <CicloUbicacion
                detalle={detalle}
                base={base}
                paso={paso}
                sesion={sesion}
              />
            </div>
          </div>
        </div>
      </header>

      {enResumen && detalle.aviso && <AvisoServicio aviso={detalle.aviso} />}

      <div className="ciclo-panel">
        {sesionId && (
          <Link to={base + (paso?.ruta ?? "")} className="ciclo-volver">
            <IconChevronLeft size={16} stroke={2.25} aria-hidden />
            {paso ? `Volver a ${paso.nombre}` : "Volver al resumen"}
          </Link>
        )}
        <Suspense fallback={<p role="status">Cargando…</p>}>
          <Outlet context={contexto} />
        </Suspense>
      </div>
    </section>
  );
}
