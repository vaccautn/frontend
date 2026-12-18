import { correrReloj, expect, test } from "./fixtures";

/**
 * Flujo 4: aviso para definir el servicio. Sube de tono a medida que se acerca
 * el 1/11 sin servicio definido: tarea (14 días antes, en Inicio), advertencia
 * (7 días antes, en todas las pantallas, se puede ocultar hasta mañana) y
 * urgente (desde el día planificado, no se oculta). Al definirlo, desaparece.
 */
test("el aviso sube de tono con los días y se va al definir el servicio", async ({
  page,
  request,
  escenario,
}) => {
  test.setTimeout(120_000);
  // El escenario define el servicio el 20/10: el 19 todavía no está.
  await escenario("chico", { hoy: "2026-10-19" });

  await page.goto("/inicio");
  const aviso = page.locator(".aviso-servicio");
  await expect(
    page
      .getByRole("status")
      .filter({ hasText: "El servicio empieza en 13 días" }),
  ).toBeVisible({
    timeout: 30_000,
  });
  // La tarea no se muestra como banda en las otras pantallas.
  await page.goto("/rodeo");
  await expect(aviso).toHaveCount(0);

  await correrReloj(page, request, "2026-10-27");
  await page.goto("/rodeo");
  const advertencia = page
    .getByRole("status")
    .filter({ hasText: "El servicio empieza en 5 días" });
  await expect(advertencia).toBeVisible({ timeout: 30_000 });
  await advertencia
    .getByRole("button", { name: "Ocultar hasta mañana" })
    .click();
  await expect(advertencia).toHaveCount(0);
  await page.goto("/historial");
  await expect(page.locator(".aviso-servicio--banda")).toHaveCount(0);

  await correrReloj(page, request, "2026-11-03");
  await page.goto("/rodeo");
  const urgente = page
    .getByRole("alert")
    .filter({ hasText: "Falta definir el servicio" });
  await expect(urgente).toBeVisible({ timeout: 30_000 });
  await expect(
    urgente.getByRole("button", { name: "Ocultar hasta mañana" }),
  ).toHaveCount(0);

  await urgente.getByRole("button", { name: "Definir servicio" }).click();
  await expect(
    page.getByRole("heading", { name: "Definir servicio" }),
  ).toBeVisible({ timeout: 30_000 });
  for (const lote of [/^Vacas/, /^Vaquillonas/, /^Toros/]) {
    const casilla = page.getByRole("checkbox", { name: lote });
    if (!(await casilla.isChecked())) await casilla.check();
  }
  await page.getByRole("button", { name: "Definir servicio" }).last().click();

  await page.goto("/rodeo");
  await expect(page.getByRole("main")).toBeVisible();
  await page.waitForLoadState("networkidle");
  await expect(page.locator(".aviso-servicio")).toHaveCount(0);
});
