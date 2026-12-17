import { Suspense, useCallback, useEffect, useState } from "react";
import { Link, Outlet, useLocation, useNavigate, useParams } from "react-router-dom";
import { Button } from "@chakra-ui/react";
import { IconCheck, IconChevronLeft, IconChevronRight } from "@tabler/icons-react";
import { getCiclo, getCicloActual } from "@/features/ciclo/cicloService";
import { AvisoServicio } from "@/features/ciclo/components/AvisoServicio";
import type { CicloContexto } from "@/features/ciclo/indicadores";
import { diaDe, estadoEtapa, formatDiaMes, formatRango, formatRangoConAnio, relativoA, type EstadoEtapa } from "@/features/ciclo/fechas";
import { PASOS, pasoDeMomento, type Paso } from "@/features/ciclo/pasos";
import { nombreCiclo, type CicloDetalle } from "@/features/ciclo/types";
import "@/features/ciclo/ciclo.css";

const ESTADO_PASO: Record<EstadoEtapa, string> = { pasada: "Hecha", actual: "Hoy", proxima: "Próxima" };

const plural = (n: number, uno: string, varios: string) => `${n} ${n === 1 ? uno : varios}`;

/** Ciclo reproductivo en tres niveles: la banda del ciclo (con la navegación
 * entre años), los pasos del ciclo en el orden del año y el panel del paso
 * elegido, unido a su pestaña. /ciclo es el actual; /ciclo/:id, otro. */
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

  if (error) return <p className="status-message error">{error}</p>;
  if (!detalle || (id && detalle.ciclo.id !== Number(id))) return <p role="status">Cargando ciclo…</p>;

  const { ciclo, hoy, anterior } = detalle;
  const base = id ? `/ciclo/${id}` : "/ciclo";
  // Paso elegido; el detalle de una sesión marca el paso de su momento.
  const resto = pathname.slice(base.length);
  const sesionId = /^\/sesiones\/(\d+)/.exec(resto)?.[1];
  const activo = sesionId
    ? (pasoDeMomento(detalle.sesiones.find((s) => s.id === Number(sesionId))?.momento)?.ruta ?? "")
    : (PASOS.find((p) => resto.startsWith(p.ruta))?.ruta ?? "");
  const enCurso = diaDe(ciclo.fecha_inicio) <= diaDe(hoy) && diaDe(hoy) <= diaDe(ciclo.fecha_tacto);
  const futuro = diaDe(hoy) < diaDe(ciclo.fecha_inicio);
  const etapaActual = detalle.etapas.find((e) => estadoEtapa(e.desde, e.hasta, hoy) === "actual");
  const proxima = detalle.etapas.find((e) => estadoEtapa(e.desde, e.hasta, hoy) === "proxima");
  const contexto: CicloContexto = { detalle, base, recargar };
  // Al pasar de ciclo se queda en el mismo paso.
  const irA = (cicloId?: number) => navigate(`${cicloId ? `/ciclo/${cicloId}` : "/ciclo"}${activo}`);

  return (
    <section className="ciclo">
      <header className="ciclo-banda">
        <div className="ciclo-banda__texto">
          <span className="ciclo__eyebrow">Ciclo reproductivo</span>
          <div className="ciclo-banda__nombre">
            <h1>{nombreCiclo(ciclo.anio)}</h1>
            <span className={`ciclo-banda__chip${enCurso ? " ciclo-banda__chip--actual" : ""}`}>
              {enCurso ? "Ciclo actual" : futuro ? "Próximo" : "Terminado"}
            </span>
          </div>
          <p className="ciclo__meta">
            {formatRangoConAnio(ciclo.fecha_inicio, ciclo.fecha_tacto)}
            {enCurso &&
              (etapaActual ? ` · ahora: ${etapaActual.nombre.toLowerCase()}` : "") +
                (proxima ? ` · sigue ${proxima.nombre.toLowerCase()} ${relativoA(proxima.desde, hoy)}` : "")}
          </p>
        </div>
        <nav className="ciclo__nav" aria-label="Otros ciclos">
          {anterior && (
            <Button variant="outline" bg="var(--panel)" size="sm" onClick={() => irA(anterior.id)}>
              <IconChevronLeft size={16} stroke={2} />
              {nombreCiclo(anterior.anio)}
            </Button>
          )}
          {id && !enCurso && (
            <Button variant="outline" bg="var(--panel)" size="sm" onClick={() => irA()}>
              Ciclo actual
            </Button>
          )}
          {detalle.siguiente_id && (
            <Button variant="outline" bg="var(--panel)" size="sm" onClick={() => irA(detalle.siguiente_id!)}>
              {nombreCiclo(ciclo.anio + 1)}
              <IconChevronRight size={16} stroke={2} />
            </Button>
          )}
        </nav>
        {activo === "" ? (
          <span className="ciclo-banda__resumen ciclo-banda__resumen--activo">Estás en el resumen del ciclo</span>
        ) : (
          <Link to={base} className="ciclo-banda__resumen">
            Ver resumen del ciclo
          </Link>
        )}
      </header>

      {detalle.aviso && <AvisoServicio aviso={detalle.aviso} />}

      <div className="ciclo-marco">
        <nav className="ciclo-pasos" aria-label="Etapas del ciclo">
          <Link
            to={base}
            className="ciclo-pasos__item ciclo-pasos__item--resumen"
            aria-current={activo === "" ? "page" : undefined}>
            <span className="ciclo-pasos__estado">Todo el ciclo</span>
            <strong>Resumen</strong>
          </Link>
          <ol className="ciclo-pasos__lista">
            {PASOS.map((paso, i) => (
              <li key={paso.ruta}>
                <PasoLink paso={paso} numero={i + 1} detalle={detalle} base={base} activo={activo === paso.ruta} />
              </li>
            ))}
          </ol>
        </nav>
        <div className={`ciclo-panel${activo === "" ? " ciclo-panel--resumen" : ""}`}>
          <Suspense fallback={<p role="status">Cargando…</p>}>
            <Outlet context={contexto} />
          </Suspense>
        </div>
      </div>
    </section>
  );
}

