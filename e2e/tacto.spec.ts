import { expect, test } from "./fixtures";

type Participante = {
  animal: { caravana: string };
  resultado: { estado: string; tipo_prenez: string | null };
};

/**
 * Flujo 5: tacto en la manga. El servicio terminó el 15/1 y el tacto está
 * planificado para el 16/3. Se diagnostica vaca por vaca (en celular, como
 * se hace en la manga), se guarda y queda el resultado de cada una.
 */
test("cargar el tacto vaca por vaca", async ({ page, escenario }) => {
  test.setTimeout(120_000);
  // El escenario hace su tacto el 16/3: unos días antes, queda pendiente para el test.
  const { api, servicios } = await escenario("chico", { hoy: "2027-03-10" });
  await page.goto("/ciclo/servicio");
  await page
    .getByRole("button", { name: "Cargar tacto" })
    .click({ timeout: 30_000 });

  // Los radios son inputs ocultos con una etiqueta estilizada: se toca la etiqueta, como en la manga.
  const filas = page.getByRole("row").filter({
    has: page.getByRole("radiogroup", { name: /^Diagnóstico de la vaca/ }),
  });
  await expect(filas.first()).toBeVisible();
  const caravanas: string[] = [];
  for (const i of [0, 1, 2]) {
    const fila = filas.nth(i);
    caravanas.push(await fila.getByRole("rowheader").innerText());
    await fila.getByText(i < 2 ? "Preñada" : "Vacía", { exact: true }).click();
    // Una preñada se clasifica por el momento del servicio en que quedó.
    if (i < 2)
      await fila
        .getByRole("combobox", { name: /^Tipo de preñez/ })
        .selectOption("CABEZA");
  }
  await expect(page.getByText("3 de 30 diagnosticadas")).toBeVisible();
  await page.getByRole("button", { name: "Guardar tacto" }).click();
  await expect(page.getByText("Tacto guardado.")).toBeVisible();

  const servicioId = Object.values(servicios).at(-1);
  const participantes = await api<Participante[]>(
    "GET",
    `/servicios/${servicioId}/participantes`,
  );
  const estado = (caravana: string) =>
    participantes.find((p) => p.animal.caravana === caravana)?.resultado;
  expect(estado(caravanas[0])).toMatchObject({
    estado: "PRENADA",
    tipo_prenez: "CABEZA",
  });
  expect(estado(caravanas[1])).toMatchObject({
    estado: "PRENADA",
    tipo_prenez: "CABEZA",
  });
  expect(estado(caravanas[2])).toMatchObject({ estado: "VACIA" });
  await expect(
    page.getByRole("button", { name: /^Sin tacto 27/ }),
  ).toBeVisible();
});
