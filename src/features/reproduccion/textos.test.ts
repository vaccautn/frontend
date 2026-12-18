import { expect, it } from "vitest";
import { formatDiaMes } from "@/features/ciclo/fechas";
import { textoReproductivo } from "./textos";
import type { Reproductivo } from "./types";

const base: Reproductivo = {
  resultado_id: 1,
  servicio_id: 1,
  ciclo_id: 1,
  estado: "PRENADA",
  tipo_prenez: null,
  fecha_diagnostico: null,
  edad_gestacional_dias: null,
  fpp_desde: null,
  fpp_hasta: null,
  vencida: false,
  fecha_parto: null,
  resultado_parto: null,
  perdida: null,
  sexo_cria: null,
  cria_id: null,
};

it("describe la preñez con su FPP y el parto por separado", () => {
  expect(
    textoReproductivo({ ...base, tipo_prenez: "CUERPO", fpp_desde: "2026-09-12", fpp_hasta: "2026-09-12" }),
  ).toBe(`Preñada · cuerpo · FPP ${formatDiaMes("2026-09-12")}`);
  expect(textoReproductivo({ ...base, estado: "SIN_DIAGNOSTICO", fpp_desde: "2026-08-10", fpp_hasta: "2026-10-24" })).toBe(
    `Servida, sin tacto · FPP ${formatDiaMes("2026-08-10")} – ${formatDiaMes("2026-10-24")}`,
  );
  expect(
    textoReproductivo({ ...base, estado: "PARIDA", fecha_parto: "2026-08-15", resultado_parto: "MUERTO", perdida: "MUERTO" }),
  ).toBe(`Parida el ${formatDiaMes("2026-08-15")} · ternero muerto`);
  expect(textoReproductivo({ ...base, estado: "VACIA", resultado_parto: "ABORTO", perdida: "ABORTO" })).toBe(
    "Vacía · aborto",
  );
});