function PasoLink({
  paso,
  numero,
  detalle,
  base,
  activo,
}: {
  paso: Paso;
  numero: number;
  detalle: CicloDetalle;
  base: string;
  activo: boolean;
}) {
  const etapas = detalle.etapas.filter((e) => paso.etapas.includes(e.clave));
  const desde = etapas[0]?.desde;
  const hasta = etapas[etapas.length - 1]?.hasta;
  const estado = desde && hasta ? estadoEtapa(desde, hasta, detalle.hoy) : "proxima";
  const fecha = !desde || !hasta ? "" : desde === hasta ? formatDiaMes(desde) : formatRango(desde, hasta);
  let dato = "";
  if (paso.momento) {
    const n = detalle.sesiones.filter((s) => s.momento === paso.momento && s.estado !== "CANCELADA").length;
    dato = n ? plural(n, "sesión", "sesiones") : "sin sesiones";
  } else if (paso.etapas.includes("SERVICIO")) {
    const n = detalle.servicios.filter((s) => s.servicio.estado !== "CANCELADO").length;
    dato = n ? plural(n, "servicio", "servicios") : "sin definir";
  }

  return (
    <Link
      to={base + paso.ruta}
      className={`ciclo-pasos__item ciclo-pasos__item--${estado}`}
      aria-current={activo ? "page" : undefined}>
      <span className="ciclo-pasos__estado">
        {estado === "pasada" ? (
          <IconCheck size={14} stroke={3} aria-hidden />
        ) : (
          <span className="ciclo-pasos__punto" aria-hidden />
        )}
        {numero}
        <span className={estado === "actual" ? undefined : "ciclo-pasos__largo"}> · {ESTADO_PASO[estado]}</span>
      </span>
      <strong>
        <span className="ciclo-pasos__largo">{paso.nombre}</span>
        <span className="ciclo-pasos__corto">{paso.corto}</span>
      </strong>
      <span className="ciclo-pasos__dato">{[fecha, dato].filter(Boolean).join(" · ")}</span>
    </Link>
  );
}
