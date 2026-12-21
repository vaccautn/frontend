export const CULTIVOS = [
  { value: "PASTURA_NATURAL", label: "Pastura natural" },
  { value: "VERDEO", label: "Verdeo" },
  { value: "ALFALFA", label: "Alfalfa" },
  { value: "RASTROJO", label: "Rastrojo" },
] as const;

export const CULTIVO_LABELS: Record<string, string> =
  Object.fromEntries(CULTIVOS.map(({ value, label }) => [value, label]));

export function labelsDeCultivos(cultivos: readonly string[]): string {
  return cultivos.map((cultivo) => CULTIVO_LABELS[cultivo] ?? cultivo).join(", ");
}
