import { Suspense, useCallback, useEffect, useState } from "react";
import { NavLink, Outlet, useLocation, useNavigate, useParams } from "react-router-dom";
import { Button } from "@chakra-ui/react";
import { IconChevronLeft, IconChevronRight } from "@tabler/icons-react";
import { getCiclo, getCicloActual } from "@/features/ciclo/cicloService";
import { AvisoServicio } from "@/features/ciclo/components/AvisoServicio";
import type { CicloContexto } from "@/features/ciclo/indicadores";
import { diaDe, estadoEtapa, formatRangoConAnio, relativoA } from "@/features/ciclo/fechas";
import { nombreCiclo, type CicloDetalle } from "@/features/ciclo/types";
import "@/features/ciclo/ciclo.css";

const PESTANAS = [
  { ruta: "", label: "Resumen" },
  { ruta: "/sesiones", label: "Sesiones" },
  { ruta: "/paricion", label: "Parición" },
  { ruta: "/servicio", label: "Servicio y tacto" },
];

/** Ciclo reproductivo: encabezado con la navegación entre años y una
 * pestaña por cosa que vive dentro del ciclo (resumen, sesiones, servicio).
 * /ciclo es el actual; /ciclo/:id, uno anterior o el siguiente. */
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
  // Al pasar de ciclo se queda en la misma pestaña.
  const pestana = PESTANAS.find((p) => p.ruta && pathname.startsWith(base + p.ruta))?.ruta ?? "";
  const enCurso =
    diaDe(ciclo.fecha_inicio) <= diaDe(hoy) && diaDe(hoy) <= diaDe(ciclo.fecha_tacto);
  const etapaActual = detalle.etapas.find(
    (e) => estadoEtapa(e.desde, e.hasta, hoy) === "actual",
  );
  const proxima = detalle.etapas.find(
    (e) => estadoEtapa(e.desde, e.hasta, hoy) === "proxima",
  );
  const contexto: CicloContexto = { detalle, base, recargar };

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
            <Button variant="outline" bg="var(--panel)" size="sm" onClick={() => navigate(`/ciclo/${anterior.id}${pestana}`)}>
              <IconChevronLeft size={16} stroke={2} />
              {nombreCiclo(anterior.anio)}
            </Button>
          )}
          {id && !enCurso && (
            <Button variant="outline" bg="var(--panel)" size="sm" onClick={() => navigate(`/ciclo${pestana}`)}>
              Ciclo actual
            </Button>
          )}
          {detalle.siguiente_id && (
            <Button variant="outline" bg="var(--panel)" size="sm" onClick={() => navigate(`/ciclo/${detalle.siguiente_id}${pestana}`)}>
              {nombreCiclo(ciclo.anio + 1)}
              <IconChevronRight size={16} stroke={2} />
            </Button>
          )}
        </nav>
      </header>

      {detalle.aviso && <AvisoServicio aviso={detalle.aviso} />}

      <nav className="ciclo-pestanas" aria-label="Secciones del ciclo">
        {PESTANAS.map(({ ruta, label }) => (
          <NavLink key={label} to={base + ruta} end={!ruta} className="ciclo-pestanas__item">
            {label}
          </NavLink>
        ))}
      </nav>

      <Suspense fallback={<p role="status">Cargando…</p>}>
        <Outlet context={contexto} />
      </Suspense>
    </section>
  );
}
