import { useEffect, useRef, useState } from "react";
import { toast } from "react-toastify";
import { IconPencil, IconPolygon, IconUpload, IconX } from "@tabler/icons-react";
import VectorLayer from "ol/layer/Vector";
import VectorSource from "ol/source/Vector";
import KML from "ol/format/KML";
import Draw from "ol/interaction/Draw";
import Modify from "ol/interaction/Modify";
import Snap from "ol/interaction/Snap";
import OlFeature from "ol/Feature";
import type { FeatureLike } from "ol/Feature";
import OlPolygon from "ol/geom/Polygon";
import { unByKey } from "ol/Observable";
import Style from "ol/style/Style";
import Fill from "ol/style/Fill";
import Stroke from "ol/style/Stroke";
import Text from "ol/style/Text";
import { isEmpty } from "ol/extent";

import {
  useMapaCapas,
  escribirPoligonoGeoJSON,
  geoJsonFormat,
  PROYECCION_MAPA,
  PROYECCION_DATOS,
} from "@/features/mapa/hooks/useMapaCapas";
import { KmzUploader } from "@/features/mapa/components/KmzUploader";
import { BuscadorLocalidad } from "@/features/mapa/components/BuscadorLocalidad";
import type { CapaKmz, LotePotreroFeature } from "@/features/mapa/types";
import { fromLonLat } from "ol/proj";
import "./lote-forma.css";

type Modo = "elegir" | "dibujar" | "kmz" | "editar";

/** El contorno tal como está en el editor. `incompleta`: se empezó a dibujar o
 * a elegir otro y todavía no hay ninguno. */
export type FormaEditada = { poligono: GeoJSON.Polygon | null; incompleta: boolean };

type Props = {
  /** Lotes existentes, para mostrarlos de contexto y poder enganchar (snap) a sus bordes. */
  features: LotePotreroFeature[];
  /** Si el lote ya tiene polígono, arranca mostrándolo en modo "editar". */
  poligonoInicial?: GeoJSON.Polygon | null;
  /** Con botón propio de "Guardar forma". */
  onPoligonoListo?: (geom: GeoJSON.Polygon) => void;
  /** Para usarlo dentro de un formulario: avisa cada cambio y no muestra botón
   * de guardar. Tiene que ser estable (p. ej. un setState). */
  onCambio?: (forma: FormaEditada) => void;
  /** Solo si hay poligonoInicial: permite sacarle la forma al lote. */
  onQuitar?: () => void;
};

function estiloDibujoEnCurso(): Style {
  return new Style({
    stroke: new Stroke({ color: "#3182ce", width: 2 }),
    fill: new Fill({ color: "rgba(49, 130, 206, 0.2)" }),
  });
}

function estiloReferenciaKmz(feature: FeatureLike): Style {
  const nombre = feature.get("name") as string | undefined;
  return new Style({
    stroke: new Stroke({ color: "#facc15", width: 2.5, lineDash: [6, 4] }),
    fill: new Fill({ color: "rgba(250, 204, 21, 0.18)" }),
    text: nombre
      ? new Text({
          text: nombre,
          font: "bold 11px sans-serif",
          fill: new Fill({ color: "#ffffff" }),
          backgroundFill: new Fill({ color: "rgba(0, 0, 0, 0.75)" }),
          padding: [2, 5, 2, 5],
        })
      : undefined,
  });
}

/** Compone o edita la forma de un lote: dibujarla a mano (con buscador de
 * ubicación) o cargar un KMZ y elegir cuál de sus polígonos usar. No guarda
 * nada por su cuenta: solo avisa el polígono listo (o que se quiere quitar)
 * para que el que lo use decida cuándo llamar a la API. */
