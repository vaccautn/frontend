import { useEffect, useState, type RefObject } from "react";
import type Map from "ol/Map";
import {
  IconFocusCentered,
  IconMaximize,
  IconMinimize,
  IconMinus,
  IconPlus,
} from "@tabler/icons-react";
import { toast } from "react-toastify";
import "./MapaLotes.css";

type Props = {
  mapRef: RefObject<Map | null>;
  /** Lo que pasa a pantalla completa: el mapa con sus controles y leyenda. */
  contenedorRef: RefObject<HTMLDivElement | null>;
  onCentrar: () => void;
  etiquetaCentrar: string;
};

/** Controles en el medio a la derecha del mapa: pantalla completa, centrar y
 * zoom. Los comparten la pantalla de Mapa y el detalle de un potrero. */
export function MapaControles({ mapRef, contenedorRef, onCentrar, etiquetaCentrar }: Props) {
  const [isFullscreen, setIsFullscreen] = useState(false);

  // ── Pantalla completa: sincronizar el estado con el cambio real (el
  // usuario también puede salir con Esc, no solo con el botón). ───────────
  useEffect(() => {
    const onFullscreenChange = () => {
      setIsFullscreen(document.fullscreenElement === contenedorRef.current);
    };
    document.addEventListener("fullscreenchange", onFullscreenChange);
    return () => document.removeEventListener("fullscreenchange", onFullscreenChange);
  }, [contenedorRef]);

  const toggleFullscreen = () => {
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => {});
    } else {
      contenedorRef.current
        ?.requestFullscreen()
        .catch(() => toast.error("No se pudo activar la pantalla completa."));
    }
  };

  const acercarZoom = () => {
    const vista = mapRef.current?.getView();
    const actual = vista?.getZoom();
    if (!vista || actual === undefined) return;
    vista.animate({ zoom: actual + 1, duration: 200 });
  };

  const alejarZoom = () => {
    const vista = mapRef.current?.getView();
    const actual = vista?.getZoom();
    if (!vista || actual === undefined) return;
    vista.animate({ zoom: actual - 1, duration: 200 });
  };

  return (
    <div className="mapa-page__controles-derecha">
      <button
        type="button"
        className="mapa-page__control-btn"
        onClick={toggleFullscreen}
        title={isFullscreen ? "Salir de pantalla completa" : "Pantalla completa"}
        aria-label="Pantalla completa"
        aria-pressed={isFullscreen}>
        {isFullscreen ? (
          <IconMinimize size={20} stroke={1.75} />
        ) : (
          <IconMaximize size={20} stroke={1.75} />
        )}
      </button>
      <button
        type="button"
        className="mapa-page__control-btn"
        onClick={onCentrar}
        title={etiquetaCentrar}
        aria-label={etiquetaCentrar}>
        <IconFocusCentered size={20} stroke={1.75} />
      </button>
      <div className="mapa-page__zoom">
        <button
          type="button"
          onClick={acercarZoom}
          title="Acercar"
          aria-label="Acercar">
          <IconPlus size={20} stroke={1.75} />
        </button>
        <span className="mapa-page__zoom-divisor" />
        <button
          type="button"
          onClick={alejarZoom}
          title="Alejar"
          aria-label="Alejar">
          <IconMinus size={20} stroke={1.75} />
        </button>
      </div>
    </div>
  );
}
