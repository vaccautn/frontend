import type { Page } from "@playwright/test";
import { correrReloj, expect, test, type Escenario } from "./fixtures";

/**
 * Un año de cría completo sobre el mismo rodeo, corriendo el reloj etapa por
 * etapa. Las acciones van por la API (cada pantalla tiene su propio test); lo
 * que se verifica es que el ciclo avance solo con las fechas y muestre bien
 * cada etapa: es el test que atrapa regresiones de fechas y transiciones.
 */

type Animal = { id: number; caravana: string };
type Participante = {
  animal: Animal;
  resultado: { id: number; estado: string; tipo_prenez: string | null };
};

async function vientres(e: Escenario) {
  const [vacas, vaquillonas] = await Promise.all([
    e.api<Animal[]>("GET", `/lotes/${e.lotes.Vacas}/animales`),
    e.api<Animal[]>("GET", `/lotes/${e.lotes.Vaquillonas}/animales`),
  ]);
  return [...vacas, ...vaquillonas];
}

async function sesionDeCC(e: Escenario, dia: string, momento: string) {
  const sesion = await e.api<{ id: number }>("POST", "/sesiones-captura/", {
    fecha_inicio: `${dia}T08:00`,
    momento,
  });
  for (const [i, vaca] of (await vientres(e)).entries()) {
    await e.api("POST", `/sesiones-captura/${sesion.id}/entradas`, {
      animal_id: vaca.id,
      valor_cc: 2 + (i % 3),
    });
  }
  await e.api("PATCH", `/sesiones-captura/${sesion.id}`, { estado: "CERRADA" });
}

/** En /ciclo, el encabezado dice en qué etapa está el ciclo ("ahora: parición · sigue …"). */
async function etapa(page: Page, ahora: string) {
  await page.goto("/ciclo");
  await expect(page.getByText(`ahora: ${ahora}`)).toBeVisible({
    timeout: 30_000,
  });
}

test("un año de cría de punta a punta", async ({
  page,
  request,
  escenario,
}) => {
  test.setTimeout(300_000);
  // Rodeo cargado hace un año; el servicio 2025 ya tuvo su tacto (16/3/2026).
  const e = await escenario("chico", { hoy: "2026-03-20" });
  await page.goto("/ciclo");
  await expect(
    page.getByRole("heading", { name: "Ciclo 2026-27" }),
  ).toBeVisible({ timeout: 30_000 });

  await test.step("CC pre-parto", async () => {
    await correrReloj(page, request, "2026-06-12");
    await sesionDeCC(e, "2026-06-12", "PRE_PARTO");
    await etapa(page, "cc pre-parto");
    await expect(page.getByText("30 evaluaciones").first()).toBeVisible();
  });

  await test.step("parición", async () => {
    await correrReloj(page, request, "2026-08-25");
    const servicio2025 = e.servicios["2025"];
    const prenadas = (
      await e.api<Participante[]>(
        "GET",
        `/servicios/${servicio2025}/participantes`,
      )
    ).filter((p) => p.resultado.estado === "PRENADA");
    for (const p of prenadas.slice(0, 5)) {
      await e.api("POST", "/partos", {
        animal_id: p.animal.id,
        fecha: "2026-08-20",
        resultado: "VIVO",
      });
    }
    await etapa(page, "parición");
    await page.goto("/ciclo/paricion");
    await expect(page.getByRole("button", { name: /^Paridas 5/ })).toBeVisible({
      timeout: 30_000,
    });
  });

  await test.step("CC pre-servicio", async () => {
    await correrReloj(page, request, "2026-10-02");
    await sesionDeCC(e, "2026-10-02", "PRE_SERVICIO");
    // El 2/10 la parición sigue en curso: el encabezado dice "ahora: parición".
    await etapa(page, "parición");
    // Los indicadores de CC pre-parto y pre-servicio ya tienen sus 30 evaluaciones.
    await expect(page.getByText(/^Promedio de 30 evaluaciones/)).toHaveCount(2);
  });

  let servicioId = 0;
  await test.step("definir el servicio y que arranque solo", async () => {
    await correrReloj(page, request, "2026-10-20");
    servicioId = (
      await e.api<{ id: number }>("POST", "/servicios/", {
        nombre: "Servicio 2026",
        fecha_inicio: "2026-11-01",
        fecha_fin: "2027-01-15",
      })
    ).id;
    for (const lote of Object.values(e.lotes))
      await e.api("POST", `/servicios/${servicioId}/lotes`, { lote_id: lote });
    await correrReloj(page, request, "2026-11-05");
    await etapa(page, "servicio");
  });

  await test.step("el servicio termina y pide el tacto", async () => {
    await correrReloj(page, request, "2027-01-20");
    await page.goto("/ciclo/servicio");
    await expect(page.getByText("Falta tacto")).toBeVisible({
      timeout: 30_000,
    });
  });

  await test.step("tacto", async () => {
    await correrReloj(page, request, "2027-03-16");
    const participantes = await e.api<Participante[]>(
      "GET",
      `/servicios/${servicioId}/participantes`,
    );
    await e.api("PATCH", `/servicios/${servicioId}/resultados`, {
      fecha_diagnostico: "2027-03-16",
      resultados: participantes.map((p, i) =>
        i % 5 === 0
          ? { resultado_id: p.resultado.id, estado: "VACIA" }
          : {
              resultado_id: p.resultado.id,
              estado: "PRENADA",
              tipo_prenez: "CABEZA",
            },
      ),
    });
    await page.goto("/ciclo/servicio");
    await expect(
      page.getByRole("button", { name: /^Sin tacto 0/ }),
    ).toBeVisible({ timeout: 30_000 });
  });

  await test.step("empieza el ciclo siguiente", async () => {
    await correrReloj(page, request, "2027-03-20");
    await page.goto("/ciclo");
    await expect(
      page.getByRole("heading", { name: "Ciclo 2027-28" }),
    ).toBeVisible({ timeout: 30_000 });
    await expect(
      page.getByRole("button", { name: "Ciclo 2026-27" }),
    ).toBeVisible();
  });
});
