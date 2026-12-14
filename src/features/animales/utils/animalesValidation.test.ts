import { describe, expect, it } from "vitest";
import {
  initialRodeoEditarValues,
  initialRodeoNuevoValues,
  validateRodeoEditarForm,
  validateRodeoNuevoForm,
} from "./animalesValidation";

const nuevo = {
  ...initialRodeoNuevoValues,
  caravana: "ab123 a001 5",
  raza: "Angus",
  categoria: "VACA_SECA",
  fecha_nacimiento: "2020-01-01",
  lote_id: "1",
};

describe("validateRodeoNuevoForm", () => {
  it("no pide el sexo: sale de la categoría", () => {
    expect(validateRodeoNuevoForm(nuevo)).toEqual({});
  });

  it("exige el formato SENASA de la caravana", () => {
    expect(
      validateRodeoNuevoForm({ ...nuevo, caravana: "V-1" }).caravana,
    ).toMatch(/SENASA/);
  });

  it("el EID es opcional pero, si se completa, tiene 15 dígitos", () => {
    expect(validateRodeoNuevoForm({ ...nuevo, eid: "032000123456789" })).toEqual({});
    expect(validateRodeoNuevoForm({ ...nuevo, eid: "0320001234" }).eid).toMatch(/15 dígitos/);
  });

  it("acepta sólo caravana y lote; la categoría se toma del lote", () => {
    expect(
      validateRodeoNuevoForm({
        ...initialRodeoNuevoValues,
        caravana: nuevo.caravana,
        lote_id: "1",
      }),
    ).toEqual({});
  });
});

describe("validateRodeoEditarForm", () => {
  const editar = {
    ...initialRodeoEditarValues,
    caravana: "AB1230001",
    raza: "Angus",
    categoria: "TORO",
    fecha_nacimiento: "2020-01-01",
    estado: "ACTIVO",
    lote_id: "1",
  };

  it("no valida el formato si la caravana no cambia (animales con el formato anterior)", () => {
    expect(validateRodeoEditarForm(editar, "AB1230001")).toEqual({});
    expect(validateRodeoEditarForm({ ...editar, caravana: "ab123 0001" }, "AB1230001")).toEqual({});
  });

  it("exige el formato si la caravana cambia", () => {
    expect(
      validateRodeoEditarForm({ ...editar, caravana: "AB1230002" }, "AB1230001").caravana,
    ).toMatch(/SENASA/);
    expect(
      validateRodeoEditarForm({ ...editar, caravana: "ab123 a002 5" }, "AB1230001"),
    ).toEqual({});
  });

  it("valida el EID si se completa", () => {
    expect(validateRodeoEditarForm({ ...editar, eid: "123" }, "AB1230001").eid).toMatch(/15 dígitos/);
    expect(validateRodeoEditarForm({ ...editar, eid: "032 000 123456789" }, "AB1230001")).toEqual({});
  });
});
