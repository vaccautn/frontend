import { useEffect, useRef, useState } from "react";
import { IconFocusCentered, IconMinus, IconPlus } from "@tabler/icons-react";
import { toast } from "react-toastify";
import "ol/ol.css";
import OSM from "ol/source/OSM";
import XYZ from "ol/source/XYZ";
import VectorLayer from "ol/layer/Vector";
import VectorSource from "ol/source/Vector";
import OlFeature from "ol/Feature";
import LineString from "ol/geom/LineString";
import Point from "ol/geom/Point";
import type { FeatureLike } from "ol/Feature";
import { unByKey } from "ol/Observable";
import Style from "ol/style/Style";
import Fill from "ol/style/Fill";
import Stroke from "ol/style/Stroke";
import RegularShape from "ol/style/RegularShape";
import { fromLonLat } from "ol/proj";
import { isEmpty } from "ol/extent";

import { useMapaCapas, type TipoCapaBase } from "../hooks/useMapaCapas";
import type { LotePotreroFeature, Movimiento } from "../types";

import { LeyendaCarga } from "./LeyendaCarga";
import { RecomendacionesPanel } from "./RecomendacionesPanel";
import { BuscadorLocalidad } from "./BuscadorLocalidad";
import "./MapaLotes.css";

function estiloMovimiento(feature: FeatureLike): Style[] {
  const geometry = feature.getGeometry();
  if (!(geometry instanceof LineString)) return [];
  const [[x1, y1], [x2, y2]] = geometry.getCoordinates();
  const angulo = Math.atan2(y2 - y1, x2 - x1);

  return [
    new Style({
      stroke: new Stroke({ color: "#FFD500", width: 3, lineDash: [6, 4] }),
    }),
    new Style({
      geometry: new Point([x2, y2]),
      image: new RegularShape({
        points: 3,
        radius: 8,
        rotation: Math.PI / 2 - angulo,
        fill: new Fill({ color: "#FFD500" }),
        stroke: new Stroke({ color: "#2d3748", width: 1 }),
      }),
    }),
  ];
}

type Props = {
  features: LotePotreroFeature[];
  movimientos: Movimiento[];
  cargandoRecomendaciones: boolean;
  loteSeleccionadoId: number | null;
  loteHoverId?: number | null;
  onLoteClick: (loteId: number) => void;
  onDeselect: () => void;
};

/** Mapa grande de Rodeo: solo lectura (ver lotes, capa base, buscador de
 * localidad, zoom, centrar y recomendaciones de movimiento). Dibujar,
 * cargar un KMZ o editar la forma de un lote vive en el drawer de "Lotes"
 * (LoteFormaEditor), no acá. */
