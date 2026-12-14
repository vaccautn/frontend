import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { ChakraProvider } from "@chakra-ui/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { system } from "@/lib/chakra/theme";
import type { Lectura } from "@/features/lector";
import AnimalesNuevoPage from "./AnimalesNuevoPage";

// El drawer con Chakra tarda en montarse la primera vez en jsdom.
vi.setConfig({ testTimeout: 30_000 });

vi.mock("@/features/lotes/services/lotesService", () => ({
  getLotes: vi.fn().mockResolvedValue([
    { id: 1, nombre: "Lote Norte", categoria: "VACA_SECA", activo: true },
  ]),
  createLote: vi.fn(),
}));
vi.mock("@/features/animales/services/animalesService", () => ({
  registerAnimal: vi.fn(),
}));
vi.mock("@/features/auth", () => ({
  useAuth: () => ({ user: { id: 1 } }),
  normalizeBackendDetail: (detail: string) => detail,
}));

function renderizar(lectura?: Lectura) {
  render(
    <ChakraProvider value={system}>
      <MemoryRouter
        initialEntries={[
          { pathname: "/rodeo/nuevo", state: lectura ? { lectura } : null },
        ]}
      >
        <Routes>
          <Route path="/rodeo/nuevo" element={<AnimalesNuevoPage />} />
        </Routes>
      </MemoryRouter>
    </ChakraProvider>,
  );
}

const campo = (placeholder: string) =>
  screen.getByPlaceholderText(placeholder) as HTMLInputElement;

describe("AnimalesNuevoPage con una lectura del VaccaWho", () => {
  it("precarga la caravana leída y no deja editarla", async () => {
    renderizar({ tipo: "caravana", codigo: "AB123A0015" });
    await screen.findByText("Leída con el lector: no está en tu rodeo.");
    expect(campo("AB123 A001 5")).toHaveValue("AB123A0015");
    expect(campo("AB123 A001 5")).toHaveAttribute("readonly");
    expect(campo("032 000 123456789")).not.toHaveAttribute("readonly");
  });

  it("si se leyó un EID, lo precarga y la caravana visual queda para completar", async () => {
    renderizar({ tipo: "eid", codigo: "032000123456789" });
    await screen.findByText(/Leído con el lector/);
    expect(campo("032 000 123456789")).toHaveValue("032000123456789");
    expect(campo("032 000 123456789")).toHaveAttribute("readonly");
    expect(campo("AB123 A001 5")).toHaveValue("");
    expect(campo("AB123 A001 5")).not.toHaveAttribute("readonly");
  });

  it("sin lectura, el alta es la de siempre", async () => {
    renderizar();
    await screen.findByText(/Caravana visual: CUIG/);
    expect(campo("AB123 A001 5")).toHaveValue("");
    expect(campo("AB123 A001 5")).not.toHaveAttribute("readonly");
  });
});
