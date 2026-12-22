import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ChakraProvider } from "@chakra-ui/react";
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";
import { system } from "@/lib/chakra/theme";
import { ApiError } from "@/services/httpClient";
import { BotonLector } from "./BotonLector";
import { LectorProvider } from "./LectorProvider";
import { useCambiosSinGuardar, VENTANA_RELECTURA_MS } from "./contexto";
import { FuentePrueba } from "./fuentes";

const servicio = vi.hoisted(() => ({ getAnimalPorIdentificacion: vi.fn() }));
vi.mock("@/features/animales/services/animalesService", () => servicio);

const toast = vi.hoisted(() => ({
  success: vi.fn(),
  error: vi.fn(),
  warning: vi.fn(),
  info: vi.fn(),
}));
vi.mock("react-toastify", () => ({ toast }));

/** Muestra dónde se está y con qué lectura se llegó. */
function Pantalla({ nombre }: { nombre: string }) {
  const { state } = useLocation();
  const lectura = (state as { lectura?: { tipo: string; codigo: string } })
    ?.lectura;
  return (
    <p>
      {nombre}
      {lectura && ` (${lectura.tipo} ${lectura.codigo})`}
    </p>
  );
}

function FormularioConCambios() {
  useCambiosSinGuardar(true);
  return <p>Formulario a medias</p>;
}

function renderizar(fuente: FuentePrueba, ruta = "/inicio") {
  return render(
    <ChakraProvider value={system}>
      <MemoryRouter initialEntries={[ruta]}>
        <LectorProvider fuente={fuente}>
          <BotonLector />
          <Routes>
            <Route path="/inicio" element={<Pantalla nombre="Inicio" />} />
            <Route path="/formulario" element={<FormularioConCambios />} />
            <Route
              path="/potreros/carga-tabla"
              element={<Pantalla nombre="Carga manual" />}
            />
            <Route
              path="/animal/:id"
              element={<Pantalla nombre="Ficha del animal" />}
            />
          </Routes>
        </LectorProvider>
      </MemoryRouter>
    </ChakraProvider>,
  );
}

const ANIMAL = { id: 7, caravana: "AB123A0015", estado: "ACTIVO" };

