import { act, renderHook, waitFor } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";

import { actualizarNdvi, getNdviHistorial } from "../services/mapaService";
import type { NdviLectura } from "../types";
import { useNdviLote } from "./useNdviLote";

vi.mock("react-toastify", () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}));

vi.mock("../services/mapaService", () => ({
  actualizarNdvi: vi.fn(),
  getNdviHistorial: vi.fn(),
}));

function lectura(id: number, promedio: number): NdviLectura {
  return {
    id,
    lote_id: 1,
    fecha_lectura: "2026-10-26T00:00:00",
    ndvi_promedio: promedio,
    ndvi_max: promedio + 0.02,
    ndvi_min: promedio - 0.02,
    cloud_cover_percentage: 0,
    creado_en: "2026-10-26T00:00:00",
    actualizado_en: "2026-10-26T00:00:00",
  };
}

beforeEach(() => {
  vi.clearAllMocks();
});

it("carga la última lectura del lote seleccionado", async () => {
  vi.mocked(getNdviHistorial).mockResolvedValue([lectura(1, 0.55)]);

  const { result } = renderHook(() => useNdviLote(1));

  expect(result.current.loading).toBe(true);
  await waitFor(() => expect(result.current.loading).toBe(false));

  expect(getNdviHistorial).toHaveBeenCalledWith(1, 1);
  expect(result.current.lectura?.ndvi_promedio).toBe(0.55);
});

it("descarta la respuesta del lote anterior al cambiar de lote", async () => {
  let resolverPrimero!: (value: NdviLectura[]) => void;
  vi.mocked(getNdviHistorial)
    .mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          resolverPrimero = resolve;
        }),
    )
    .mockResolvedValueOnce([]);

  const { result, rerender } = renderHook(({ id }) => useNdviLote(id), {
    initialProps: { id: 1 as number | null },
  });

  rerender({ id: 2 });
  await waitFor(() => expect(result.current.loading).toBe(false));

  await act(async () => {
    resolverPrimero([lectura(1, 0.9)]);
  });

  expect(result.current.lectura).toBeNull();
});

it("usa la lectura devuelta al actualizar el NDVI", async () => {
  vi.mocked(getNdviHistorial).mockResolvedValue([]);
  vi.mocked(actualizarNdvi).mockResolvedValue(lectura(2, 0.72));

  const { result } = renderHook(() => useNdviLote(1));
  await waitFor(() => expect(result.current.loading).toBe(false));

  await act(async () => {
    await result.current.actualizar();
  });

  expect(actualizarNdvi).toHaveBeenCalledWith(1);
  expect(result.current.lectura?.ndvi_promedio).toBe(0.72);
  expect(result.current.actualizando).toBe(false);
});
