import { formatDiaMes, formatRango } from "@/features/ciclo/fechas";
import type { EstadoCria, Reproductivo, ResultadoParto } from "./types";

export const RESULTADO_PARTO_LABELS: Record<ResultadoParto, string> = {
  VIVO: "Ternero vivo",
  MUERTO: "Ternero muerto",
  ABORTO: "Aborto",
};

export const ESTADO_CRIA_LABELS: Record<EstadoCria, string> = {
  CON_CRIA: "Con cría al pie",
  SECA: "Seca",
};

const TIPO: Record<string, string> = { CABEZA: "cabeza", CUERPO: "cuerpo", COLA: "cola" };

/** "FPP 12/09" o "FPP 8 sept – 2 oct". */
export function textoFpp(r: Pick<Reproductivo, "fpp_desde" | "fpp_hasta">): string | null {
  if (!r.fpp_desde || !r.fpp_hasta) return null;
  return `FPP ${formatRango(r.fpp_desde, r.fpp_hasta)}`;
}

/** "Preñada · cuerpo · FPP 12 sept", "Parida 15 ago", "Vacía · aborto"… */
export function textoReproductivo(r: Reproductivo): string {
  const partes: string[] = [];
  switch (r.estado) {
    case "EN_SERVICIO":
      partes.push("En servicio");
      break;
    case "SIN_DIAGNOSTICO":
      partes.push("Servida, sin tacto");
      break;
    case "PRENADA":
      partes.push("Preñada");
      if (r.tipo_prenez) partes.push(TIPO[r.tipo_prenez]);
      break;
    case "VACIA":
      partes.push(r.perdida === "ABORTO" ? "Vacía · aborto" : "Vacía");
      break;
    case "PARIDA":
      partes.push(r.fecha_parto ? `Parida el ${formatDiaMes(r.fecha_parto)}` : "Parida");
      if (r.perdida === "MUERTO") partes.push("ternero muerto");
      break;
  }
  const fpp = r.estado === "PRENADA" || r.estado === "SIN_DIAGNOSTICO" ? textoFpp(r) : null;
  if (fpp) partes.push(fpp);
  return partes.join(" · ");
}
