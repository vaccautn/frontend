import { useRef } from "react";
import { isEmpty } from "ol/extent";
import { IconArrowsMaximize, IconFocusCentered } from "@tabler/icons-react";
import { useMapaCapas } from "@/features/mapa/hooks/useMapaCapas";
import type { LotePotreroFeature } from "@/features/mapa/types";
import { MapaControles } from "@/features/mapa/components/MapaControles";
import { LeyendaCarga } from "@/features/mapa/components/LeyendaCarga";

type Props = {
  features: LotePotreroFeature[];
  loteSeleccionadoId: number | null;
  onLoteClick: (loteId: number) => void;
  onAbrirMapa: () => void;
  /** Controles de la pantalla de Mapa (pantalla completa, centrar y zoom) en
   * vez del botón suelto de centrar. */
  controlesCompletos?: boolean;
};

const FIT_PADDING: [number, number, number, number] = [20, 20, 20, 20];

export function RodeoMinimapa({
  features,
  loteSeleccionadoId,
  onLoteClick,
  onAbrirMapa,
  controlesCompletos = false,
}: Props) {
  const contenedorRef = useRef<HTMLDivElement | null>(null);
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
    <div className="rodeo-minimapa" ref={contenedorRef}>
      <div ref={mapDivRef} className="rodeo-minimapa__mapa" />
      <LeyendaCarga />

      {controlesCompletos ? (
        <MapaControles
          mapRef={mapRef}
          contenedorRef={contenedorRef}
          onCentrar={centrar}
          etiquetaCentrar="Centrar en el potrero"
        />
      ) : (
        <button
          type="button"
          className="rodeo-minimapa__boton rodeo-minimapa__centrar"
          onClick={centrar}
          aria-label="Centrar en mi campo"
          title="Centrar en mi campo">
          <IconFocusCentered size={14} stroke={1.75} />
        </button>
      )}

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
