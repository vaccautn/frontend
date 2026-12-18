import { crearApi, entrarComo, expect, test } from "./fixtures";

type Participante = { resultado: { id: number } };

/**
 * Flujo 8: un veterinario invitado al campo trabaja en él y el propietario ve
 * lo que hizo en el historial.
 */
test("el veterinario invitado carga el tacto y el propietario lo ve en el historial", async ({
  browser,
  page,
  request,
  escenario,
}) => {
  test.skip(
    test.info().project.name === "celular",
    "el cambio de campo está en el menú de la cuenta de la sidebar",
  );
  test.setTimeout(120_000);
  const e = await escenario("chico", { hoy: "2027-03-10", colaborador: true });
  const veterinaria = e.colaborador!;

  const contexto = await browser.newContext();
  const pagina = await contexto.newPage();
  await entrarComo(pagina, veterinaria);
  await pagina.clock.setFixedTime(new Date("2027-03-10T12:00:00-03:00"));
  await pagina.goto("/inicio");
  await pagina
    .getByRole("button", { name: /Veterinaria Prueba/ })
    .click({ timeout: 30_000 });
  await pagina.getByRole("menuitem", { name: /Campo de Productor/ }).click();
  await pagina.goto("/ciclo/servicio");
  await expect(pagina.getByText("30 vacas sin tacto")).toBeVisible({
    timeout: 30_000,
  });

  // El tacto en sí se prueba en tacto.spec.ts: acá alcanza con cargarlo por la API como la veterinaria.
  const api = crearApi(request, veterinaria.access_token, e.campo_id);
  const servicioId = Object.values(e.servicios).at(-1);
  const [primera] = await api<Participante[]>(
    "GET",
    `/servicios/${servicioId}/participantes`,
  );
  await api("PATCH", `/servicios/${servicioId}/resultados`, {
    fecha_diagnostico: "2027-03-10",
    resultados: [{ resultado_id: primera.resultado.id, estado: "VACIA" }],
  });
  await contexto.close();

  await page.goto("/historial");
  await expect(
    page
      .getByRole("listitem")
      .filter({ hasText: "Veterinaria Prueba" })
      .filter({ hasText: "cargó el diagnóstico" }),
  ).toBeVisible({ timeout: 30_000 });
});
