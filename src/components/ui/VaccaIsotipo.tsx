const PEZUNA_IZQ =
  "M38.7 93.9C36.3 94.2 33.6 93.9 31.2 93.2C28.9 92.5 26.6 91.3 24.6 89.8C22.6 88.3 20.8 86.2 19.3 84.2C17.9 82.2 16.8 80 15.9 77.7C14.9 75.5 14.1 73.1 13.5 70.8C12.9 68.5 12.6 66.4 12.4 63.9C12.2 61.5 12.2 58.6 12.3 56.1C12.3 53.5 12.6 50.9 12.9 48.5C13.1 46.2 13.5 44.1 14 41.8C14.6 39.6 15.3 37.3 16.1 35C16.9 32.8 17.9 30.5 19 28.3C20.1 26.1 21.4 24 22.9 21.9C24.3 19.9 25.9 17.8 27.7 16C29.4 14.1 31.2 12.2 33.2 10.6C35.2 9.1 38.1 6.7 39.8 6.7C41.6 6.7 42.7 8.8 43.5 10.6C44.3 12.5 44.3 15.1 44.5 17.6C44.8 20.1 44.9 23 44.8 25.7C44.8 28.3 44.5 31 44.5 33.7C44.4 36.3 44.2 39 44.3 41.6C44.3 44.3 44.3 47 44.5 49.5C44.8 52 45.2 54.2 45.6 56.5C46 58.8 46.4 61 46.9 63.2C47.3 65.5 47.7 67.7 48.1 70.1C48.4 72.4 48.7 74.8 48.8 77.3C48.9 79.8 49.2 82.8 48.7 85.2C48.1 87.5 47.3 90 45.6 91.5C44 92.9 41.1 93.6 38.7 93.9Z";
const PEZUNA_DER =
  "M65.3 93.9C62.8 94.1 59.9 94 57.7 93C55.5 92.1 53.1 90.3 52 88.3C50.9 86.3 51.1 83.5 51 81C51 78.6 51.4 75.9 51.6 73.4C51.9 71 52.1 68.7 52.5 66.5C52.9 64.2 53.4 62 53.8 59.8C54.3 57.5 54.8 55.3 55.2 53C55.5 50.6 55.8 48.2 55.9 45.7C56 43.1 55.7 40.4 55.6 37.7C55.5 35.1 55.4 32.5 55.3 29.9C55.3 27.3 55.2 24.6 55.3 22C55.4 19.5 55.4 16.9 55.7 14.5C56.1 12.1 56 8.6 57.2 7.5C58.5 6.5 61.2 7.3 63.3 8.2C65.3 9.1 67.5 11 69.4 12.8C71.3 14.5 73.1 16.5 74.8 18.6C76.4 20.6 77.8 22.8 79.1 25C80.4 27.1 81.6 29.3 82.5 31.5C83.5 33.8 84.4 36.2 85.1 38.5C85.8 40.7 86.3 42.8 86.7 45.1C87.2 47.4 87.5 49.7 87.7 52.2C87.9 54.7 88 57.7 87.9 60.2C87.8 62.8 87.5 65.2 87.1 67.5C86.7 69.8 86.3 71.8 85.6 74.1C84.8 76.3 83.9 78.7 82.8 80.9C81.6 83 80.2 85.3 78.4 87.1C76.7 88.9 74.5 90.7 72.3 91.8C70.2 93 67.7 93.7 65.3 93.9Z";
const CONTORNO_IZQ =
  "M41.4 18.1C39.9 19.3 35.1 22.6 32.6 25.4C30.1 28.3 28.1 31.7 26.4 35.1C24.7 38.5 23.4 42.2 22.5 45.9C21.6 49.6 21 53.6 20.9 57.4C20.9 61.2 21.1 65.2 22.2 68.8C23.3 72.4 25.1 76.2 27.6 78.9C30 81.7 35.5 84.2 37 85.3";
const CONTORNO_DER =
  "M58.7 18.1C60.1 19.3 65 22.6 67.5 25.4C70 28.2 72 31.7 73.6 35.1C75.3 38.6 76.7 42.2 77.6 46C78.5 49.7 79.1 53.6 79.1 57.4C79.1 61.2 78.9 65.2 77.8 68.8C76.7 72.4 75 76.2 72.5 79C70 81.7 64.6 84.3 63 85.3";

type Variante = "color" | "mono";

const RELLENOS: Record<Variante, [string, string]> = {
  color: ["var(--verde-bosque)", "var(--verde-vacca)"],
  mono: ["currentColor", "currentColor"],
};

const CONTORNOS: Record<Variante, string | null> = {
  color: "rgba(255, 255, 255, 0.35)",
  mono: null,
};

type Props = {
  size?: number;
  /** color: sobre fondo claro · mono: un solo color (currentColor), como
   * ícono de navegación. */
  variante?: Variante;
  /** Fuerza el contorno interior aunque el tamaño sea menor a 56px. */
  conContorno?: boolean;
  className?: string;
};

/** Isotipo de VACCA: la pisada bovina. Desde 56px (o con `conContorno`) suma
 * el contorno interior de cada pezuña. El trazo nunca baja de 1px real. */
export function VaccaIsotipo({
  size = 32,
  variante = "color",
  conContorno = false,
  className,
}: Props) {
  const [izq, der] = RELLENOS[variante];
  const contorno = conContorno || size >= 56 ? CONTORNOS[variante] : null;
  return (
    <svg
      viewBox="0 0 100 100"
      width={size}
      height={size}
      className={className}
      aria-hidden="true">
      <path d={PEZUNA_IZQ} fill={izq} />
      <path d={PEZUNA_DER} fill={der} />
      {contorno && (
        <g fill="none" stroke={contorno} strokeWidth={Math.max(2.4, 100 / size)} strokeLinecap="round">
          <path d={CONTORNO_IZQ} />
          <path d={CONTORNO_DER} />
        </g>
      )}
    </svg>
  );
}