describe("LectorProvider", () => {
  let fuente: FuentePrueba;
  let ahora: number;

  beforeEach(() => {
    vi.clearAllMocks();
    fuente = new FuentePrueba();
    ahora = 1_000_000;
    vi.spyOn(Date, "now").mockImplementation(() => ahora);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  const leer = (linea: string) => act(() => fuente.inyectar(linea));

  it("si la caravana es de un animal del rodeo, abre su ficha", async () => {
    servicio.getAnimalPorIdentificacion.mockResolvedValue(ANIMAL);
    renderizar(fuente);
    leer("CARAVANA:AB123A0015");
    expect(
      await screen.findByText("Ficha del animal (caravana AB123A0015)"),
    ).toBeInTheDocument();
    expect(servicio.getAnimalPorIdentificacion).toHaveBeenCalledWith(
      "AB123A0015",
    );
  });

  it("si no existe, abre la carga manual con lo leído", async () => {
    servicio.getAnimalPorIdentificacion.mockRejectedValue(
      new ApiError(404, "No hay ningún animal con ese EID en el rodeo"),
    );
    renderizar(fuente);
    leer("EID:032000123456789");
    expect(
      await screen.findByText("Carga manual (eid 032000123456789)"),
    ).toBeInTheDocument();
  });

  it("si no es una caravana válida, lo avisa y no navega", async () => {
    servicio.getAnimalPorIdentificacion.mockRejectedValue(
      new ApiError(422, "La caravana debe tener el formato de SENASA"),
    );
    renderizar(fuente);
    leer("CARAVANA:04A3B21F");
    await vi.waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith(
        "La caravana debe tener el formato de SENASA",
      ),
    );
    expect(screen.getByText("Inicio")).toBeInTheDocument();
  });

  it("si falla la consulta, lo avisa", async () => {
    servicio.getAnimalPorIdentificacion.mockRejectedValue(new TypeError());
    renderizar(fuente);
    leer("CARAVANA:AB123A0015");
    await vi.waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith(
        "No se pudo buscar la caravana AB123A0015. Probá de nuevo.",
      ),
    );
  });

  it("muestra los errores del lector", () => {
    renderizar(fuente);
    leer("ERROR:SIN_DATOS");
    expect(toast.warning).toHaveBeenCalledWith(
      expect.stringMatching(/no tiene una caravana/),
    );
    expect(servicio.getAnimalPorIdentificacion).not.toHaveBeenCalled();
  });

  it("ignora la misma caravana si llega de nuevo dentro de la ventana", async () => {
    servicio.getAnimalPorIdentificacion.mockResolvedValue(ANIMAL);
    renderizar(fuente);
    leer("CARAVANA:AB123A0015");
    ahora += VENTANA_RELECTURA_MS - 1;
    leer("CARAVANA:AB123A0015");
    expect(servicio.getAnimalPorIdentificacion).toHaveBeenCalledTimes(1);

    leer("CARAVANA:AB123A0025");
    expect(servicio.getAnimalPorIdentificacion).toHaveBeenCalledTimes(2);

    ahora += VENTANA_RELECTURA_MS;
    leer("CARAVANA:AB123A0025");
    expect(servicio.getAnimalPorIdentificacion).toHaveBeenCalledTimes(3);
    await screen.findByText(/Ficha del animal/);
  });

  describe("con un formulario con cambios sin guardar", () => {
    it("pide confirmación y, si se descarta, navega", async () => {
      servicio.getAnimalPorIdentificacion.mockResolvedValue(ANIMAL);
      renderizar(fuente, "/formulario");
      leer("CARAVANA:AB123A0015");

      expect(
        await screen.findByText(/Leíste la caravana AB123A0015/),
      ).toBeInTheDocument();
      expect(servicio.getAnimalPorIdentificacion).not.toHaveBeenCalled();

      await userEvent.click(
        screen.getByRole("button", { name: "Descartar cambios" }),
      );
      expect(
        await screen.findByText("Ficha del animal (caravana AB123A0015)"),
      ).toBeInTheDocument();
    });

    it("si se cancela, se queda en el formulario", async () => {
      renderizar(fuente, "/formulario");
      leer("CARAVANA:AB123A0015");
      await userEvent.click(
        await screen.findByRole("button", { name: "Cancelar" }),
      );
      expect(screen.getByText("Formulario a medias")).toBeInTheDocument();
      expect(servicio.getAnimalPorIdentificacion).not.toHaveBeenCalled();
    });
  });
});

describe("BotonLector", () => {
  beforeEach(() => vi.clearAllMocks());

  it("conecta, muestra el estado y desconecta", async () => {
    const fuente = new FuentePrueba();
    renderizar(fuente);

    await userEvent.click(
      screen.getByRole("button", { name: "Conectar el lector VaccaWho" }),
    );
    expect(fuente.conectada).toBe(true);
    expect(screen.getByText("Lector conectado")).toBeInTheDocument();

    await userEvent.click(
      screen.getByRole("button", { name: "Desconectar el lector VaccaWho" }),
    );
    expect(fuente.conectada).toBe(false);
    expect(screen.getByText("Conectar lector")).toBeInTheDocument();
  });

  it("si se pierde la conexión, ofrece reconectar", () => {
    const fuente = new FuentePrueba();
    renderizar(fuente);
    act(() => fuente.perderConexion());
    expect(
      screen.getByRole("button", { name: "Reconectar el lector VaccaWho" }),
    ).toHaveAttribute("title", "Se perdió la conexión con el lector.");
  });

  it("si el navegador no lo soporta, queda deshabilitado y explica por qué", async () => {
    const fuente = new FuentePrueba({ disponible: false });
    renderizar(fuente);
    const boton = screen.getByRole("button", { name: /no disponible/ });
    expect(boton).toHaveAttribute("aria-disabled", "true");
    await userEvent.click(boton);
    expect(toast.info).toHaveBeenCalledWith(
      expect.stringMatching(/Usá Chrome o Edge/),
    );
    expect(fuente.conectada).toBe(false);
  });
});
