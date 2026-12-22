import { beforeEach, expect, it, vi } from "vitest";
import { fireEvent, screen, waitFor } from "@testing-library/react";
import { renderConApp } from "@/test/render";
import { getJson, postJson, putJson } from "@/services/httpClient";
import { getLotes } from "@/features/lotes/services/lotesService";
import { AnimalReproduccion } from "./AnimalReproduccion";

vi.mock("@/services/httpClient", () => ({
  getJson: vi.fn(),
  postJson: vi.fn(),
  putJson: vi.fn(),
  deleteRequest: vi.fn(),
  ApiError: class extends Error {},
}));
vi.mock("@/features/lotes/services/lotesService", () => ({ getLotes: vi.fn() }));

const resultado = {
  id: 5, servicio_id: 2, estado: "PRENADA", fecha_diagnostico: "2026-10-01",
  cria_id: null, cria_caravana: null,
};

beforeEach(() => {
  localStorage.clear();
  vi.resetAllMocks();
  vi.mocked(getLotes).mockResolvedValue([
    { id: 1, nombre: "Norte", activo: true, categorias: ["TERNERA"] },
  ]);
  vi.mocked(getJson).mockResolvedValue([resultado]);
});

it("muestra diagnósticos legibles y registra una cría normalizando la caravana", async () => {
  vi.mocked(postJson).mockResolvedValue({ cria_id: 9 });
  renderConApp(<AnimalReproduccion animalId={1} />);
  expect(screen.getByRole("status")).toHaveTextContent("Cargando");
  expect(await screen.findByText("Preñada")).toBeInTheDocument();
  expect(screen.getByText("Diagnóstico · 01/10/2026")).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Registrar nacimiento" }));
  fireEvent.change(screen.getByLabelText("Caravana de la cría"), { target: { value: "ab123 a009-5" } });
  fireEvent.change(screen.getByLabelText("Nuevo lote"), { target: { value: "1" } });
  fireEvent.click(screen.getByRole("button", { name: "Guardar nacimiento" }));
  await waitFor(() => expect(postJson).toHaveBeenCalledWith(
    "/resultados-servicio/5/cria",
    expect.objectContaining({ caravana: "AB123A0095", lote_id: 1, categoria: "TERNERA" }),
    null,
  ));
});

it("permite reintentar cuando falla el historial", async () => {
  vi.mocked(getJson).mockRejectedValueOnce(new Error("offline"));
  renderConApp(<AnimalReproduccion animalId={1} />);
  fireEvent.click(await screen.findByRole("button", { name: "Reintentar" }));
  expect(await screen.findByText("Preñada")).toBeInTheDocument();
  expect(screen.queryByRole("alert")).not.toBeInTheDocument();
});

it("registra el parto aparte del diagnóstico y avisa a la ficha", async () => {
  vi.mocked(putJson).mockResolvedValue({});
  const onCambio = vi.fn();
  renderConApp(<AnimalReproduccion animalId={1} onCambio={onCambio} />);
  fireEvent.click(await screen.findByRole("button", { name: "Registrar parto" }));
  fireEvent.click(screen.getByRole("radio", { name: "Muerto" }));
  fireEvent.click(screen.getByRole("button", { name: "Guardar parto" }));
  await waitFor(() => expect(putJson).toHaveBeenCalledWith(
    "/resultados-servicio/5/parto",
    expect.objectContaining({ resultado: "MUERTO", sexo_cria: null }),
    null,
  ));
  await waitFor(() => expect(onCambio).toHaveBeenCalled());
});
