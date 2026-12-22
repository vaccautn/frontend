import { CULTIVOS, CULTIVO_LABELS } from "@/features/lotes/constants";

// Mismo patrón que estadoLoteColor.ts/ccColor.ts: un mapa fijo de cultivo -> color,
// ahora como default — el usuario puede pisarlo por tipo (ver useColoresCultivo).
const COLOR_POR_CULTIVO: Record<string, string> = {
  PASTURA_NATURAL: "#9c7a3c",
  VERDEO: "#38a169",
  ALFALFA: "#2b6cb0",
  RASTROJO: "#8b5e34",
};

const SIN_CULTIVO_COLOR = "#a0aec0";
const SIN_CULTIVO_LABEL = "Sin cultivo asignado";

export function colorPorCultivo(
  cultivo: string | undefined,
  overrides: Record<string, string> = {},
): string {
  return (cultivo && (overrides[cultivo] ?? COLOR_POR_CULTIVO[cultivo])) ?? SIN_CULTIVO_COLOR;
}

export function labelPorCultivo(cultivo: string | undefined): string {
  return cultivo ? (CULTIVO_LABELS[cultivo] ?? cultivo) : SIN_CULTIVO_LABEL;
}

export const CULTIVOS_LEYENDA: (string | undefined)[] = [
  ...CULTIVOS.map(({ value }) => value),
  undefined,
];
