import { expect, test } from "./fixtures";

type Participante = {
  animal: { id: number; caravana: string };
  resultado: { estado: string; resultado_parto: string | null };
};

/**
 * Flujo 3: parición en la recorrida. Con el celular, se carga el parto con la
 * caravana de la madre: el sistema busca el servicio que lo originó y la vaca
 * pasa a parida.
 */
test("registrar un parto desde la pestaña Parición", async ({
  page,
  escenario,
}) => {
  test.setTimeout(120_000);
  // Tacto hecho en marzo; los partos del escenario arrancan el 11/8.
  const { api, servicios } = await escenario("chico", {
    hoy: "2027-08-09",
    anios: 2,
  });
  const servicioId = Object.values(servicios).at(-1);
  const participantes = await api<Participante[]>(
    "GET",
    `/servicios/${servicioId}/participantes`,
  );
  const madre = participantes.find((p) => p.resultado.estado === "PRENADA")!;

  await page.goto("/ciclo/paricion");
  await page
    .getByRole("button", { name: "Registrar parto" })
    .click({ timeout: 30_000 });
  const formulario = page.getByRole("form", { name: "Registrar parto" });
  await formulario
    .getByLabel("Caravana de la madre")
    .fill(madre.animal.caravana);
  // Los radios son inputs ocultos con una etiqueta estilizada: se toca la etiqueta.
  await formulario.getByText("Vivo", { exact: true }).click();
  await formulario.getByText("Hembra", { exact: true }).click();
  await formulario.getByRole("button", { name: "Guardar parto" }).click();

  await expect(
    page.getByText(`Parto de ${madre.animal.caravana} registrado.`),
  ).toBeVisible();
  const despues = await api<Participante[]>(
    "GET",
    `/servicios/${servicioId}/participantes`,
  );
  // La preñez y el parto son dos hechos distintos: el resultado guarda los dos.
  expect(
    despues.find((p) => p.animal.id === madre.animal.id)?.resultado,
  ).toMatchObject({ estado: "PRENADA", resultado_parto: "VIVO" });
});

test("un parto con caravana desconocida avisa sin perder lo cargado", async ({
  page,
  escenario,
}) => {
  test.setTimeout(120_000);
  const { cuig } = await escenario("chico", { hoy: "2027-08-09", anios: 2 });

  await page.goto("/ciclo/paricion");
  await page
    .getByRole("button", { name: "Registrar parto" })
    .click({ timeout: 30_000 });
  const formulario = page.getByRole("form", { name: "Registrar parto" });
  await formulario.getByLabel("Caravana de la madre").fill(`${cuig}Z9999`);
  await formulario.getByText("Vivo", { exact: true }).click();
  await formulario.getByRole("button", { name: "Guardar parto" }).click();

  await expect(formulario.getByRole("alert")).toBeVisible();
  await expect(formulario.getByLabel("Caravana de la madre")).toHaveValue(
    `${cuig}Z9999`,
  );
});
