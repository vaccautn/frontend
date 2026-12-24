import { useEffect, useMemo, useState } from "react";
import { MovimientoAnimales } from "@/features/animales/components/MovimientoAnimales";
import { Paginador } from "@/components/ui/Paginador";
import type { CcAnimal } from "@/features/animales/components/AnimalesTabla";
import { usePotreroDetalleContexto } from "@/features/lotes/contexto";
import type { LoteOption } from "@/features/lotes/types";
import { getAnimalesPagina } from "@/features/animales/services/animalesService";
import { AnimalesFiltros } from "@/features/animales/components/AnimalesFiltros";
import { AnimalesTabla } from "@/features/animales/components/AnimalesTabla";
import { rangoDeAlta, type FiltroAlta } from "@/features/animales/utils/filtroAlta";
import type { Animal, CategoriaAnimal, EstadoFiltro } from "@/features/animales/types";

const TAMANO_PAGINA = 20;
const DEBOUNCE_MS = 300;

/** Tabla de animales de un potrero puntual (con filtros, movimiento masivo
 * a otro potrero y paginación) — el contenido de la tab "Animales" del
 * detalle de un potrero. Potrero fijo: no hace falta selector para cambiar
 * a otro (a diferencia de la vieja tab "Animales" de nivel superior). */
export function RodeoPotreroAnimales() {
  const { loteId, lotesOptions, loadingLotes, refetchLotes, refetchDashboard } =
    usePotreroDetalleContexto();
  const [busquedaCaravana, setBusquedaCaravana] = useState("");
  const [busquedaCaravanaDebounced, setBusquedaCaravanaDebounced] = useState("");
  const [categoriaLote, setCategoriaLote] = useState<CategoriaAnimal | null>(null);
  const [estado, setEstado] = useState<EstadoFiltro | null>("ACTIVO");
  const [alta, setAlta] = useState<FiltroAlta | null>(null);
  // {clave, pagina}: la página solo es válida para la combinación de filtros
  // con la que se guardó — si cambian, cae a 0 sin necesitar un efecto aparte.
  const [paginacion, setPaginacion] = useState({ clave: "", pagina: 0 });

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setBusquedaCaravanaDebounced(busquedaCaravana);
    }, DEBOUNCE_MS);
    return () => window.clearTimeout(timer);
  }, [busquedaCaravana]);

  const lotePorId = useMemo(() => {
    const map = new Map<number, LoteOption>();
    lotesOptions.forEach((l) => map.set(l.id, l));
    return map;
  }, [lotesOptions]);

  const [seleccionados, setSeleccionados] = useState<Set<number>>(new Set());
  const [revision, setRevision] = useState(0);
  const [animales, setAnimales] = useState<Animal[]>([]);
  const [loadingAnimales, setLoadingAnimales] = useState(true);
  const [errorAnimales, setErrorAnimales] = useState("");
  const [total, setTotal] = useState(0);
  const [ccPorAnimal, setCcPorAnimal] = useState<Map<number, CcAnimal>>(new Map());

  const claveFiltros = JSON.stringify([estado, busquedaCaravanaDebounced, categoriaLote, alta]);
  const pagina = paginacion.clave === claveFiltros ? paginacion.pagina : 0;
  const cambiarPagina = (value: number) => setPaginacion({ clave: claveFiltros, pagina: value });

  useEffect(() => {
    let cancelled = false;
    void Promise.resolve().then(() => {
      if (cancelled) return;
      setSeleccionados(new Set());
      setLoadingAnimales(true);
      setErrorAnimales("");
      getAnimalesPagina(
        {
          ...(estado ? { estado } : {}),
          ...(busquedaCaravanaDebounced ? { caravana: busquedaCaravanaDebounced } : {}),
          lote_id: loteId,
          ...rangoDeAlta(alta),
        },
        pagina,
        categoriaLote,
        TAMANO_PAGINA,
      )
        .then((data) => {
          if (!cancelled) {
            setAnimales(data.items);
            setTotal(data.total);
            setCcPorAnimal(
              new Map(Object.entries(data.cc).map(([id, cc]) => [Number(id), cc])),
            );
          }
        })
        .catch(() => {
          if (!cancelled) setErrorAnimales("No se pudieron cargar los animales. Intentá nuevamente.");
        })
        .finally(() => {
          if (!cancelled) setLoadingAnimales(false);
        });
    });
    return () => {
      cancelled = true;
    };
  }, [loteId, estado, busquedaCaravanaDebounced, categoriaLote, alta, pagina, revision]);

  return (
    <div className="rodeo-dashboard-full">
      <div className="rodeo-dashboard-full__inner">
        <div className="right-col">
          <div className="rodeo-dashboard-full__tabla-card">
            <div className="rodeo-dashboard-full__tabla-header">
              <div className="rodeo-dashboard-full__tabla-header-top">
                <AnimalesFiltros
                  caravanaInput={busquedaCaravana}
                  estado={estado}
                  categoriaLote={categoriaLote}
                  alta={alta}
                  lotes={lotesOptions}
                  loadingLotes={loadingLotes}
                  onCaravanaChange={setBusquedaCaravana}
                  onEstadoChange={setEstado}
                  onCategoriaLoteChange={setCategoriaLote}
                  onAltaChange={setAlta}
                  camposVisibles={["caravana", "categoria", "estado", "alta"]}
                />
              </div>
            </div>

            <MovimientoAnimales
              animales={animales.filter((a) => seleccionados.has(a.id))}
              lotes={lotesOptions}
              onMovidos={() => {
                setSeleccionados(new Set());
                setRevision((r) => r + 1);
                refetchLotes();
                refetchDashboard();
              }}
              onLimpiar={() => setSeleccionados(new Set())}
            />
            <AnimalesTabla
              seleccionados={seleccionados}
              onSeleccionar={(id) =>
                setSeleccionados((prev) => {
                  const next = new Set(prev);
                  if (next.has(id)) next.delete(id);
                  else next.add(id);
                  return next;
                })
              }
              onSeleccionarTodos={(ids) => setSeleccionados(new Set(ids))}
              animales={animales}
              lotePorId={lotePorId}
              ccPorAnimal={ccPorAnimal}
              loading={loadingAnimales}
              error={errorAnimales}
            />
            <Paginador pagina={pagina} total={total} tamano={TAMANO_PAGINA} onChange={cambiarPagina} />
          </div>
        </div>
      </div>
    </div>
  );
}
