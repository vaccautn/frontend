import "@/components/ui/gestion.css";
import "./actividad.css";
import { Button, Input, NativeSelect, Skeleton } from "@chakra-ui/react";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { IconArrowRight } from "@tabler/icons-react";
import { getJson } from "@/services/httpClient";
import { getAccessToken } from "@/features/auth";
import { Paginador } from "@/components/ui/Paginador";
import { usePageState } from "@/hooks/usePageState";

type Accion = {
  id: number;
  tipo: string;
  resumen: string;
  creado_en: string;
  usuario_id: number;
  responsable: string;
  entidad: Entidad | null;
  animales: { id: number | null; caravana: string }[];
};
type Entidad = {
  tipo: "animal" | "lote" | "servicio" | "sesion" | "campo";
  id: number;
  nombre: string;
};

const RUTAS: Record<Entidad["tipo"], (id: number) => string> = {
  animal: (id) => `/animal/${id}`,
  lote: (id) => `/potreros/${id}`,
  servicio: (id) => `/servicios/${id}`,
  sesion: (id) => `/sesiones/${id}`,
  campo: () => "/configuracion?seccion=campos",
};
type Respuesta = {
  items: Accion[];
  total: number;
  responsables: { id: number; nombre: string }[];
};
type Filtros = {
  categoria: string;
  usuario_id: string;
  desde: string;
  hasta: string;
};

const SIN_FILTROS: Filtros = {
  categoria: "",
  usuario_id: "",
  desde: "",
  hasta: "",
};

const CATEGORIAS = [
  { id: "animales", label: "Animales" },
  { id: "lotes", label: "Lotes" },
  { id: "servicios", label: "Servicios" },
  { id: "reproduccion", label: "Partos y nacimientos" },
  { id: "evaluaciones", label: "Evaluaciones" },
  { id: "campo", label: "Campo y configuración" },
];

// Registros anteriores al resumen legible: se describen por su tipo.
const RESUMEN_VIEJO: Record<string, string> = {
  ALTA: "dio de alta animales",
  ALTA_TABLA: "dio de alta animales desde la carga en tabla",
  IMPORTACION: "importó una planilla",
  MOVIMIENTO: "movió animales entre lotes",
  PARTO: "registró un parto",
  NACIMIENTO: "registró un nacimiento",
};

const TAMANO = 50;

function diaDe(fecha: Date) {
  const hoy = new Date();
  const ayer = new Date(hoy);
  ayer.setDate(hoy.getDate() - 1);
  if (fecha.toDateString() === hoy.toDateString()) return "Hoy";
  if (fecha.toDateString() === ayer.toDateString()) return "Ayer";
  const texto = fecha.toLocaleDateString("es-AR", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: fecha.getFullYear() === hoy.getFullYear() ? undefined : "numeric",
  });
  return texto.charAt(0).toUpperCase() + texto.slice(1);
}

