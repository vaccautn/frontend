import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderConApp } from "@/test/render";
import type { Animal } from "@/features/animales/types";
import type { LoteOption } from "@/features/lotes/types";
import { ApiError } from "@/services/httpClient";
import { ReactivarAnimalDialog } from "./ReactivarAnimalDialog";

const servicio = vi.hoisted(() => ({ updateAnimal: vi.fn() }));
vi.mock("@/features/animales/services/animalesService", () => servicio);

const LOTES: LoteOption[] = [
  { id: 1, nombre: "Lote Norte", categorias: ["VACA_SECA"], activo: true },
  { id: 2, nombre: "Lote Viejo", categorias: ["VACA_SECA"], activo: false },
];

const animal = (lote_id: number | null) =>
  ({
    id: 7,
    caravana: "AB123A0015",
    estado: "VENDIDO",
    lote_id,
  }) as Animal;

function renderizar(lote_id: number | null) {
  const onReactivado = vi.fn();
  renderConApp(
    <ReactivarAnimalDialog
      open
      animal={animal(lote_id)}
      lotes={LOTES}
      onClose={vi.fn()}
      onReactivado={onReactivado}
    />,
  );
  return onReactivado;
}

describe("ReactivarAnimalDialog", () => {
  beforeEach(() => vi.clearAllMocks());

  it("si su lote está activo, lo reactiva ahí", async () => {
    servicio.updateAnimal.mockResolvedValue({ ...animal(1), estado: "ACTIVO" });
    const onReactivado = renderizar(1);
    expect(
      screen.getByText(/vuelve a estar activo en el lote Lote Norte/),
    ).toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "Reactivar" }));

    expect(servicio.updateAnimal).toHaveBeenCalledWith(7, { estado: "ACTIVO" });
    expect(onReactivado).toHaveBeenCalledWith(
      expect.objectContaining({ estado: "ACTIVO" }),
    );
  });

  it("si su lote está inactivo, pide elegir un lote activo", async () => {
    servicio.updateAnimal.mockResolvedValue({ ...animal(1), estado: "ACTIVO" });
    renderizar(2);
    expect(
      screen.getByText(/Su lote \(Lote Viejo\) está inactivo/),
    ).toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "Reactivar" }));
    expect(
      screen.getByText("Elegí el lote al que vuelve el animal."),
    ).toBeInTheDocument();
    expect(servicio.updateAnimal).not.toHaveBeenCalled();

    // El select nativo oculto de Chakra: ofrece solo los lotes activos.
    const select = document.querySelector("select") as HTMLSelectElement;
    expect(
      Array.from(select.options, (opcion) => opcion.textContent),
    ).not.toContain("Lote Viejo");
    fireEvent.change(select, { target: { value: "1" } });
    await userEvent.click(screen.getByRole("button", { name: "Reactivar" }));

    expect(servicio.updateAnimal).toHaveBeenCalledWith(7, {
      estado: "ACTIVO",
      lote_id: 1,
    });
  });

  it("sin lote, también pide elegir uno", () => {
    renderizar(null);
    expect(screen.getByText(/No tiene un lote activo/)).toBeInTheDocument();
  });

  it("muestra el error del backend", async () => {
    servicio.updateAnimal.mockRejectedValue(
      new ApiError(409, "Ya existe un animal con esa caravana en el rodeo"),
    );
    renderizar(1);
    await userEvent.click(screen.getByRole("button", { name: "Reactivar" }));
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Ya existe un animal con esa caravana en el rodeo",
    );
  });
});
