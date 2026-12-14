import { describe, expect, it } from "vitest";
import {
  MENSAJE_FORMATO_CARAVANA,
  MENSAJE_FORMATO_EID,
  errorCaravana,
  errorEid,
  esCaravanaValida,
  esEidValido,
  normalizarCaravana,
  normalizarEid,
} from "./caravana";
import { sexoDeCategoria } from "../constants";

describe("caravana", () => {
  it.each([
    [" ab123 a001 5 ", "AB123A0015"],
    ["AB123-A001-5", "AB123A0015"],
    // Ejemplo de la Disp. DNSA 32/2006 ("BS 209 - A 875"), con un dígito final cualquiera.
    ["BS 209 - A 875 3", "BS209A8753"],
  ])("normaliza %s → %s", (texto, normalizada) => {
    expect(normalizarCaravana(texto)).toBe(normalizada);
  });

  it.each(["AB123A0015", "AB123AB015", "AB123ABC15", "AB123A0000", "AB123ZZZ99"])(
    "acepta %s",
    (caravana) => {
      expect(esCaravanaValida(caravana)).toBe(true);
    },
  );

  it.each([
    "AB1230001", // formato anterior: sin dígito verificador
    "AB123A001", // sin dígito verificador
    "AB1230AZ95", // el código empieza con número
    "AB123AAAA5", // código de 4 letras
    "AB123A001X", // dígito verificador que no es número
    "AB123Ñ0015", // sin Ñ
    "032000123456789", // el EID va en su propio campo
    "C001",
  ])("rechaza %s", (caravana) => {
    expect(esCaravanaValida(caravana)).toBe(false);
  });

  it("avisa si en la caravana cargaron el EID", () => {
    expect(errorCaravana("032000123456789")).toMatch(/EID/);
    expect(errorCaravana("AB1230001")).toBe(MENSAJE_FORMATO_CARAVANA);
    expect(errorCaravana("AB123A0015")).toBeNull();
  });
});

describe("EID", () => {
  it("normaliza espacios y guiones", () => {
    expect(normalizarEid("032 000-123456789")).toBe("032000123456789");
  });

  it.each([
    ["032000123456789", true],
    ["03200012345678", false],
    ["0320001234567890", false],
    ["03200012345678A", false],
  ])("%s → %s", (eid, valido) => {
    expect(esEidValido(eid)).toBe(valido);
  });

  it("es opcional", () => {
    expect(errorEid("")).toBeNull();
    expect(errorEid("032 000 123456789")).toBeNull();
    expect(errorEid("1234")).toBe(MENSAJE_FORMATO_EID);
  });
});

describe("sexoDeCategoria", () => {
  it.each([
    ["TORO", "MACHO"],
    ["TERNERO", "MACHO"],
    ["NOVILLITO", "MACHO"],
    ["TERNERA", "HEMBRA"],
    ["VACA_SECA", "HEMBRA"],
    ["", ""],
  ])("%s → %s", (categoria, sexo) => {
    expect(sexoDeCategoria(categoria)).toBe(sexo);
  });
});
