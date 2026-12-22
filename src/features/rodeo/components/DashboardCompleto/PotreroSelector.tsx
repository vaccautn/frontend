import { useState } from "react";
import { Menu, Portal } from "@chakra-ui/react";
import { IconChevronDown } from "@tabler/icons-react";
import type { LotePotreroPropiedades } from "@/features/mapa/types";

type Props = {
  lotes: LotePotreroPropiedades[];
  loteSeleccionadoId: number | null;
  totalAnimales: number;
  onSelect: (loteId: number | null) => void;
};

/** Selector de potrero sin nada de CC: a diferencia de RodeoLoteSelector, acá
 * no hay color ni estado de semáforo — solo el nombre del potrero y su
 * cantidad de animales, para tarjetas que no hablan de condición corporal. */
export function PotreroSelector({
  lotes,
  loteSeleccionadoId,
  totalAnimales,
  onSelect,
}: Props) {
  const [open, setOpen] = useState(false);

  const loteSeleccionado =
    lotes.find((l) => l.id === loteSeleccionadoId) ?? null;

  const handleSelect = (loteId: number | null) => {
    onSelect(loteId);
    setOpen(false);
  };

  return (
    <Menu.Root open={open} onOpenChange={(details) => setOpen(details.open)}>
      <Menu.Trigger asChild>
        <button type="button" className="rodeo-lote-selector__trigger">
          <span className="rodeo-lote-selector__label">
            {loteSeleccionado ? loteSeleccionado.nombre : "Todos los potreros"}
          </span>
          <span className="rodeo-lote-selector__count">
            {loteSeleccionado
              ? loteSeleccionado.cantidad_animales
              : totalAnimales}
          </span>
          <IconChevronDown size={14} stroke={1.75} />
        </button>
      </Menu.Trigger>
      <Portal>
        <Menu.Positioner>
          <Menu.Content className="rodeo-lote-selector__menu">
            <div
              className="potrero-selector__item"
              data-activo={loteSeleccionadoId === null}
              onClick={() => handleSelect(null)}>
              <span className="rodeo-lote-selector__item-label">
                Todos los potreros
              </span>
              <span className="rodeo-lote-selector__item-count">
                {totalAnimales}
              </span>
              {loteSeleccionadoId === null && (
                <span className="rodeo-lote-selector__check">✓</span>
              )}
            </div>

            {lotes.map((lote) => (
              <div
                key={lote.id}
                className="potrero-selector__item"
                data-activo={loteSeleccionadoId === lote.id}
                onClick={() => handleSelect(lote.id)}>
                <span className="rodeo-lote-selector__item-label">
                  {lote.nombre}
                </span>
                <span className="rodeo-lote-selector__item-count">
                  {lote.cantidad_animales}
                </span>
                {loteSeleccionadoId === lote.id && (
                  <span className="rodeo-lote-selector__check">✓</span>
                )}
              </div>
            ))}

            {lotes.length === 0 && (
              <div className="rodeo-lote-selector__vacio">
                Sin potreros creados.
              </div>
            )}
          </Menu.Content>
        </Menu.Positioner>
      </Portal>
    </Menu.Root>
  );
}
