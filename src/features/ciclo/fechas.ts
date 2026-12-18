/** Fechas date-only ("2026-11-01") del ciclo como número de día, sin pasar
 * por la zona horaria (new Date("2026-11-01") sería UTC y se corre un día). */
export function diaDe(fecha: string): number {
  const [y, m, d] = fecha.slice(0, 10).split("-").map(Number);
  return Date.UTC(y, m - 1, d) / 86_400_000;
}

const DIA_MES = new Intl.DateTimeFormat("es-AR", {
  day: "numeric",
  month: "short",
  timeZone: "UTC",
});

/** "12 jun" */
export function formatDiaMes(fecha: string): string {
  return DIA_MES.format(new Date(diaDe(fecha) * 86_400_000)).replace(".", "");
}

const FECHA_LARGA = new Intl.DateTimeFormat("es-AR", {
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});

/** "23 de agosto de 2026" */
export function formatFechaLarga(fecha: string): string {
  return FECHA_LARGA.format(new Date(diaDe(fecha) * 86_400_000));
}

/** "17 mar 2026 – 16 mar 2027": para rangos de un año, donde el día y el
 * mes solos se repiten. */
export function formatRangoConAnio(desde: string, hasta: string): string {
  return `${formatDiaMes(desde)} ${desde.slice(0, 4)} – ${formatDiaMes(hasta)} ${hasta.slice(0, 4)}`;
}

/** "12 jun" o "1 nov – 15 ene" */
export function formatRango(desde: string, hasta: string): string {
  return desde === hasta
    ? formatDiaMes(desde)
    : `${formatDiaMes(desde)} – ${formatDiaMes(hasta)}`;
}

export type EstadoEtapa = "pasada" | "actual" | "proxima";

export function estadoEtapa(desde: string, hasta: string, hoy: string): EstadoEtapa {
  const d = diaDe(hoy);
  if (diaDe(hasta) < d) return "pasada";
  if (diaDe(desde) <= d) return "actual";
  return "proxima";
}

/** "en 12 días", "hoy", "hace 3 días" */
export function relativoA(fecha: string, hoy: string): string {
  const dias = diaDe(fecha) - diaDe(hoy);
  if (dias === 0) return "hoy";
  if (dias === 1) return "mañana";
  if (dias === -1) return "ayer";
  return dias > 0 ? `en ${dias} días` : `hace ${-dias} días`;
}

/** Primer día de cada mes dentro de [desde, hasta], para las marcas. */
export function mesesEntre(desde: string, hasta: string): string[] {
  const [y, m] = desde.split("-").map(Number);
  const fin = diaDe(hasta);
  const meses: string[] = [];
  for (let anio = y, mes = m + 1; ; mes++) {
    if (mes > 12) {
      mes = 1;
      anio++;
    }
    const iso = `${anio}-${String(mes).padStart(2, "0")}-01`;
    if (diaDe(iso) > fin) break;
    meses.push(iso);
  }
  return meses;
}
