import { diaDe, estadoEtapa } from "./fechas";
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

/** Paso donde se trabaja una etapa: el tacto va con el servicio. */
export const pasoDeEtapa = (clave: EtapaClave) => PASOS.find((paso) => paso.etapas.includes(clave));

/** Dónde cae una ruta dentro del ciclo (`resto` = lo que sigue a la base):
 * en el inicio, en un paso o en el detalle de una sesión, que cuelga del paso
 * de su momento (o directo del ciclo si es de otro momento). */
export function ubicar(resto: string, detalle: CicloDetalle) {
  const sesionId = /^\/sesiones\/(\d+)/.exec(resto)?.[1];
  if (sesionId) {
    const sesion = detalle.sesiones.find((s) => s.id === Number(sesionId));
    return { paso: pasoDeMomento(sesion?.momento), sesionId: Number(sesionId), sesion };
  }
  return { paso: PASOS.find((p) => resto.startsWith(p.ruta)) };
}

/** Del primer día de la primera etapa del paso al último de la última. */
export function rangoPaso(paso: Paso, detalle: CicloDetalle) {
  const etapas = detalle.etapas.filter((e) => paso.etapas.includes(e.clave));
  if (!etapas.length) return null;
  return { desde: etapas[0].desde, hasta: etapas[etapas.length - 1].hasta };
}

export function estadoPaso(paso: Paso, detalle: CicloDetalle) {
  const rango = rangoPaso(paso, detalle);
  return rango ? estadoEtapa(rango.desde, rango.hasta, detalle.hoy) : "proxima";
}
