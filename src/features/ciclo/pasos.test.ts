import { expect, it } from "vitest";
import { pasoDeMomento, pasoDeSesiones } from "./pasos";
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