export function LoteFormaEditor({
  features,
  poligonoInicial = null,
  onPoligonoListo,
  onCambio,
  onQuitar,
}: Props) {
  const mapDivRef = useRef<HTMLDivElement | null>(null);
  const dibujoSourceRef = useRef(new VectorSource());
  const kmzSourceRef = useRef(new VectorSource());
  const existenteSourceRef = useRef(new VectorSource());
  const drawInteractionRef = useRef<Draw | null>(null);
  const modifyInteractionRef = useRef<Modify | null>(null);
  const snapInteractionsRef = useRef<Snap[]>([]);

  const { mapRef, lotesSourceRef } = useMapaCapas({
    mapDivRef,
    features,
    interactivo: false,
  });

  const [modo, setModo] = useState<Modo>(poligonoInicial ? "editar" : "elegir");
  const [poligonoPendiente, setPoligonoPendiente] = useState<GeoJSON.Polygon | null>(
    poligonoInicial,
  );
  const [kmzListo, setKmzListo] = useState(false);
  // El click del mapa se registra una sola vez (junto con el mapa): usa un
  // ref para no quedarse con el modo de cuando se montó.
  const modoRef = useRef(modo);
  useEffect(() => {
    modoRef.current = modo;
  }, [modo]);

  useEffect(() => {
    onCambio?.({
      poligono: poligonoPendiente,
      incompleta: (modo === "dibujar" || modo === "kmz") && !poligonoPendiente,
    });
  }, [onCambio, poligonoPendiente, modo]);

  const detenerInteracciones = () => {
    const map = mapRef.current;
    if (!map) return;
    if (drawInteractionRef.current) {
      map.removeInteraction(drawInteractionRef.current);
      drawInteractionRef.current = null;
    }
    if (modifyInteractionRef.current) {
      map.removeInteraction(modifyInteractionRef.current);
      modifyInteractionRef.current = null;
    }
    snapInteractionsRef.current.forEach((snap) => map.removeInteraction(snap));
    snapInteractionsRef.current = [];
  };

  const agregarSnap = () => {
    const map = mapRef.current;
    if (!map) return;
    const snapKmz = new Snap({ source: kmzSourceRef.current });
    const snapLotes = new Snap({ source: lotesSourceRef.current });
    map.addInteraction(snapKmz);
    map.addInteraction(snapLotes);
    snapInteractionsRef.current = [snapKmz, snapLotes];
  };

  /** Dibuja la forma guardada, sin los retoques hechos, con sus vértices arrastrables. */
  const mostrarExistente = () => {
    existenteSourceRef.current.clear();
    if (!poligonoInicial) return;
    const feature = geoJsonFormat.readFeature(
      { type: "Feature", geometry: poligonoInicial, properties: {} },
      { dataProjection: PROYECCION_DATOS, featureProjection: PROYECCION_MAPA },
    ) as OlFeature;
    existenteSourceRef.current.addFeature(feature);

    const extent = existenteSourceRef.current.getExtent();
    if (extent && !isEmpty(extent)) {
      mapRef.current?.updateSize();
      mapRef.current?.getView().fit(extent, { padding: [60, 60, 60, 60], maxZoom: 17 });
    }

    const map = mapRef.current;
    if (!map) return;
    detenerInteracciones();
    const modify = new Modify({ source: existenteSourceRef.current });
    modify.on("modifyend", (evento) => {
      const modificada = evento.features.getArray()[0]?.getGeometry();
      if (modificada) setPoligonoPendiente(escribirPoligonoGeoJSON(modificada));
    });
    map.addInteraction(modify);
    modifyInteractionRef.current = modify;
    agregarSnap();
  };

  // ── Capas propias (dibujo en curso, referencia KMZ, forma existente) ──────
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    const dibujoLayer = new VectorLayer({
      source: dibujoSourceRef.current,
      style: estiloDibujoEnCurso,
    });
    const kmzLayer = new VectorLayer({
      source: kmzSourceRef.current,
      style: estiloReferenciaKmz,
    });
    const existenteLayer = new VectorLayer({
      source: existenteSourceRef.current,
      style: estiloDibujoEnCurso,
    });
    map.addLayer(kmzLayer);
    map.addLayer(existenteLayer);
    map.addLayer(dibujoLayer);

    const clickKey = map.on("click", (evento) => {
      if (modoRef.current !== "kmz") return;
      const kmzFeature = map.forEachFeatureAtPixel(
        evento.pixel,
        (f) => f as OlFeature,
        { layerFilter: (layer) => layer.getSource() === kmzSourceRef.current },
      );
      if (!kmzFeature) return;
      const geom = kmzFeature.getGeometry();
      if (geom instanceof OlPolygon) {
        setPoligonoPendiente(escribirPoligonoGeoJSON(geom));
      }
    });

    return () => {
      unByKey(clickKey);
      map.removeLayer(kmzLayer);
      map.removeLayer(existenteLayer);
      map.removeLayer(dibujoLayer);
    };
  }, [mapRef]);

  // ── Si hay un polígono existente, mostrarlo y arrancar en modo "editar" ───
  useEffect(() => {
    mostrarExistente();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- arranca una vez al montar con un polígono inicial
  }, [mapRef, poligonoInicial]);

  const elegirDibujar = () => {
    const map = mapRef.current;
    if (!map) return;
    detenerInteracciones();
    dibujoSourceRef.current.clear();
    existenteSourceRef.current.clear();
    setPoligonoPendiente(null);
    const draw = new Draw({ source: dibujoSourceRef.current, type: "Polygon" });
    draw.on("drawend", (evento) => {
      const geometria = evento.feature.getGeometry();
      if (!geometria) return;
      setPoligonoPendiente(escribirPoligonoGeoJSON(geometria));
      detenerInteracciones();
    });
    map.addInteraction(draw);
    drawInteractionRef.current = draw;
    agregarSnap();
    setModo("dibujar");
  };

  const elegirKmz = () => {
    detenerInteracciones();
    existenteSourceRef.current.clear();
    setPoligonoPendiente(null);
    setKmzListo(false);
    kmzSourceRef.current.clear();
    setModo("kmz");
  };

  const volverAElegir = () => {
    detenerInteracciones();
    dibujoSourceRef.current.clear();
    kmzSourceRef.current.clear();
    setKmzListo(false);
    setPoligonoPendiente(poligonoInicial);
    setModo(poligonoInicial ? "editar" : "elegir");
    mostrarExistente();
  };

  const handleKmzCargado = (capa: CapaKmz) => {
    kmzSourceRef.current.clear();
    const kmlFeatures = new KML({ extractStyles: false }).readFeatures(capa.kml, {
      dataProjection: PROYECCION_DATOS,
      featureProjection: PROYECCION_MAPA,
    });
    kmzSourceRef.current.addFeatures(kmlFeatures);
    setKmzListo(kmlFeatures.length > 0);
    if (kmlFeatures.length === 0) {
      toast.warning("El archivo no tiene ninguna forma (polígono) para usar.");
      return;
    }
    const extent = kmzSourceRef.current.getExtent();
    if (extent && !isEmpty(extent)) {
      mapRef.current?.getView().fit(extent, { padding: [40, 40, 40, 40], maxZoom: 17 });
    }
  };

  const handleSelectLocalidad = ({ lon, lat }: { lon: number; lat: number }) => {
    mapRef.current?.getView().animate({
      center: fromLonLat([lon, lat]),
      zoom: 13,
      duration: 800,
    });
  };

  const confirmar = () => {
    if (!poligonoPendiente) return;
    onPoligonoListo?.(poligonoPendiente);
  };

  return (
    <div className="lote-forma">
      <p className="lote-forma__intro">
        Buscá por localidad o coordenadas tu potrero, o cargá un archivo KML.
      </p>
      <div className="lote-forma__buscador-fila">
        <BuscadorLocalidad onSelectLocalidad={handleSelectLocalidad} />
      </div>
      <div className="lote-forma__mapa-wrap">
        <div ref={mapDivRef} className="lote-forma__mapa" />
      </div>

      {modo === "elegir" && (
        <div className="lote-forma__opciones">
          <button type="button" className="lote-forma__opcion" onClick={elegirDibujar}>
            <IconPolygon size={18} stroke={1.75} />
            Dibujar en el mapa
          </button>
          <button type="button" className="lote-forma__opcion" onClick={elegirKmz}>
            <IconUpload size={18} stroke={1.75} />
            Cargar KMZ
          </button>
        </div>
      )}

      {modo === "dibujar" && (
        <div className="lote-forma__ayuda">
          <span>
            {poligonoPendiente
              ? "Forma dibujada. Guardá o volvé a dibujarla."
              : "Hacé clic en cada punto del contorno del potrero y doble clic en el último para cerrar la forma."}
          </span>
          <div className="lote-forma__ayuda-acciones">
            {poligonoPendiente && (
              <button type="button" onClick={elegirDibujar}>
                Volver a dibujar
              </button>
            )}
            <button type="button" onClick={volverAElegir}>
              Cancelar
            </button>
          </div>
        </div>
      )}

      {modo === "kmz" && (
        <div className="lote-forma__ayuda">
          <KmzUploader onCargado={handleKmzCargado} />
          <span>
            {!kmzListo
              ? "Subí el KML/KMZ exportado de Google Earth."
              : poligonoPendiente
                ? "Forma elegida. Guardá o hacé clic en otra."
                : "Hacé clic sobre la forma del lote dentro del archivo cargado."}
          </span>
          <div className="lote-forma__ayuda-acciones">
            <button type="button" onClick={volverAElegir}>
              Cancelar
            </button>
          </div>
        </div>
      )}

      {modo === "editar" && (
        <div className="lote-forma__ayuda">
          <span>Arrastrá los vértices para ajustar el contorno.</span>
          <div className="lote-forma__ayuda-acciones">
            <button type="button" onClick={elegirDibujar}>
              Volver a dibujar
            </button>
            <button type="button" onClick={elegirKmz}>
              Cargar KMZ
            </button>
            {onQuitar && (
              <button type="button" className="lote-forma__quitar" onClick={onQuitar}>
                <IconX size={14} stroke={2} />
                Quitar polígono
              </button>
            )}
          </div>
        </div>
      )}

      {onPoligonoListo && modo !== "elegir" && (
        <button
          type="button"
          className="lote-forma__guardar"
          disabled={!poligonoPendiente}
          onClick={confirmar}>
          <IconPencil size={16} stroke={1.75} />
          Guardar forma
        </button>
      )}
    </div>
  );
}