/** Historial: quién hizo qué, agrupado por día y del más nuevo al más viejo. */
export function ActividadPage() {
  const [pagina, setPagina] = usePageState("actividad.pagina", 0);
  const [filtros, setFiltros] = usePageState<Filtros>(
    "actividad.filtros",
    SIN_FILTROS,
  );
  const [datos, setDatos] = useState<Respuesta | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [revision, setRevision] = useState(0);

  useEffect(() => {
    let cancelled = false;
    const query = new URLSearchParams({
      limit: String(TAMANO),
      offset: String(pagina * TAMANO),
    });
    for (const [clave, valor] of Object.entries(filtros))
      if (valor) query.set(clave, valor);
    void Promise.resolve().then(() => {
      if (cancelled) return;
      setLoading(true);
      setError("");
      getJson<Respuesta>(`/actividad?${query}`, getAccessToken())
        .then((data) => {
          if (!cancelled) setDatos(data);
        })
        .catch(() => {
          if (!cancelled) setError("No se pudo cargar el historial.");
        })
        .finally(() => {
          if (!cancelled) setLoading(false);
        });
    });
    return () => {
      cancelled = true;
    };
  }, [pagina, filtros, revision]);

  const filtrar = (clave: keyof Filtros, valor: string) => {
    setFiltros((prev) => ({ ...prev, [clave]: valor }));
    setPagina(0);
  };
  const hayFiltros = Object.values(filtros).some(Boolean);

  const dias: { dia: string; acciones: Accion[] }[] = [];
  for (const accion of datos?.items ?? []) {
    const dia = diaDe(new Date(accion.creado_en));
    if (dias.at(-1)?.dia !== dia) dias.push({ dia, acciones: [] });
    dias.at(-1)!.acciones.push(accion);
  }

  return (
    <section className="gestion-page">
      <div
        className="gestion-filter gestion-card"
        role="group"
        aria-label="Filtrar historial">
        <label>
          Acción
          <NativeSelect.Root>
            <NativeSelect.Field
              value={filtros.categoria}
              onChange={(e) => filtrar("categoria", e.target.value)}>
              <option value="">Todas</option>
              {CATEGORIAS.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.label}
                </option>
              ))}
            </NativeSelect.Field>
            <NativeSelect.Indicator />
          </NativeSelect.Root>
        </label>
        <label>
          Responsable
          <NativeSelect.Root>
            <NativeSelect.Field
              value={filtros.usuario_id}
              onChange={(e) => filtrar("usuario_id", e.target.value)}>
              <option value="">Todos</option>
              {datos?.responsables.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.nombre}
                </option>
              ))}
            </NativeSelect.Field>
            <NativeSelect.Indicator />
          </NativeSelect.Root>
        </label>
        <label>
          Desde
          <Input
            type="date"
            value={filtros.desde}
            max={filtros.hasta || undefined}
            onChange={(e) => filtrar("desde", e.target.value)}
          />
        </label>
        <label>
          Hasta
          <Input
            type="date"
            value={filtros.hasta}
            min={filtros.desde || undefined}
            onChange={(e) => filtrar("hasta", e.target.value)}
          />
        </label>
        {hayFiltros && (
          <Button
            colorPalette="brand"
            variant="outline"
            type="button"
            onClick={() => {
              setFiltros(SIN_FILTROS);
              setPagina(0);
            }}>
            Limpiar filtros
          </Button>
        )}
      </div>

      {error && (
        <p role="alert">
          {error}{" "}
          <Button
            colorPalette="brand"
            variant="outline"
            type="button"
            onClick={() => setRevision((v) => v + 1)}>
            Reintentar
          </Button>
        </p>
      )}
      {loading && !datos ? (
        <div role="status" aria-busy="true">
          <span className="sr-only">Cargando historial…</span>
          <div className="historial__lista">
            {[0, 1, 2, 3, 4].map((i) => (
              <div key={i} className="historial__item">
                <Skeleton height="1rem" />
                <Skeleton height="1rem" width="70%" />
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div aria-busy={loading}>
          {!dias.length && !error && (
            <p>
              {hayFiltros
                ? "No hay actividad con esos filtros."
                : "No hay actividad registrada todavía."}
            </p>
          )}
          {dias.map(({ dia, acciones }) => (
            <section key={dia} className="historial__dia">
              <h2>{dia}</h2>
              <ol className="historial__lista">
                {acciones.map((a) => (
                  <li key={a.id} className="historial__item">
                    <time dateTime={a.creado_en}>
                      {new Date(a.creado_en).toLocaleTimeString("es-AR", {
                        hour: "2-digit",
                        minute: "2-digit",
                        hourCycle: "h23",
                      })}
                    </time>
                    <div>
                      <p>
                        <strong>{a.responsable}</strong>{" "}
                        {a.resumen || RESUMEN_VIEJO[a.tipo] || "hizo un cambio"}
                      </p>
                      {a.entidad && (
                        <Link
                          className="historial__entidad"
                          to={RUTAS[a.entidad.tipo](a.entidad.id)}>
                          Ver {a.entidad.nombre}
                          <IconArrowRight
                            size={14}
                            stroke={1.75}
                            aria-hidden="true"
                          />
                        </Link>
                      )}
                      {a.animales.length > 0 && (
                        <details>
                          <summary>
                            Ver los {a.animales.length} animales
                          </summary>
                          <p className="historial__caravanas">
                            {a.animales.map((animal, i) => (
                              <span key={`${animal.caravana}-${i}`}>
                                {i > 0 && ", "}
                                {animal.id ? (
                                  <Link to={RUTAS.animal(animal.id)}>
                                    {animal.caravana}
                                  </Link>
                                ) : (
                                  animal.caravana
                                )}
                              </span>
                            ))}
                          </p>
                        </details>
                      )}
                    </div>
                  </li>
                ))}
              </ol>
            </section>
          ))}
          <Paginador
            pagina={pagina}
            total={datos?.total ?? 0}
            tamano={TAMANO}
            onChange={setPagina}
          />
        </div>
      )}
    </section>
  );
}
