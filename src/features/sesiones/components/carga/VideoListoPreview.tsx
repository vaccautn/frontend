import { useEffect, useRef, useState, type MouseEvent } from "react";
import { Button } from "@chakra-ui/react";
import { IconPlayerPlayFilled, IconPlayerPauseFilled } from "@tabler/icons-react";
import "./carga-tanda.css";

function formatTiempo(segundos: number): string {
  if (!Number.isFinite(segundos)) return "0:00";
  const minutos = Math.floor(segundos / 60);
  const resto = Math.floor(segundos % 60);
  return `${minutos}:${String(resto).padStart(2, "0")}`;
}

/** Vista previa de "lista para enviar", compartida por "Subir archivo" y
 * "Grabar con cámara": un reproductor liviano (play/pausa + barra clickeable,
 * sin los controles nativos del navegador) más la leyenda de abajo para
 * rehacer la elección, según el origen del archivo. */
export function VideoListoPreview({
  file,
  origen,
  onRehacer,
  onDuracion,
}: {
  file: File;
  origen: "archivo" | "camara";
  onRehacer: () => void;
  onDuracion?: (segundos: number) => void;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [reproduciendo, setReproduciendo] = useState(false);
  const [tiempoActual, setTiempoActual] = useState(0);
  const [duracion, setDuracion] = useState(0);
  const barraRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Crear y revocar en el mismo efecto, mutando el <video> directamente
    // por ref (no por estado de React): el doble montaje de StrictMode en
    // desarrollo (mount → cleanup → remount) revocaría una URL guardada en
    // un useMemo apenas se crea, dejando el <video> apuntando a un blob
    // muerto. Acá cada "remount" simulado crea una URL nueva y la vuelve a
    // asignar, así que el `src` final siempre es válido.
    const objectUrl = URL.createObjectURL(file);
    if (videoRef.current) videoRef.current.src = objectUrl;
    return () => URL.revokeObjectURL(objectUrl);
  }, [file]);

  const alternarReproduccion = () => {
    const video = videoRef.current;
    if (!video) return;
    if (video.paused) void video.play();
    else video.pause();
  };

  const buscarEnBarra = (event: MouseEvent<HTMLDivElement>) => {
    const video = videoRef.current;
    const barra = barraRef.current;
    if (!video || !barra || !duracion) return;
    const rect = barra.getBoundingClientRect();
    const proporcion = Math.min(1, Math.max(0, (event.clientX - rect.left) / rect.width));
    video.currentTime = proporcion * duracion;
  };

  const porcentaje = duracion > 0 ? (tiempoActual / duracion) * 100 : 0;

  return (
    <div className="video-listo">
      <div className="video-listo__preview">
        <span className="video-listo__badge">
          <span className="video-listo__punto" aria-hidden="true" />
          {origen === "camara" ? "Toma grabada" : "Archivo cargado"}
        </span>
        <span className="video-listo__etiqueta">Vista previa del video</span>
        <video
          ref={videoRef}
          playsInline
          className="video-listo__video"
          onLoadedMetadata={(event) => {
            const segundos = event.currentTarget.duration;
            setDuracion(segundos);
            onDuracion?.(segundos);
          }}
          onTimeUpdate={(event) => setTiempoActual(event.currentTarget.currentTime)}
          onPlay={() => setReproduciendo(true)}
          onPause={() => setReproduciendo(false)}
          onEnded={() => setReproduciendo(false)}
        />
        <button
          type="button"
          className="video-listo__play"
          aria-label={reproduciendo ? "Pausar" : "Reproducir"}
          onClick={alternarReproduccion}
        >
          {reproduciendo ? (
            <IconPlayerPauseFilled size={22} stroke={0} />
          ) : (
            <IconPlayerPlayFilled size={22} stroke={0} />
          )}
        </button>
        <div className="video-listo__barra-fila">
          <span>{formatTiempo(tiempoActual)}</span>
          <div
            ref={barraRef}
            className="video-listo__barra"
            role="slider"
            aria-label="Progreso del video"
            aria-valuemin={0}
            aria-valuemax={Math.round(duracion)}
            aria-valuenow={Math.round(tiempoActual)}
            onClick={buscarEnBarra}
          >
            <div className="video-listo__barra-relleno" style={{ width: `${porcentaje}%` }} />
          </div>
          <span>{formatTiempo(duracion)}</span>
        </div>
      </div>
      <div className="video-listo__rehacer">
        <span>
          {origen === "camara"
            ? "¿No salió bien? Podés repetirlo las veces que quieras."
            : "¿Elegiste el archivo equivocado?"}
        </span>
        <Button size="sm" variant="outline" onClick={onRehacer}>
          {origen === "camara" ? "Grabar de nuevo" : "Elegir otro archivo"}
        </Button>
      </div>
    </div>
  );
}
