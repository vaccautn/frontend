import { expect, it } from "vitest";
import { pasoDeEtapa, pasoDeMomento, pasoDeSesiones, ubicar } from "./pasos";
import type { CicloDetalle } from "./types";

const conHoy = (hoy: string) =>
  ({ hoy, etapas: [{ clave: "PARICION", nombre: "Parición", desde: "2026-06-29", hasta: "2026-11-21" }] }) as CicloDetalle;

it("cada sesión va al paso de su momento; las de otro momento, al resumen", () => {
  expect(pasoDeMomento("PRE_PARTO")?.ruta).toBe("/preparto");
  expect(pasoDeMomento("PRE_SERVICIO")?.ruta).toBe("/preservicio");
  expect(pasoDeMomento("OTRO")).toBeUndefined();
  expect(pasoDeMomento(null)).toBeUndefined();
});

it("los links viejos a las sesiones van a la CC que toca según la parición", () => {
  expect(pasoDeSesiones(conHoy("2026-05-10")).ruta).toBe("/preparto");
  expect(pasoDeSesiones(conHoy("2026-08-01")).ruta).toBe("/preservicio");
});

it("ubica cada ruta del ciclo: inicio, paso o sesión dentro del paso de su momento", () => {
  const detalle = {
    sesiones: [
      { id: 7, momento: "PRE_SERVICIO" },
      { id: 8, momento: "OTRO" },
    ],
  } as CicloDetalle;
  expect(ubicar("", detalle).paso).toBeUndefined();
  expect(ubicar("/paricion", detalle).paso?.ruta).toBe("/paricion");
  expect(ubicar("/servicio?servicio=3", detalle).paso?.ruta).toBe("/servicio");
  expect(ubicar("/sesiones/7", detalle)).toMatchObject({ paso: { ruta: "/preservicio" }, sesionId: 7 });
  expect(ubicar("/sesiones/8", detalle)).toMatchObject({ paso: undefined, sesionId: 8 });
  expect(pasoDeEtapa("TACTO")?.ruta).toBe("/servicio");
});
