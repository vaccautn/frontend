import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { IconArrowDown, IconArrowUp } from "@tabler/icons-react";
import "@/components/ui/ficha.css";
import { Tabla, type ColumnaTabla } from "@/components/ui/Tabla";
import { getMovimientosLote } from "@/features/mapa/services/mapaService";
import type { MovimientoLote } from "@/features/mapa/types";

const FILTROS = [
  { valor: null, label: "Todos" },
  { valor: "INGRESO", label: "Ingresos" },
  { valor: "EGRESO", label: "Egresos" },
] as const;

const FECHA = new Intl.DateTimeFormat("es-AR", { day: "numeric", month: "short", year: "numeric" });

const COLUMNAS: ColumnaTabla<MovimientoLote>[] = [
  { key: "fecha", header: "Fecha", render: (m) => FECHA.format(new Date(m.fecha)) },
  {
    key: "tipo",
    header: "Movimiento",
    render: (m) =>
      m.tipo === "INGRESO" ? (
        <span className="estado-pill estado-pill--exito potrero-movimientos__tipo">
          <IconArrowDown size={13} stroke={2} aria-hidden="true" />
          Ingreso
        </span>
      ) : (
        <span className="estado-pill estado-pill--aviso potrero-movimientos__tipo">
          <IconArrowUp size={13} stroke={2} aria-hidden="true" />
          Egreso
        </span>
      ),
  },
  {
    key: "animales",
    header: "Animales",
    render: (m) => (
      <>
        <strong>{m.cantidad}</strong> {m.cantidad === 1 ? "animal" : "animales"}
      </>
    ),
  },
  {
    key: "lotes",
    header: "Desde / hacia",
    render: (m) => `${m.tipo === "INGRESO" ? "desde" : "hacia"} ${m.lotes.join(", ")}`,
  },
];

/** Traslados que entraron y salieron del potrero. */
export function PotreroMovimientos({ loteId }: { loteId: number }) {
  const [movimientos, setMovimientos] = useState<MovimientoLote[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [filtro, setFiltro] = useState<MovimientoLote["tipo"] | null>(null);

  useEffect(() => {
    let activo = true;
    getMovimientosLote(loteId)
      .then((data) => {
        if (activo) setMovimientos(data);
      })
      .catch(() => {
        if (activo) setError("No se pudieron cargar los movimientos.");
      })
      .finally(() => {
        if (activo) setLoading(false);
      });
    return () => {
      activo = false;
    };
  }, [loteId]);

  const visibles = filtro ? movimientos.filter((m) => m.tipo === filtro) : movimientos;

  return (
    <section className="potrero-movimientos" aria-labelledby="potrero-movimientos-titulo">
      <div className="potrero-movimientos__header">
        <h2 id="potrero-movimientos-titulo">Movimientos del potrero</h2>
        <div className="potrero-movimientos__filtros" role="group" aria-label="Filtrar movimientos">
          {FILTROS.map(({ valor, label }) => (
            <button
              key={label}
              type="button"
              aria-pressed={filtro === valor}
              onClick={() => setFiltro(valor)}>
              {label}
            </button>
          ))}
        </div>
      </div>
      <Tabla
        columnas={COLUMNAS}
        filas={visibles}
        obtenerKey={(m) => m.id}
        loading={loading}
        error={error}
        mensajeVacio="Todavía no hay movimientos registrados."
      />
      <div className="potrero-movimientos__pie">
        <span>
          {visibles.length > 0 &&
            `${visibles.length} ${visibles.length === 1 ? "movimiento" : "movimientos"}`}
        </span>
        <Link to={`/potreros/${loteId}/animales`}>Registrar movimiento</Link>
      </div>
    </section>
  );
}
