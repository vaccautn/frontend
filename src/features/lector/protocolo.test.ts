import { describe, expect, it } from "vitest";
import {
  interpretarLinea,
  mensajeErrorLector,
  SeparadorLineas,
} from "./protocolo";

describe("interpretarLinea", () => {
  it("lee una caravana visual y la normaliza", () => {
    expect(interpretarLinea("CARAVANA:ab123 a001-5\r")).toEqual({
      tipo: "lectura",
      lectura: { tipo: "caravana", codigo: "AB123A0015" },
    });
  });

  it("lee un EID y le saca los separadores", () => {
    expect(interpretarLinea("EID:032 000 123456789")).toEqual({
      tipo: "lectura",
      lectura: { tipo: "eid", codigo: "032000123456789" },
    });
  });

  it("toma como EID un tag grabado con 15 dígitos aunque llegue como caravana", () => {
    expect(interpretarLinea("CARAVANA:032000123456789")).toEqual({
      tipo: "lectura",
      lectura: { tipo: "eid", codigo: "032000123456789" },
    });
  });

  it("no valida el formato: eso lo hace el backend", () => {
    expect(interpretarLinea("CARAVANA:04A3B21F")).toEqual({
      tipo: "lectura",
      lectura: { tipo: "caravana", codigo: "04A3B21F" },
    });
  });

  it("informa los errores del lector", () => {
    expect(interpretarLinea("ERROR:SIN_DATOS")).toEqual({
      tipo: "error",
      motivo: "SIN_DATOS",
    });
  });

  it.each([
    "VaccaWho listo",
    "UID: 04 A3 B2 1F",
    "caravana:AB123A0015",
    " ",
    "CARAVANA:",
    "EID:   ",
  ])("ignora la depuración y las lecturas vacías: %j", (linea) => {
    expect(interpretarLinea(linea)).toBeNull();
  });
});

describe("SeparadorLineas", () => {
  it("junta una línea que llega en pedazos", () => {
    const separador = new SeparadorLineas();
    expect(separador.agregar("CARA")).toEqual([]);
    expect(separador.agregar("VANA:AB123A")).toEqual([]);
    expect(separador.agregar("0015\r\n")).toEqual(["CARAVANA:AB123A0015"]);
  });

  it("separa varias líneas que llegan juntas y guarda la que queda a medias", () => {
    const separador = new SeparadorLineas();
    expect(separador.agregar("hola\nCARAVANA:AB123A0015\nEID:03")).toEqual([
      "hola",
      "CARAVANA:AB123A0015",
    ]);
    expect(separador.agregar("2000123456789\n")).toEqual([
      "EID:032000123456789",
    ]);
  });
});

describe("mensajeErrorLector", () => {
  it("explica los motivos conocidos y tiene uno genérico para el resto", () => {
    expect(mensajeErrorLector("SIN_DATOS")).toMatch(/no tiene una caravana/);
    expect(mensajeErrorLector("OTRO")).toBe(
      "El lector no pudo leer la caravana.",
    );
  });
});
