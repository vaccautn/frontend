import { diaDe } from "./fechas";
import type { CicloDetalle, EtapaClave, MomentoSesion } from "./types";

export type Paso = {
  /** Ruta dentro del ciclo: /ciclo[/:id] + ruta. */
  ruta: string;
  nombre: string;
  /** Para el celular, donde los cuatro pasos comparten una fila. */
  corto: string;
  etapas: EtapaClave[];
  /** Sesiones de CC que viven en este paso. */
  momento?: MomentoSesion;
};

/** Las etapas del ciclo en el orden del año. Cada una es una pestaña. */
export const PASOS: Paso[] = [
  { ruta: "/preparto", nombre: "CC pre-parto", corto: "Pre-parto", etapas: ["CC_PREPARTO"], momento: "PRE_PARTO" },
  { ruta: "/paricion", nombre: "Parición", corto: "Parición", etapas: ["PARICION"] },
  {
    ruta: "/preservicio",
    nombre: "CC pre-servicio",
    corto: "Pre-serv.",
    etapas: ["CC_PRESERVICIO"],
    momento: "PRE_SERVICIO",
  },
  { ruta: "/servicio", nombre: "Servicio y tacto", corto: "Servicio", etapas: ["SERVICIO", "TACTO"] },
];

/** Paso de una sesión según su momento; las de otro momento van al resumen. */
export const pasoDeMomento = (momento: MomentoSesion | null | undefined) =>
  PASOS.find((paso) => paso.momento && paso.momento === momento);

/** Para los links viejos a "las sesiones del ciclo": antes de la parición
 * toca la CC pre-parto; desde entonces, la pre-servicio. */
export function pasoDeSesiones(detalle: CicloDetalle) {
  const paricion = detalle.etapas.find((e) => e.clave === "PARICION");
  return paricion && diaDe(detalle.hoy) >= diaDe(paricion.desde) ? PASOS[2] : PASOS[0];
}
