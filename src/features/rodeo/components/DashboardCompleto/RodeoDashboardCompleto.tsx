import { MovimientoAnimales } from "@/features/animales/components/MovimientoAnimales";
import { Paginador } from "@/components/ui/Paginador";
import { usePageState } from "@/hooks/usePageState";
import type { CcAnimal } from "@/features/animales/components/AnimalesTabla";
import { useEffect, useMemo, useState } from "react";
import type { LoteOption } from "@/features/lotes/types";
import { getAnimalesPagina } from "@/features/animales/services/animalesService";
import { AnimalesFiltros } from "@/features/animales/components/AnimalesFiltros";
import { AnimalesTabla } from "@/features/animales/components/AnimalesTabla";
import {
  rangoDeAlta,
  type FiltroAlta,
} from "@/features/animales/utils/filtroAlta";
import type {
  Animal,
  CategoriaAnimal,
  EstadoFiltro,
} from "@/features/animales/types";
import type { LotePotreroFeature } from "@/features/mapa/types";

import { RodeoLoteSelector } from "./RodeoLoteSelector";

const TAMANO_PAGINA = 20;

type Props = {
  features: LotePotreroFeature[];
  lotesOptions: LoteOption[];
  loadingLotes: boolean;
  loteSeleccionadoId: number | null;
  onLoteClick: (loteId: number) => void;
  onClearSeleccion: () => void;
  busquedaCaravana: string;
  busquedaCaravanaDebounced: string;
  categoriaLote: CategoriaAnimal | null;
  onCaravanaChange: (value: string) => void;
  onCategoriaLoteChange: (value: CategoriaAnimal | null) => void;
  onVolverAlMapa: () => void;
};

export function RodeoDashboardCompleto({
  features,
  lotesOptions,
  loadingLotes,
  loteSeleccionadoId,
  onLoteClick,
  onClearSeleccion,
  busquedaCaravana,
  busquedaCaravanaDebounced,
  categoriaLote,
  onCaravanaChange,
  onCategoriaLoteChange,
  onVolverAlMapa,
}: Props) {
  const [estado, setEstado] = usePageState<EstadoFiltro | null>(
    "rodeo.estado",
    "ACTIVO",
  );
  const [alta, setAlta] = useState<FiltroAlta | null>(null);

  const lotePorId = useMemo(() => {
    const map = new Map<number, LoteOption>();
    lotesOptions.forEach((l) => map.set(l.id, l));
    return map;
  }, [lotesOptions]);

  const lotes = useMemo(() => features.map((f) => f.properties), [features]);
  const totalAnimalesRodeo = useMemo(
    () => lotes.reduce((suma, l) => suma + l.cantidad_animales, 0),
    [lotes],
  );

  const [seleccionados, setSeleccionados] = useState<Set<number>>(new Set());
  const [revision, setRevision] = useState(0);
  const [animales, setAnimales] = useState<Animal[]>([]);
  const [loadingAnimales, setLoadingAnimales] = useState(true);
  const [errorAnimales, setErrorAnimales] = useState("");
  const [total, setTotal] = useState(0);
  const [ccPorAnimal, setCcPorAnimal] = useState<Map<number, CcAnimal>>(
    new Map(),
  );
  const [paginacion, setPaginacion] = usePageState("rodeo.pagina", {
    key: "",
    pagina: 0,
  });
  const filtroKey = JSON.stringify([
    estado,
    busquedaCaravanaDebounced,
    loteSeleccionadoId,
    categoriaLote,
    alta,
  ]);
  const pagina = paginacion.key === filtroKey ? paginacion.pagina : 0;
  const cambiarPagina = (value: number) =>
    setPaginacion({ key: filtroKey, pagina: value });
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
          ...(busquedaCaravanaDebounced
            ? { caravana: busquedaCaravanaDebounced }
            : {}),
          ...(loteSeleccionadoId !== null
            ? { lote_id: loteSeleccionadoId }
            : {}),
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
              new Map(
                Object.entries(data.cc).map(([id, cc]) => [Number(id), cc]),
              ),
            );
          }
        })
        .catch(() => {
          if (!cancelled)
            setErrorAnimales(
              "No se pudieron cargar los animales. Intent? nuevamente.",
            );
        })
        .finally(() => {
          if (!cancelled) setLoadingAnimales(false);
        });
    });
    return () => {
      cancelled = true;
    };
  }, [
    estado,
    busquedaCaravanaDebounced,
    loteSeleccionadoId,
    categoriaLote,
    alta,
    pagina,
    revision,
  ]);
  const animalesFiltrados = animales;

  const handleLoteNombreClick = (loteIdClickeado: number) => {
    onLoteClick(loteIdClickeado);
    onVolverAlMapa();
  };

  return (
    <div className="rodeo-dashboard-full">
      <div className="rodeo-dashboard-full__inner">
        {/* Las estadísticas del rodeo están en Inicio. El mapa en sí vive en
            la pestaña Lotes (RodeoMapa). */}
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
                  onCaravanaChange={onCaravanaChange}
                  onEstadoChange={setEstado}
                  onCategoriaLoteChange={onCategoriaLoteChange}
                  onAltaChange={setAlta}
                  camposVisibles={["caravana", "categoria", "estado", "alta"]}>
                  <RodeoLoteSelector
                    lotes={lotes}
                    loteSeleccionadoId={loteSeleccionadoId}
                    totalAnimales={totalAnimalesRodeo}
                    onSelect={(id) =>
                      id === null ? onClearSeleccion() : onLoteClick(id)
                    }
                  />
                </AnimalesFiltros>
              </div>
            </div>

            <MovimientoAnimales
              animales={animales.filter((a) => seleccionados.has(a.id))}
              lotes={lotesOptions}
              onMovidos={() => {
                setSeleccionados(new Set());
                setRevision((r) => r + 1);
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
              animales={animalesFiltrados}
              lotePorId={lotePorId}
              ccPorAnimal={ccPorAnimal}
              onLoteNombreClick={handleLoteNombreClick}
              loading={loadingAnimales}
              error={errorAnimales}
            />
            {/* Al final: sticky respecto del scroll de .rodeo-dashboard-full,
                para que quede fija al fondo mientras se scrollea la tabla. */}
            <Paginador
              pagina={pagina}
              total={total}
              tamano={TAMANO_PAGINA}
              onChange={cambiarPagina}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
