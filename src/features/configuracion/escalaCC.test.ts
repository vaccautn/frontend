import { describe, expect, it } from "vitest";
import { aEscala, formatCC, rangoEscalaCC } from "./escalaCC";

describe("escala de CC", () => {
  it("convierte 1-5 a 1-9 con los impares", () => {
    expect([1, 2, 3, 4, 5].map((v) => aEscala(v, 9))).toEqual([1, 3, 5, 7, 9]);
    expect([1, 2, 3, 4, 5].map((v) => aEscala(v, 5))).toEqual([1, 2, 3, 4, 5]);
  });

  it("convierte promedios en forma lineal", () => {
    expect(formatCC(3.4, 1, 9)).toBe("5.8");
    expect(formatCC(3.25, undefined, 5)).toBe("3.3");
    expect(formatCC(4, undefined, 9)).toBe("7");
  });

  it("muestra una raya si no hay valor", () => {
    expect(formatCC(null)).toBe("—");
    expect(formatCC(undefined, 1)).toBe("—");
  });

  it("describe el rango", () => {
    expect(rangoEscalaCC(9)).toBe("1 a 9");
  });
});
