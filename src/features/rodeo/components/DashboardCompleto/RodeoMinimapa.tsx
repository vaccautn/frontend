import { useRef } from "react";
import { isEmpty } from "ol/extent";
import {
  IconArrowsMaximize,
  IconFocusCentered,
  IconStack2,
} from "@tabler/icons-react";
import { useMapaCapas } from "@/features/mapa/hooks/useMapaCapas";
import type { LotePotreroFeature } from "@/features/mapa/types";
import { LeyendaCarga } from "@/features/mapa/components/LeyendaCarga";

type Props = {
  features: LotePotreroFeature[];
  loteSeleccionadoId: number | null;
  onLoteClick: (loteId: number) => void;
  onAbrirMapa: () => void;
  onAbrirLotes: () => void;
};

const FIT_PADDING: [number, number, number, number] = [20, 20, 20, 20];

export function RodeoMinimapa({
  features,
  loteSeleccionadoId,
  onLoteClick,
  onAbrirMapa,
  onAbrirLotes,
}: Props) {
  const mapDivRef = useRef<HTMLDivElement | null>(null);

  const { mapRef, lotesSourceRef } = useMapaCapas({
    mapDivRef,
    features,
    interactivo: true,
    onLoteClick,
    loteSeleccionadoId,
    fitPadding: FIT_PADDING,
  });

  const centrar = () => {
    const extent = lotesSourceRef.current.getExtent();
    if (!extent || isEmpty(extent)) return;
    mapRef.current?.getView().fit(extent, { padding: FIT_PADDING, maxZoom: 17, duration: 500 });
  };

  return (
    <div className="rodeo-minimapa">
      <div ref={mapDivRef} className="rodeo-minimapa__mapa" />
      <LeyendaCarga />

      <button
        type="button"
        className="rodeo-minimapa__boton rodeo-minimapa__centrar"
        onClick={centrar}
        aria-label="Centrar en mi campo"
        title="Centrar en mi campo">
        <IconFocusCentered size={14} stroke={1.75} />
      </button>

      <button
        type="button"
        className="rodeo-minimapa__boton rodeo-minimapa__lotes"
        onClick={onAbrirLotes}>
        <IconStack2 size={14} stroke={1.75} />
        Lotes
      </button>

      <button
        type="button"
        className="rodeo-minimapa__boton rodeo-minimapa__abrir"
        onClick={onAbrirMapa}>
        <IconArrowsMaximize size={14} stroke={1.75} />
        Abrir mapa
      </button>
    </div>
  );
}
