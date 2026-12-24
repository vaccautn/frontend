import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { IconArrowDown, IconArrowUp } from "@tabler/icons-react";
import "@/components/ui/ficha.css";
import { Paginador } from "@/components/ui/Paginador";
import { Tabla, type ColumnaTabla } from "@/components/ui/Tabla";
import { getMovimientosLote } from "@/features/mapa/services/mapaService";
import type { MovimientoLote } from "@/features/mapa/types";

const TAMANO_PAGINA = 20;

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
  const [total, setTotal] = useState(0);
  const [consulta, setConsulta] = useState<{
    tipo: MovimientoLote["tipo"] | null;
    pagina: number;
  }>({ tipo: null, pagina: 0 });
  const { tipo, pagina } = consulta;

  const consultar = (nueva: typeof consulta) => {
    if (nueva.tipo === tipo && nueva.pagina === pagina) return;
    setLoading(true);
    setError("");
    setConsulta(nueva);
  };

  useEffect(() => {
    let activo = true;
    getMovimientosLote(loteId, pagina, TAMANO_PAGINA, tipo)
      .then((data) => {
        if (!activo) return;
        setMovimientos(data.items);
        setTotal(data.total);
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
  }, [loteId, pagina, tipo]);

  return (
    <section className="potrero-movimientos" aria-labelledby="potrero-movimientos-titulo">
      <div className="potrero-movimientos__header">
        <h2 id="potrero-movimientos-titulo">Movimientos del potrero</h2>
        <div className="potrero-movimientos__filtros" role="group" aria-label="Filtrar movimientos">
          {FILTROS.map(({ valor, label }) => (
            <button
              key={label}
              type="button"
              aria-pressed={tipo === valor}
              onClick={() => consultar({ tipo: valor, pagina: 0 })}>
              {label}
            </button>
          ))}
        </div>
      </div>
      <Tabla
        columnas={COLUMNAS}
        filas={movimientos}
        obtenerKey={(m) => m.id}
        loading={loading}
        error={error}
        mensajeVacio={
          tipo
            ? `No hay ${tipo === "INGRESO" ? "ingresos" : "egresos"} registrados.`
            : "Todavía no hay movimientos registrados."
        }
      />
      {!error && (
        <Paginador
          pagina={pagina}
          total={total}
          tamano={TAMANO_PAGINA}
          onChange={(nueva) => consultar({ tipo, pagina: nueva })}
        />
      )}
      <div className="potrero-movimientos__pie">
        <span>
          {/* Con más de una página, el total ya lo dice el paginador. */}
          {!error &&
            total > 0 &&
            total <= TAMANO_PAGINA &&
            `${total} ${total === 1 ? "movimiento" : "movimientos"}`}
        </span>
        <Link to={`/potreros/${loteId}/animales`}>Registrar movimiento</Link>
      </div>
    </section>
  );
}
