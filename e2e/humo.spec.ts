import { expect, test } from "./fixtures";

/**
 * Humo: con un rodeo realista, cada pantalla principal carga sin errores en
 * distintos momentos del año. No prueba reglas: atrapa pantallas rotas,
 * errores de consola y respuestas 5xx con datos de verdad.
 */

const PANTALLAS = [
  "/inicio",
  "/rodeo",
  "/ciclo",
  "/ciclo/preparto",
  "/ciclo/paricion",
  "/ciclo/preservicio",
  "/ciclo/servicio",
  "/historial",
  "/configuracion",
  "/configuracion?seccion=campos",
];

// Un día en cada etapa del ciclo (servicio el 1/11, tacto el 16/3, parición desde el 11/8).
const MOMENTOS = {
  "servicio en curso": "2026-12-01",
  "esperando el tacto": "2027-03-10",
  parición: "2027-08-20",
};

for (const [momento, hoy] of Object.entries(MOMENTOS)) {
  test(`todas las pantallas cargan: ${momento}`, async ({
    page,
    escenario,
  }) => {
    test.setTimeout(180_000);
    const errores: string[] = [];
    page.on("pageerror", (error) =>
      errores.push(`pageerror: ${error.message}`),
    );
    page.on(
      "console",
      (msg) => msg.type() === "error" && errores.push(`console: ${msg.text()}`),
    );
    page.on(
      "response",
      (r) => r.status() >= 500 && errores.push(`${r.status()} ${r.url()}`),
    );

    await escenario("chico", { hoy, anios: 2 });
    for (const ruta of PANTALLAS) {
      await page.goto(ruta);
      await expect(page.getByRole("main"), ruta).toBeVisible({
        timeout: 30_000,
      });
      await page.waitForLoadState("networkidle");
      await expect(
        page.locator("#error-title"),
        `${ruta}: pantalla de error`,
      ).toHaveCount(0);
    }
    expect(errores).toEqual([]);
  });
}
