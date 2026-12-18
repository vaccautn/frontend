import type { Page } from "@playwright/test";
import { expect, test } from "./fixtures";

/**
 * El lector VaccaWho con un puerto serie simulado: Playwright no puede abrir un
 * puerto real, así que antes de cargar la página se reemplaza `navigator.serial`
 * por uno falso. La app usa su código de Web Serial de siempre; el test escribe
 * en el puerto las mismas líneas que mandaría el firmware.
 */

// Las pantallas se cargan lazy: la primera vez, Vite las compila al navegar.
const CARGA_PANTALLA = { timeout: 30_000 };

type Animal = { id: number; caravana: string; estado: string; lote_id: number };
type Lote = { id: number; nombre: string };

async function simularPuertoSerie(page: Page) {
  await page.addInitScript(() => {
    const codificador = new TextEncoder();
    let controlador: ReadableStreamDefaultController<Uint8Array> | null = null;
    const puerto = {
      readable: new ReadableStream<Uint8Array>({
        start: (c) => {
          controlador = c;
        },
      }),
      open: async () => {},
      close: async () => {},
    };
    Object.defineProperty(navigator, "serial", {
      configurable: true,
      value: {
        requestPort: async () => puerto,
        addEventListener: () => {},
        removeEventListener: () => {},
      },
    });
    (window as unknown as { __vaccawho: unknown }).__vaccawho = {
      enviar: (linea: string) => controlador?.enqueue(codificador.encode(`${linea}\r\n`)),
    };
  });
}

/** El botón está en Configuración → Lector; la conexión sigue activa al navegar dentro de la app. */
async function conectarLector(page: Page) {
  await page.goto("/configuracion?seccion=lector");
  await page.getByRole("button", { name: "Conectar el lector VaccaWho" }).click(CARGA_PANTALLA);
  await expect(page.getByRole("button", { name: "Desconectar el lector VaccaWho" })).toBeVisible();
}

async function leer(page: Page, linea: string) {
  await page.evaluate(
    (texto) => (window as unknown as { __vaccawho: { enviar: (l: string) => void } }).__vaccawho.enviar(texto),
    linea,
  );
}

test.describe("Lector VaccaWho", () => {
  let lote: Lote;

  test.beforeEach(async ({ page, productor }) => {
    lote = await productor.api<Lote>("POST", "/lotes/", {
      nombre: "Lote Norte",
      categoria: "VACA_SECA",
      usuario_administrador_id: 0,
    });
    await simularPuertoSerie(page);
  });

  test("leer la caravana de un animal del rodeo abre su ficha", async ({ page, productor }) => {
    const animal = await productor.api<Animal>("POST", "/animales/registrar-animal", {
      caravana: productor.caravana(1),
      categoria: "VACA_SECA",
      lote_id: lote.id,
    });

    await conectarLector(page);
    await leer(page, "VaccaWho listo");
    await leer(page, `CARAVANA:${productor.caravana(1)}`);

    await expect(page).toHaveURL(new RegExp(`/rodeo/${animal.id}$`));
    await expect(page.getByRole("heading", { name: productor.caravana(1) })).toBeVisible(CARGA_PANTALLA);
  });

  test("leer una caravana que no está abre el alta precargada y la carga", async ({ page, productor }) => {
    const caravana = productor.caravana(2);
    await conectarLector(page);
    await leer(page, `CARAVANA:${caravana}`);

    await expect(page).toHaveURL(/\/rodeo\/nuevo$/);
    const campoCaravana = page.getByPlaceholder("AB123 A001 5");
    await expect(campoCaravana).toHaveValue(caravana, CARGA_PANTALLA);
    await expect(campoCaravana).toHaveAttribute("readonly", "");

    await page.getByRole("combobox").filter({ hasText: "Seleccioná un lote" }).click();
    // Las opciones del select se dibujan en un portal que el drawer marca aria-hidden.
    await page.locator('[data-part="item"][role="option"]', { hasText: "Lote Norte" }).click();
    await page.getByRole("button", { name: "Registrar animal" }).click();

    await expect(page).toHaveURL(/\/rodeo$/);
    const animales = await productor.api<Animal[]>("GET", `/animales/?caravana=${caravana}`);
    expect(animales).toEqual([expect.objectContaining({ caravana, estado: "ACTIVO", lote_id: lote.id })]);
  });

  test("leer un animal dado de baja ofrece reactivarlo", async ({ page, productor }) => {
    const animal = await productor.api<Animal>("POST", "/animales/registrar-animal", {
      caravana: productor.caravana(3),
      categoria: "VACA_SECA",
      lote_id: lote.id,
    });
    await productor.api("PATCH", `/animales/${animal.id}`, { estado: "VENDIDO" });

    await conectarLector(page);
    await leer(page, `CARAVANA:${productor.caravana(3)}`);

    await expect(page).toHaveURL(new RegExp(`/rodeo/${animal.id}$`));
    await expect(page.getByText("Este animal no está activo")).toBeVisible(CARGA_PANTALLA);
    await page.getByRole("button", { name: "Reactivar" }).click();
    await page.getByRole("dialog").getByRole("button", { name: "Reactivar" }).click();

    await expect(page.getByText("Este animal no está activo")).toHaveCount(0);
    const [actualizado] = await productor.api<Animal[]>("GET", `/animales/?caravana=${productor.caravana(3)}`);
    expect(actualizado.estado).toBe("ACTIVO");
  });
});
