import { ConfirmacionDialog } from "@/components/ui/ConfirmacionDialog";
import "./movimiento-animales.css";
import { Button, Menu, Portal } from "@chakra-ui/react";
import { IconArrowRight, IconChevronDown, IconX } from "@tabler/icons-react";
import { useState } from "react";
import { toast } from "react-toastify";
import { postJson } from "@/services/httpClient";
import { getAccessToken } from "@/features/auth";
import type { Animal } from "../types";
import type { LoteOption } from "@/features/lotes/types";

export function MovimientoAnimales({
  animales,
  lotes,
  onMovidos,
  onLimpiar,
}: {
  animales: Animal[];
  lotes: LoteOption[];
  onMovidos: () => void;
  onLimpiar: () => void;
}) {
  const [confirmando, setConfirmando] = useState(false);
  const [destino, setDestino] = useState("");
  const [guardando, setGuardando] = useState(false);
  if (!animales.length) return null;
  const varios = new Set(animales.map((a) => a.lote_id)).size > 1;
  const mover = async () => {
    if (!destino || guardando) return;
    setGuardando(true);
    try {
      const result = await postJson<{ movidos: number }, object>(
        "/animales/mover",
        {
          animal_ids: animales.map((a) => a.id),
          lote_id: Number(destino),
          confirmar_varios_lotes: varios,
        },
        getAccessToken(),
      );
      toast.success(
        `${result.movidos} animales movidos. El movimiento quedó en el historial.`,
      );
      setConfirmando(false);
      onMovidos();
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "No se pudo mover los animales",
      );
    } finally {
      setGuardando(false);
    }
  };
  const lotesActivos = lotes.filter((l) => l.activo);
  const destinoNombre = lotesActivos.find(
    (l) => l.id === Number(destino),
  )?.nombre;
  return (
    <div
      className="movimiento-animales"
      role="region"
      aria-label="Mover animales seleccionados">
      <div className="movimiento-animales__estado">
        <span className="movimiento-animales__contador">
          {animales.length}
        </span>
        <span className="movimiento-animales__texto">
          <strong>
            {animales.length === 1
              ? "animal seleccionado"
              : "animales seleccionados"}
          </strong>
          {varios && (
            <span role="alert">De distintos lotes</span>
          )}
        </span>
        <button
          type="button"
          className="movimiento-animales__limpiar"
          onClick={onLimpiar}
          aria-label="Limpiar selección"
          title="Limpiar selección">
          <IconX size={16} stroke={2} />
        </button>
      </div>

      <div className="movimiento-animales__acciones">
        <Menu.Root positioning={{ placement: "top-start", gutter: 8 }}>
          <Menu.Trigger asChild>
            <button
              type="button"
              className="animales-filtros__dropdown movimiento-animales__lote"
              aria-label="Lote de destino">
              <span>{destinoNombre ?? "Mover al lote…"}</span>
              <IconChevronDown
                className="animales-filtros__dropdown-caret"
                size={16}
                stroke={1.5}
              />
            </button>
          </Menu.Trigger>
          <Portal>
            <Menu.Positioner>
              <Menu.Content className="animales-filtros__dropdown-menu movimiento-animales__menu">
                <Menu.ItemGroup>
                  <Menu.ItemGroupLabel className="movimiento-animales__menu-titulo">
                    Lote de destino
                  </Menu.ItemGroupLabel>
                  <Menu.RadioItemGroup
                    value={destino}
                    onValueChange={(details) => setDestino(details.value)}>
                    {lotesActivos.map((l) => (
                      <Menu.RadioItem key={l.id} value={String(l.id)}>
                        <Menu.ItemIndicator />
                        {l.nombre}
                      </Menu.RadioItem>
                    ))}
                  </Menu.RadioItemGroup>
                </Menu.ItemGroup>
              </Menu.Content>
            </Menu.Positioner>
          </Portal>
        </Menu.Root>
        <Button
          className="movimiento-animales__mover"
          colorPalette="brand"
          variant={destino ? "solid" : "subtle"}
          type="button"
          disabled={!destino || guardando}
          onClick={() => setConfirmando(true)}>
          {guardando ? "Moviendo…" : "Mover"}
          <IconArrowRight size={16} />
        </Button>
      </div>
      <ConfirmacionDialog
        open={confirmando}
        titulo="Confirmar movimiento"
        confirmar="Mover animales"
        pendiente={guardando}
        onClose={() => setConfirmando(false)}
        onConfirm={() => void mover()}
      >
        {varios && (
          <p className="status-message warning" role="alert">
            Seleccionaste animales de distintos lotes.
          </p>
        )}
        <p>
          Se moverán {animales.length} animales al lote {destinoNombre}.
        </p>
      </ConfirmacionDialog>
    </div>
  );
}
