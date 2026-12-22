import { useEffect, useRef, useState } from "react";
import { Button } from "@chakra-ui/react";
import { IconPlayerRecordFilled, IconPlayerStopFilled, IconVideo } from "@tabler/icons-react";
import "./carga-tanda.css";

type Estado = "inicial" | "solicitando" | "lista" | "grabando" | "sin-camara" | "error";

const DURACION_MAXIMA_MS = 60_000;

/** Candidatos de mimeType para `MediaRecorder`, en orden de preferencia: la
 * mayoría de los navegadores de escritorio/Android solo graban WebM: Safari
 * (iOS ≥14.3) es la excepción notable y suele soportar video/mp4 directo. Se
 * negocia en tiempo de ejecución porque no hay forma de saberlo de antemano. */
const CANDIDATOS_MIME_TYPE = [
  "video/webm;codecs=vp9,opus",
  "video/webm;codecs=vp8,opus",
  "video/webm",
  "video/mp4",
];

function negociarMimeType(): string | null {
  if (typeof MediaRecorder === "undefined") return null;
  return CANDIDATOS_MIME_TYPE.find((tipo) => MediaRecorder.isTypeSupported(tipo)) ?? null;
}

function extensionDe(mimeType: string): string {
  return mimeType.startsWith("video/mp4") ? "mp4" : "webm";
}

/** Grabador de video por cámara para la tanda en la manga: pide permiso,
 * muestra preview en vivo y graba con un tope de 60s. La revisión de la toma
 * (volver a grabar, vista previa, enviar) la muestra `AnalisisVideoSesion` en
 * un único panel compartido con "Subir archivo", así que acá apenas se para
 * la grabación se entrega el `File` y se vuelve a "inicial" listo para una
 * próxima toma. */
export function GrabadorVideoCamara({
  onGrabado,
  disabled,
}: {
  onGrabado: (file: File) => void;
  disabled?: boolean;
}) {
  const [estado, setEstado] = useState<Estado>("inicial");
  const [mensajeError, setMensajeError] = useState<string | null>(null);
  const [segundos, setSegundos] = useState(0);
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const grabadorRef = useRef<MediaRecorder | null>(null);
  const fragmentosRef = useRef<BlobPart[]>([]);
  const mimeTypeRef = useRef<string>("video/webm");
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const montadoRef = useRef(true);

  const liberarCamara = () => {
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
  };

  useEffect(() => {
    // El cleanup de abajo pone esto en `false`; sin esta línea, el doble
    // montaje de StrictMode (mount → cleanup → remount) en desarrollo lo
    // deja en `false` para siempre, y una `getUserMedia` que resuelve
    // después queda descartada en silencio (stream detenido, sin preview).
    montadoRef.current = true;
    return () => {
      montadoRef.current = false;
      liberarCamara();
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, []);

  const activarCamara = async () => {
    setMensajeError(null);
    if (typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia) {
      setEstado("sin-camara");
      return;
    }
    const mimeType = negociarMimeType();
    if (!mimeType) {
      setEstado("sin-camara");
      return;
    }
    mimeTypeRef.current = mimeType;
    setEstado("solicitando");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "environment", width: { ideal: 1280 } },
        audio: false,
      });
      if (!montadoRef.current) {
        // El usuario volvió a "Subir archivo" mientras esperaba el permiso.
        stream.getTracks().forEach((track) => track.stop());
        return;
      }
      streamRef.current = stream;
      setEstado("lista");
      // El <video> todavía no está montado en el primer render de "lista".
      requestAnimationFrame(() => {
        if (videoRef.current) videoRef.current.srcObject = stream;
      });
    } catch {
      if (!montadoRef.current) return;
      setEstado("sin-camara");
      setMensajeError(
        "No se pudo acceder a la cámara. Revisá los permisos del navegador o subí un archivo.",
      );
    }
  };

  const grabar = () => {
    const stream = streamRef.current;
    if (!stream) return;
    fragmentosRef.current = [];
    const grabador = new MediaRecorder(stream, { mimeType: mimeTypeRef.current });
    grabador.ondataavailable = (evento) => {
      if (evento.data.size > 0) fragmentosRef.current.push(evento.data);
    };
    grabador.onstop = () => {
      const blob = new Blob(fragmentosRef.current, { type: mimeTypeRef.current });
      const extension = extensionDe(mimeTypeRef.current);
      const archivo = new File([blob], `grabacion-manga.${extension}`, {
        type: mimeTypeRef.current,
      });
      liberarCamara();
      grabadorRef.current = null;
      if (!montadoRef.current) return;
      setEstado("inicial");
      onGrabado(archivo);
    };
    grabadorRef.current = grabador;
    grabador.start();
    setSegundos(0);
    setEstado("grabando");
    timerRef.current = setInterval(() => {
      setSegundos((actual) => {
        const siguiente = actual + 1;
        if (siguiente * 1000 >= DURACION_MAXIMA_MS) detener();
        return siguiente;
      });
    }, 1000);
  };

  const detener = () => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    grabadorRef.current?.stop();
  };

  if (estado === "sin-camara" || estado === "error") {
    return (
      <div className="grabador-camara grabador-camara--vacio">
        <IconVideo size={28} stroke={1.5} />
        <p>
          {mensajeError ?? "No se detectó una cámara en este dispositivo. Subí un archivo en su lugar."}
        </p>
      </div>
    );
  }

  if (estado === "inicial") {
    return (
      <div className="grabador-camara grabador-camara--vacio">
        <Button variant="outline" colorPalette="brand" onClick={() => void activarCamara()} disabled={disabled}>
          <IconVideo size={18} stroke={2} />
          Activar cámara
        </Button>
      </div>
    );
  }

  if (estado === "solicitando") {
    return (
      <div className="grabador-camara grabador-camara--vacio">
        <p>Pidiendo acceso a la cámara…</p>
      </div>
    );
  }

  return (
    <div className="grabador-camara">
      <video ref={videoRef} className="grabador-camara__preview" muted playsInline autoPlay />
      <div className="grabador-camara__acciones">
        {estado === "lista" && (
          <Button colorPalette="brand" onClick={grabar}>
            <IconPlayerRecordFilled size={16} stroke={0} />
            Grabar
          </Button>
        )}
        {estado === "grabando" && (
          <>
            <span className="grabador-camara__tiempo" role="status">
              {Math.floor(segundos / 60)}:{String(segundos % 60).padStart(2, "0")}
            </span>
            <Button colorPalette="red" onClick={detener}>
              <IconPlayerStopFilled size={16} stroke={0} />
              Detener
            </Button>
          </>
        )}
      </div>
    </div>
  );
}
