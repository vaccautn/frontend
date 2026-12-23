import type { ReactNode } from "react";
import { Box, Skeleton, Text } from "@chakra-ui/react";
import { CATEGORIA_ANIMAL_LABELS } from "@/features/animales/constants";
import "./dashboard-categorias.css";

export type DistribucionCategoria = { categoria: string; cantidad: number };

type Props = {
  distribucion: DistribucionCategoria[];
  total: number;
  loading: boolean;
  // Selector de lote u otro control que acompaña al título (lo ubica quien usa el gráfico).
  accesorio?: ReactNode;
};

/** Mismo criterio visual que DashboardHistograma/DashboardEvolucion: título +
 * subtítulo con Text de Chakra, el wrapper de tarjeta lo pone quien la usa
 * (`.rodeo-dashboard-full__card`). */
export function DashboardCategorias({
  distribucion,
  total,
  loading,
  accesorio,
}: Props) {
  const ordenadas = [...distribucion]
    .filter((d) => d.cantidad > 0)
    .sort((a, b) => b.cantidad - a.cantidad);

  return (
    <Box>
      <div className="rodeo-dashboard-full__card-header">
        <div>
          <Text as="h2" fontSize="1.15rem" fontWeight="700" color="var(--text-h)" mb="1">
            Distribución por categoría
          </Text>
          <Text fontSize="0.74rem" color="var(--text)" mb="2">
            {total} {total === 1 ? "animal activo" : "animales activos"} en todos los lotes
          </Text>
        </div>
        {accesorio}
      </div>

      {loading ? (
        <div role="status" aria-busy="true">
          <span className="sr-only">Cargando…</span>
          <Skeleton height="200px" borderRadius="var(--radius-md)" />
        </div>
      ) : ordenadas.length === 0 ? (
        <Text fontSize="0.88rem" color="var(--text)" textAlign="center" py="6">
          Sin animales para mostrar
        </Text>
      ) : (
        <ul className="dashboard-categorias__lista">
          {ordenadas.map(({ categoria, cantidad }) => {
            const pct = total > 0 ? (cantidad / total) * 100 : 0;
            return (
              <li key={categoria} className="dashboard-categorias__fila">
                <div className="dashboard-categorias__encabezado">
                  <span>{CATEGORIA_ANIMAL_LABELS[categoria] ?? categoria}</span>
                  <span>
                    {cantidad} <small>{pct.toFixed(1)}%</small>
                  </span>
                </div>
                <div className="dashboard-categorias__barra">
                  <div
                    className="dashboard-categorias__barra-relleno"
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </Box>
  );
}
