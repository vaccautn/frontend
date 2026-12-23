import { Box, Skeleton, Text } from "@chakra-ui/react";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  ReferenceLine,
  ResponsiveContainer,
} from "recharts";
import type { EvaluacionPunto } from "@/features/animales/types";
import { CHART_TOOLTIP_STYLE } from "./chartTooltip";
import { formatCC } from "@/features/configuracion/escalaCC";

type Props = {
  evolucion: EvaluacionPunto[];
  loading: boolean;
};

// Hex constants — resolved values of the VACCA palette from index.css.
// Recharts SVG attribute props do not reliably resolve CSS variables.
const LINE_COLOR = "#4a7856"; // --verde-vacca
const DOT_COLOR = "#2e5339"; // --verde-bosque
const REF_COLOR = "#4a9163"; // --verde-confirmacion
const GRID_COLOR = "#dfe4dc"; // --border
const TICK_COLOR = "#59645c"; // --text

export function AnimalEvolucion({ evolucion, loading }: Props) {
  return (
    <Box>
      <Text
        fontSize="0.78rem"
        fontWeight="700"
        textTransform="uppercase"
        letterSpacing="0.03em"
        color="var(--text)"
        mb="3">
        Evolución de la condición corporal
      </Text>

      {loading ? (
        <div role="status" aria-busy="true">
          <span className="sr-only">Cargando…</span>
          <Skeleton height="180px" borderRadius="var(--radius-md)" />
        </div>
      ) : evolucion.length === 0 ? (
        <Text fontSize="0.88rem" color="var(--text)" textAlign="center" py="6">
          Sin historial de evaluaciones disponible
        </Text>
      ) : (
        <ResponsiveContainer width="100%" height={180}>
          <LineChart
            data={evolucion}
            margin={{ top: 8, right: 8, bottom: 0, left: -16 }}>
            <CartesianGrid
              strokeDasharray="3 3"
              stroke={GRID_COLOR}
              vertical={false}
            />
            <XAxis
              dataKey="fecha"
              tickFormatter={(v: string) =>
                new Date(v).toLocaleDateString("es-AR", {
                  day: "numeric",
                  month: "short",
                })
              }
              tick={{ fontSize: 11, fill: TICK_COLOR }}
              axisLine={false}
              tickLine={false}
            />
            <YAxis
              domain={[1, 5]}
              ticks={[1, 2, 3, 4, 5]}
              tickFormatter={(v: number) => formatCC(v)}
              tick={{ fontSize: 11, fill: TICK_COLOR }}
              axisLine={false}
              tickLine={false}
              width={20}
            />
            <ReferenceLine
              y={3}
              stroke={REF_COLOR}
              strokeDasharray="4 2"
              strokeOpacity={0.55}
            />
            <Tooltip
              formatter={(value: number) => [formatCC(value), "CC"]}
              labelFormatter={(v: string) =>
                new Date(v).toLocaleDateString("es-AR", {
                  day: "numeric",
                  month: "short",
                  year: "numeric",
                })
              }
              contentStyle={CHART_TOOLTIP_STYLE}
            />
            <Line
              type="monotone"
              dataKey="valor_cc"
              stroke={LINE_COLOR}
              strokeWidth={2.5}
              dot={{ r: 4, fill: DOT_COLOR, strokeWidth: 0 }}
              activeDot={{ r: 6 }}
            />
          </LineChart>
        </ResponsiveContainer>
      )}
    </Box>
  );
}