export function MapaLotes({
  features,
  movimientos,
  cargandoRecomendaciones,
  loteSeleccionadoId,
  loteHoverId = null,
  onLoteClick,
  onDeselect,
}: Props) {
  const mapDivRef = useRef<HTMLDivElement | null>(null);
  const recomendacionesSourceRef = useRef(new VectorSource());
  const onDeselectRef = useRef(onDeselect);

  const { mapRef, lotesSourceRef, baseTileLayerRef } = useMapaCapas({
    mapDivRef,
    features,
    interactivo: true,
    onLoteClick,
    loteSeleccionadoId,
    loteHoverId,
  });

  const [tipoCapaBase, setTipoCapaBase] = useState<TipoCapaBase>("satelite");
  const [mostrarRecomendaciones, setMostrarRecomendaciones] = useState(true);

  useEffect(() => {
    onDeselectRef.current = onDeselect;
  }, [onDeselect]);

  // ── Capa propia del mapa grande (recomendaciones) y el click para
  // deseleccionar al tocar fuera de un lote. ──────────────────────────────
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    const recomendacionesLayer = new VectorLayer({
      source: recomendacionesSourceRef.current,
      style: estiloMovimiento,
    });
    map.addLayer(recomendacionesLayer);

    const clickKey = map.on("click", (evento) => {
      const loteFeature = map.forEachFeatureAtPixel(
        evento.pixel,
        (f) => f as OlFeature,
        {
          layerFilter: (layer) => layer.getSource() === lotesSourceRef.current,
        },
      );
      if (!loteFeature) onDeselectRef.current();
    });

    return () => {
      unByKey(clickKey);
      map.removeLayer(recomendacionesLayer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- se agrega una sola vez, junto con el mapa
  }, [mapRef]);

  // ── Actualizar capa base (Satélite Esri / Calles OSM) ──────────────────────
  useEffect(() => {
    if (!baseTileLayerRef.current) return;
    const nuevoSource =
      tipoCapaBase === "satelite"
        ? new XYZ({
            url: "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
            attributions:
              "Tiles &copy; Esri &mdash; Source: Esri, i-cubed, USDA, USGS, AEX, GeoEye, Getmapping, Aerogrid, IGN, IGP, UPR-EGP, and the GIS User Community",
            maxZoom: 19,
          })
        : new OSM();
    baseTileLayerRef.current.setSource(nuevoSource);
  }, [tipoCapaBase, baseTileLayerRef]);

  // ── Sincronizar las recomendaciones con la capa de flechas ──────────────────
  useEffect(() => {
    recomendacionesSourceRef.current.clear();
    if (!mostrarRecomendaciones) return;
    movimientos.forEach((movimiento) => {
      if (!movimiento.origen_centroide || !movimiento.destino_centroide) return;
      const origen = fromLonLat(
        movimiento.origen_centroide.coordinates as [number, number],
      );
      const destino = fromLonLat(
        movimiento.destino_centroide.coordinates as [number, number],
      );
      const feature = new OlFeature({
        geometry: new LineString([origen, destino]),
      });
      recomendacionesSourceRef.current.addFeature(feature);
    });
  }, [movimientos, mostrarRecomendaciones]);

  const centrarEnMiCampo = () => {
    const extent = lotesSourceRef.current.getExtent();
    if (extent && !isEmpty(extent)) {
      mapRef.current?.getView().fit(extent, {
        padding: [80, 80, 80, 80],
        maxZoom: 17,
        duration: 800,
      });
      return;
    }
    toast.info("Aún no tienes lotes delimitados en el mapa.");
  };

  const handleSelectLocalidad = ({
    lon,
    lat,
  }: {
    lon: number;
    lat: number;
  }) => {
    mapRef.current?.getView().animate({
      center: fromLonLat([lon, lat]),
      zoom: 13,
      duration: 1200,
    });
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
    <div className="mapa-page">
      <div ref={mapDivRef} className="mapa-page__mapa" />

      <div className="mapa-page__overlay-top">
        <div className="mapa-page__top-row">
          <div className="mapa-busqueda-pill">
            <BuscadorLocalidad onSelectLocalidad={handleSelectLocalidad} />
          </div>
        </div>
      </div>

      <div className="mapa-page__capas">
        <button
          type="button"
          className={`mapa-page__capas-btn${tipoCapaBase === "satelite" ? " mapa-page__capas-btn--activo" : ""}`}
          onClick={() => setTipoCapaBase("satelite")}>
          Satélite
        </button>
        <button
          type="button"
          className={`mapa-page__capas-btn${tipoCapaBase === "calles" ? " mapa-page__capas-btn--activo" : ""}`}
          onClick={() => setTipoCapaBase("calles")}>
          Calles
        </button>
      </div>

      <div className="mapa-page__controles-derecha">
        <button
          type="button"
          className="mapa-page__control-btn"
          onClick={centrarEnMiCampo}
          title="Centrar en mi campo">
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

      <LeyendaCarga />

      <RecomendacionesPanel
        movimientos={movimientos}
        loading={cargandoRecomendaciones}
        visible={mostrarRecomendaciones}
        onToggleVisible={() => setMostrarRecomendaciones((valor) => !valor)}
      />
    </div>
  );
}
