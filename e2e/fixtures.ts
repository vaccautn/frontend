import {
  test as base,
  expect,
  type APIRequestContext,
  type Page,
} from "@playwright/test";

export const API = process.env.E2E_API_BASE_URL ?? "http://127.0.0.1:8010/api";

type Metodo = "GET" | "POST" | "PATCH" | "PUT" | "DELETE";
type Api = <T>(metodo: Metodo, ruta: string, datos?: unknown) => Promise<T>;

/** Credenciales y sesión iniciada, como las devuelve /auth/login. */
export type Cuenta = {
  email: string;
  password: string;
  access_token: string;
  token_type: string;
  user: { id: number; nombre: string; apellido: string; email: string };
};

/** Lo que devuelve el backend al crear un escenario (ver backend/app/e2e/escenarios.py). */
export type Escenario = {
  escenario: string;
  hoy: string;
  cuig: string;
  campo_id: number;
  lotes: Record<"Vacas" | "Vaquillonas" | "Toros", number>;
  servicios: Record<string, number>;
  resumen: Record<string, number>;
  productor: Cuenta;
  colaborador?: Cuenta;
  /** Llamadas a la API como el productor del escenario. */
  api: Api;
};

export type OpcionesEscenario = {
  /** Día en que termina la historia y en que quedan el backend y el navegador (AAAA-MM-DD). */
  hoy?: string;
  vientres?: number;
  anios?: number;
  tacto?: boolean;
  colaborador?: boolean;
  semilla?: number;
};

type Productor = {
  token: string;
  /** CUIG al azar para que las caravanas no choquen entre tests. */
  cuig: string;
  caravana: (numero: number) => string;
  api: Api;
};

/** Llamadas a la API con el token de una cuenta; con `campoId`, dentro de ese campo (X-Campo-ID). */
export function crearApi(
  request: APIRequestContext,
  token: string,
  campoId?: number,
): Api {
  const headers: Record<string, string> = { Authorization: `Bearer ${token}` };
  if (campoId) headers["X-Campo-ID"] = String(campoId);
  return async (metodo, ruta, datos) => {
    const respuesta = await request.fetch(`${API}${ruta}`, {
      method: metodo,
      headers,
      data: datos,
    });
    expect(
      respuesta.ok(),
      `${metodo} ${ruta}: ${await respuesta.text()}`,
    ).toBeTruthy();
    return respuesta.status() === 204 ? (undefined as never) : respuesta.json();
  };
}

/** Deja la página con la sesión de `cuenta` iniciada (vale para la próxima navegación). */
export async function entrarComo(page: Page, cuenta: Cuenta) {
  await page.addInitScript((datos) => {
    localStorage.setItem("auth.accessToken", datos.access_token);
    localStorage.setItem("auth.tokenType", datos.token_type);
    localStorage.setItem("auth.user", JSON.stringify(datos.user));
  }, cuenta);
}

/** Corre el "hoy" del backend y del navegador. Sin fecha, vuelve a la real. */
export async function correrReloj(
  page: Page,
  request: APIRequestContext,
  hoy?: string,
) {
  const respuesta = await request.put(`${API}/e2e/reloj`, {
    data: { hoy: hoy ?? null },
  });
  expect(respuesta.ok(), "¿El backend corre con MODO_E2E=true?").toBeTruthy();
  // Mediodía en Argentina: el mismo día en cualquier zona horaria del navegador de pruebas.
  if (hoy) await page.clock.setFixedTime(new Date(`${hoy}T12:00:00-03:00`));
}

export const test = base.extend<{
  /** Productor nuevo, sin datos y ya logueado (escenario "vacio"), con el reloj en la fecha real. */
  productor: Productor;
  /** Carga un escenario, inicia sesión como su productor y pone el reloj en su `hoy`. */
  escenario: (
    nombre: string,
    opciones?: OpcionesEscenario,
  ) => Promise<Escenario>;
}>({
  escenario: async ({ page, request }, entregar) => {
    await entregar(async (nombre, opciones = {}) => {
      const respuesta = await request.post(`${API}/e2e/escenarios/${nombre}`, {
        data: opciones,
        timeout: 120_000,
      });
      expect(respuesta.ok(), await respuesta.text()).toBeTruthy();
      const datos = (await respuesta.json()) as Omit<Escenario, "api">;
      await entrarComo(page, datos.productor);
      if (opciones.hoy) await correrReloj(page, request, opciones.hoy);
      return { ...datos, api: crearApi(request, datos.productor.access_token) };
    });
  },

  // El segundo parámetro de un fixture suele llamarse `use`; con otro nombre no lo confunde la regla de hooks de React.
  productor: async ({ escenario }, entregar) => {
    const { productor, cuig, api } = await escenario("vacio");
    await entregar({
      token: productor.access_token,
      cuig,
      // Código del animal A000-A999 y un dígito final (todavía no se verifica el dígito verificador).
      caravana: (numero) => `${cuig}A${String(numero).padStart(3, "0")}5`,
      api,
    });
  },
});

export { expect };

/** Planilla CSV como la guarda Excel en español: ";" y BOM. */
export function planilla(filas: string[][]) {
  const encabezado = [
    "caravana",
    "categoria",
    "lote",
    "origen",
    "fecha_nacimiento",
    "raza",
  ];
  const contenido =
    "﻿" + [encabezado, ...filas].map((fila) => fila.join(";")).join("\r\n");
  return {
    name: "animales.csv",
    mimeType: "text/csv",
    buffer: Buffer.from(contenido, "utf-8"),
  };
}
