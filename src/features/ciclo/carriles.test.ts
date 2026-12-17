import { describe, expect, it } from "vitest";
import { enCarriles } from "./carriles";

describe("enCarriles", () => {
  it("baja a otro carril solo lo que se pisa", () => {
    const ubicados = enCarriles(
      [
        { id: "a", inicio: 0, fin: 100 },
        { id: "b", inicio: 50, fin: 150 },
        { id: "c", inicio: 110, fin: 200 },
        { id: "d", inicio: 103, fin: 104 },
      ],
      6,
    );
    const carril = Object.fromEntries(ubicados.map((u) => [u.id, u.carril]));
    // d empieza a menos de la separación del fin de a: no entra en el carril 0.
    expect(carril).toEqual({ a: 0, b: 1, d: 2, c: 0 });
  });

  it("sin separación, compartir un día ya es pisarse", () => {
    const ubicados = enCarriles([
      { inicio: 1, fin: 10 },
      { inicio: 10, fin: 20 },
      { inicio: 11, fin: 12 },
    ]);
    expect(ubicados.map((u) => u.carril)).toEqual([0, 1, 0]);
  });
});
