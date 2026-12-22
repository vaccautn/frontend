import { useMemo, type MouseEvent } from "react";
import { useNavigate } from "react-router-dom";
import { Tabla, type ColumnaTabla } from "@/components/ui/Tabla";
import type { Animal } from "../types";
import type { LoteFiltroOption } from "./AnimalesFiltros";
import { formatFecha, formatMomento } from "../utils/formatDate";
import { nivelCC, type NivelCC } from "../utils/ccColor";
import { labelsDeCategorias } from "../constants";
import { formatCC } from "@/features/configuracion/escalaCC";

// Mismo criterio que DashboardHistograma/MiniHistogramaCC/RodeoListaAnimales:
// color por nivel de alerta mes-dependiente, no por el valor de CC en sí.
const NIVEL_COLORS: Record<NivelCC, string> = {
  critico: "#c94c4c",
  atencion: "#e0a83e",
  normal: "#4a9163",
};

function colorPorNivelCC(valorCc: number, fechaCc: string | null): string {
  return NIVEL_COLORS[nivelCC(valorCc, fechaCc ?? new Date().toISOString())];
}

export type CcAnimal = {
  valor_cc: number | null;
  escala_min: number;
  escala_max: number;
  fecha_cc: string | null;
};

type Props = {
  animales: Animal[];
  lotePorId: ReadonlyMap<number, LoteFiltroOption>;
  ccPorAnimal?: ReadonlyMap<number, CcAnimal>;
  onLoteNombreClick?: (loteId: number) => void;
  loading?: boolean;
  error?: string;
  seleccionados?: ReadonlySet<number>;
  onSeleccionar?: (id: number) => void;
  /** Recibe los ids seleccionables de la página, o [] para limpiar. */
  onSeleccionarTodos?: (ids: number[]) => void;
};

export function AnimalesTabla({
  animales,
  lotePorId,
  ccPorAnimal,
  onLoteNombreClick,
  loading = false,
  error = "",
  seleccionados,
  onSeleccionar,
  onSeleccionarTodos,
}: Props) {
  const navigate = useNavigate();

  const handleLoteClick = (event: MouseEvent, loteId: number | null) => {
    if (!onLoteNombreClick || loteId === null) return;
    event.stopPropagation();
    onLoteNombreClick(loteId);
  };

  // Ordenada por fecha de alta, la más reciente arriba (así la devuelve el backend).
  const columnas: ColumnaTabla<Animal>[] = [
    { key: "caravana", header: "Caravana", render: (a) => a.caravana ?? "—" },
    {
      key: "alta",
      header: "Alta",
      className: "animales-table__alta",
      render: (a) => formatMomento(a.creado_en),
    },
    { key: "sexo", header: "Sexo", render: (a) => a.sexo },
    {
      key: "nacimiento",
      header: "Fecha de nacimiento",
      render: (a) => (a.fecha_nacimiento ? formatFecha(a.fecha_nacimiento) : "—"),
    },
    {
      key: "lote",
      header: "Lote",
      render: (a) => {
        if (a.lote_id === null) return "Sin lote";
        const lote = lotePorId.get(a.lote_id);
        return (
          <span
            onClick={(event) => handleLoteClick(event, a.lote_id)}
            style={
              onLoteNombreClick
                ? { cursor: "pointer", color: "var(--accent-strong)", fontWeight: 600 }
                : undefined
            }>
            {lote?.nombre ?? "—"}
          </span>
        );
      },
    },
    {
      key: "categoria-lote",
      header: "Categoría del lote",
      render: (a) => {
        const lote = a.lote_id !== null ? lotePorId.get(a.lote_id) : undefined;
        return lote ? labelsDeCategorias(lote.categorias) : "—";
      },
    },
    {
      key: "cc",
      header: "CC",
      render: (a) => {
        const cc = ccPorAnimal?.get(a.id);
        return (
          <span
            style={{
              fontWeight: 700,
              color: cc?.valor_cc != null ? colorPorNivelCC(cc.valor_cc, cc.fecha_cc) : undefined,
            }}>
            {formatCC(cc?.valor_cc, 1)}
          </span>
        );
      },
    },
    { key: "estado", header: "Estado", render: (a) => a.estado },
  ];

  const seleccionables = useMemo(
    () => new Set(animales.filter((a) => a.estado === "ACTIVO").map((a) => a.id)),
    [animales],
  );

  return (
    <Tabla
      columnas={columnas}
      filas={animales}
      obtenerKey={(a) => a.id}
      onFilaClick={(a) => navigate(`/animal/${a.id}`)}
      ariaLabelFila={(a) => `Ver detalle de ${a.caravana ?? `animal #${a.id}`}`}
      loading={loading}
      error={error}
      mensajeVacio="No se encontraron animales con los filtros aplicados."
      seleccion={
        onSeleccionar
          ? {
              seleccionados: seleccionados ?? new Set(),
              seleccionables,
              obtenerId: (a) => a.id,
              onSeleccionar,
              onSeleccionarTodos,
            }
          : undefined
      }
    />
  );
}
