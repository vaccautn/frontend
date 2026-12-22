import { useCallback, useEffect, useRef, useState } from "react";
import {
  anularEvaluacionCcEnSesion,
  registrarEntradaSesion,
} from "@/features/animales/services/animalesService";
import type { Animal, EntradasSesionRead } from "@/features/animales/types";
import { AnalisisVideoSesion } from "@/features/sesiones/components/AnalisisVideoSesion";
import type { AnalisisVideo } from "@/features/sesiones/types/analisisVideo";
import { OrdenTandaStep } from "./OrdenTandaStep";
import { ResultadosTandaStep } from "./ResultadosTandaStep";
import "./carga-tanda.css";

type Paso = "orden" | "video" | "resultados";

export function CargaTandaWizard({
  sesionId,
  sesionAbierta,
  entradasSesion,
  onEntradasSesionCambiadas,
  onRegistrarRefrescoEntradas,
  onEditarAnimal,
}: {
  sesionId: number;
  sesionAbierta: boolean;
  entradasSesion: EntradasSesionRead;
  onEntradasSesionCambiadas: () => Promise<void>;
  onRegistrarRefrescoEntradas: (request: (() => Promise<void>) | null) => void;
  onEditarAnimal: (animal: Animal) => void;
}) {
  const [paso, setPaso] = useState<Paso>("orden");
  const [animalesPorId, setAnimalesPorId] = useState<Map<number, Animal>>(new Map());
  const [analisisVisible, setAnalisisVisible] = useState<AnalisisVideo | undefined>();
  const avanzadoRef = useRef(false);

  const onAnimalResuelto = useCallback((animal: Animal) => {
    setAnimalesPorId((prev) => {
      if (prev.get(animal.id) === animal) return prev;
      return new Map(prev).set(animal.id, animal);
    });
  }, []);

  const entradasActivas = entradasSesion.items.filter((item) => item.estado !== "ANULADA");
  const hayResultados = Boolean(
    analisisVisible &&
      !analisisVisible.acceso_restringido &&
      analisisVisible.resultados.length > 0,
  );

  useEffect(() => {
    if (avanzadoRef.current || !hayResultados) return;
    avanzadoRef.current = true;
    setPaso("resultados");
  }, [hayResultados]);

  const agregar = async (animal: Animal) => {
    await registrarEntradaSesion(sesionId, { animal_id: animal.id });
    await onEntradasSesionCambiadas();
  };

  const quitar = async (evaluacionId: number) => {
    await anularEvaluacionCcEnSesion(evaluacionId, sesionId);
    await onEntradasSesionCambiadas();
  };

  const puedeContinuarAVideo = entradasActivas.length > 0 && entradasSesion.orden_disponible;

  return (
    <div className="carga-tanda">
      <nav className="carga-tanda__pasos" role="tablist" aria-label="Pasos de la tanda">
        <button type="button" role="tab" aria-selected={paso === "orden"} onClick={() => setPaso("orden")}>
          1. Orden
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={paso === "video"}
          disabled={!puedeContinuarAVideo}
          onClick={() => puedeContinuarAVideo && setPaso("video")}
        >
          2. Video
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={paso === "resultados"}
          disabled={!hayResultados}
          onClick={() => hayResultados && setPaso("resultados")}
        >
          3. Resultados
        </button>
      </nav>

      {paso === "orden" && (
        <OrdenTandaStep
          sesionAbierta={sesionAbierta}
          entradasSesion={entradasSesion}
          animalesPorId={animalesPorId}
          onAnimalResuelto={onAnimalResuelto}
          onAgregar={agregar}
          onQuitar={quitar}
          onEditarAnimal={onEditarAnimal}
          onContinuar={() => setPaso("video")}
          puedeContinuar={puedeContinuarAVideo}
        />
      )}

      {/* Siempre montado mientras existe la sesión: `AnalisisVideoSesion` es
       * dueño del polling/recovery del análisis, que no puede cortarse cada
       * vez que se mira otro paso del wizard (mismo patrón que `inert` en
       * CicloPage para las líneas plegables). */}
      <div hidden={paso !== "video"}>
        <AnalisisVideoSesion
          sesionId={sesionId}
          sesionAbierta={sesionAbierta}
          ordenDisponible={entradasSesion.orden_disponible}
          entradasCount={entradasActivas.length}
          onResultadosActualizados={onEntradasSesionCambiadas}
          onRegistrarRefrescoEntradas={onRegistrarRefrescoEntradas}
          onAnalisisVisibleCambiado={setAnalisisVisible}
        />
      </div>

      {paso === "resultados" && analisisVisible && !analisisVisible.acceso_restringido && (
        <ResultadosTandaStep
          analisis={analisisVisible}
          entradasSesion={entradasSesion}
          animalesPorId={animalesPorId}
          onAnimalResuelto={onAnimalResuelto}
        />
      )}
    </div>
  );
}
