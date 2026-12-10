import { describe, expect, it } from "vitest";
import { estadoEtapa, formatRango, mesesEntre, relativoA } from "./fechas";

describe("fechas del ciclo", () => {
  it("formatea rangos sin correrse de día", () => {
    expect(formatRango("2026-11-01", "2027-01-15")).toBe("1 nov – 15 ene");
    expect(formatRango("2026-06-12", "2026-06-12")).toBe("12 jun");
  });

  it("clasifica la etapa respecto de hoy", () => {
    expect(estadoEtapa("2026-11-01", "2027-01-15", "2026-12-10")).toBe("actual");
    expect(estadoEtapa("2026-06-12", "2026-06-12", "2026-12-10")).toBe("pasada");
    expect(estadoEtapa("2027-03-16", "2027-03-16", "2026-12-10")).toBe("proxima");
  });

  it("lista los meses del ciclo", () => {
    expect(mesesEntre("2026-03-17", "2026-06-20")).toEqual([
      "2026-04-01",
      "2026-05-01",
      "2026-06-01",
    ]);
  });

  it("describe la distancia en días", () => {
    expect(relativoA("2026-12-22", "2026-12-10")).toBe("en 12 días");
    expect(relativoA("2026-12-07", "2026-12-10")).toBe("hace 3 días");
  });
});
