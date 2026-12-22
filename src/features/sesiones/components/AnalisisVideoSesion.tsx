import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type DragEvent,
} from "react";
import { Button } from "@chakra-ui/react";
import { IconArrowRight, IconUpload, IconVideo } from "@tabler/icons-react";
import { ApiError } from "@/services/httpClient";
import { getStoredUser } from "@/features/auth";
import {
  analisisActivo,
  asociarClaveReintentoAnalisis,
  confirmarClaveReintentoAceptada,
  descartarClaveReintento,
  descartarAnalisisVideo,
  esMismoArchivoReintento,
  hayResultadosVideoAplicados,
  hayClaveReintento,
  listarAnalisisVideo,
  obtenerClaveReintento,
  puedeResolverAnalisis,
  puedeDescartarAnalisis,
  puedeIniciarCarga,
  puedeReintentarAnalisis,
  obtenerIntentoPendiente,
  reintentarAnalisisVideo,
  resolverAnalisisVideo,
  subirAnalisisVideo,
  validarArchivoVideo,
} from "@/features/sesiones/services/analisisVideoService";
import {
  mensajeEstadoAnalisis,
  seleccionarAnalisisVisible,
} from "@/features/sesiones/services/analisisVideoUtils";
import { crearAnalisisVideoRecovery } from "@/features/sesiones/services/analisisVideoRecovery";
import { GrabadorVideoCamara } from "@/features/sesiones/components/carga/GrabadorVideoCamara";
import { VideoListoPreview } from "@/features/sesiones/components/carga/VideoListoPreview";
import type { AnalisisVideoRecovery } from "@/features/sesiones/services/analisisVideoRecovery";
import type { AnalisisVideo } from "@/features/sesiones/types/analisisVideo";
import "@/features/sesiones/components/analisisVideo.css";

type Props = {
  sesionId: number;
  sesionAbierta: boolean;
  ordenDisponible: boolean;
  entradasCount: number;
  onResultadosActualizados: () => Promise<void>;
  onRegistrarRefrescoEntradas: (request: (() => Promise<void>) | null) => void;
  /** Para que un paso de "resultados" fuera de este componente pueda
   * renderizar `resultados[]` sin duplicar el polling/recovery de acá. */
  onAnalisisVisibleCambiado?: (analisis: AnalisisVideo | undefined) => void;
};

const ESPERA_POLL_MS = 4000;

function mensajeError(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.status === 409) {
      return `El servidor rechazó la operación por un conflicto: ${error.detail}`;
    }
    if (error.status >= 500) {
      return "No se pudo confirmar la respuesta del servidor. El envío puede seguir pendiente; se conserva la misma clave para reintentar el mismo archivo.";
    }
    return error.detail;
  }
  return "No se pudo confirmar la respuesta. Revisá la conexión y reintentá con el mismo archivo.";
}

export function AnalisisVideoSesion({
  sesionId,
  sesionAbierta,
  ordenDisponible,
  entradasCount,
  onResultadosActualizados,
  onRegistrarRefrescoEntradas,
  onAnalisisVisibleCambiado,
}: Props) {
  const usuarioId = getStoredUser()?.id ?? 0;
  const [modo, setModo] = useState<"archivo" | "camara">("archivo");
  const [archivo, setArchivo] = useState<File | null>(null);
  const [origenArchivo, setOrigenArchivo] = useState<
    "archivo" | "camara" | null
  >(null);
  const [arrastrando, setArrastrando] = useState(false);
  const [analisis, setAnalisis] = useState<AnalisisVideo[]>([]);
  const [cargando, setCargando] = useState(true);
  const [estadoRecuperado, setEstadoRecuperado] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [accionId, setAccionId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [errorConsulta, setErrorConsulta] = useState<string | null>(null);
  const [avisoRefresco, setAvisoRefresco] = useState<string | null>(null);
  const [, actualizarRevisionClave] = useState(0);
  const recoveryRef = useRef<AnalisisVideoRecovery | null>(null);
  const inputId = `video-sesion-${sesionId}`;
  const actualizarTabla = useCallback(async () => {
    const recovery = recoveryRef.current;
    if (recovery) {
      await recovery.requestEntriesRefresh();
    } else {
      await onResultadosActualizados();
    }
  }, [onResultadosActualizados]);

  useEffect(() => {
    const recovery = crearAnalisisVideoRecovery({
      load: () => listarAnalisisVideo(sesionId),
      refreshEntries: onResultadosActualizados,
      onItems: (items) => {
        setAnalisis(items);
        setCargando(false);
        setEstadoRecuperado(true);
        setErrorConsulta(null);
      },
      onError: () => {
        setCargando(false);
        setErrorConsulta(
          "No se pudo recuperar el estado de los análisis de esta sesión.",
        );
      },
      onRefreshFailure: () => {
        setAvisoRefresco(
          "No se pudo actualizar la tabla de ingresos. Se volverá a intentar sin borrar tus cambios ni cerrar diálogos.",
        );
      },
      onRefreshSuccess: () => setAvisoRefresco(null),
      intervalMs: ESPERA_POLL_MS,
    });
    recoveryRef.current = recovery;
    onRegistrarRefrescoEntradas(recovery.requestEntriesRefresh);
    void recovery.requestEntriesRefresh().catch(() => {
      // The controller retains and retries this refresh while the component is mounted.
    });
    return () => {
      recovery.stop();
      if (recoveryRef.current === recovery) recoveryRef.current = null;
      onRegistrarRefrescoEntradas(null);
    };
  }, [
    onRegistrarRefrescoEntradas,
    onResultadosActualizados,
    sesionId,
    usuarioId,
  ]);

  const activo = analisisActivo(analisis);
  const analisisVisible = seleccionarAnalisisVisible(analisis);

  useEffect(() => {
    onAnalisisVisibleCambiado?.(analisisVisible);
  }, [analisisVisible, onAnalisisVisibleCambiado]);
  const estadoTexto = analisisVisible
    ? analisisVisible.acceso_restringido
      ? analisisVisible.requiere_cancelacion_sesion
        ? mensajeEstadoAnalisis(analisisVisible)
        : "Este análisis conserva su estado, pero el acceso a sus datos fue revocado. Podés resolver el bloqueo sin consultar el contenido."
      : mensajeEstadoAnalisis(analisisVisible)
    : null;
  const erroresRetenidos = analisis.filter(
    (item) =>
      (puedeResolverAnalisis(item) ||
        puedeDescartarAnalisis(item) ||
        (item.acceso_restringido && item.requiere_cancelacion_sesion)) &&
      item.id !== analisisVisible?.id,
  );
  const discrepancia = analisis.find(
    (item) => !item.acceso_restringido && puedeDescartarAnalisis(item),
  );
  const resultadosYaAplicados = hayResultadosVideoAplicados(analisis);
  const errorArchivo = archivo ? validarArchivoVideo(archivo) : null;
  const clavePendiente = hayClaveReintento(sesionId, usuarioId);
  const intentoPendiente = obtenerIntentoPendiente(sesionId, usuarioId);
  const coincideArchivoPendiente = Boolean(
    archivo && esMismoArchivoReintento(sesionId, usuarioId, archivo),
  );
  const recoveryKey = activo?.acceso_restringido ? null : activo?.recovery_key;
  const recoveryKeyCompatible = Boolean(
    recoveryKey && (!intentoPendiente || intentoPendiente.key === recoveryKey),
  );
  const mismoIntento = recoveryKey
    ? recoveryKeyCompatible && (coincideArchivoPendiente || !intentoPendiente)
    : coincideArchivoPendiente;
  const rechazoAdmisionRetenido = Boolean(
    activo?.estado === "ERROR" &&
    activo.error_code === "ia_admision_rechazada" &&
    activo.limpieza === "RETENIDA",
  );
  const reintentarRechazoAdmision = Boolean(
    rechazoAdmisionRetenido && mismoIntento,
  );
  const puedeReenviarEnvioIncierto = Boolean(
    archivo &&
    (activo?.estado === "ENVIANDO" || reintentarRechazoAdmision) &&
    mismoIntento,
  );
  const inputDeshabilitado =
    !sesionAbierta ||
    !ordenDisponible ||
    entradasCount === 0 ||
    activo?.acceso_restringido === true ||
    (activo != null &&
      activo.estado !== "ENVIANDO" &&
      !rechazoAdmisionRetenido) ||
    enviando;
  const puedeEnviar = puedeIniciarCarga({
    archivoValido: Boolean(archivo && !errorArchivo),
    sesionAbierta,
    ordenDisponible,
    entradasCount,
    estadoActivo: activo?.estado,
    mismoArchivoPendiente: mismoIntento,
    clavePendiente,
    reintentoMismoArchivoPermitido: reintentarRechazoAdmision,
    estadoRecuperado,
    resultadosYaAplicados,
    enviando,
  });

  const elegirArchivo = (file: File, origen: "archivo" | "camara") => {
    setArchivo(file);
    setOrigenArchivo(origen);
    setError(null);
  };

  const limpiarArchivoElegido = () => {
    setArchivo(null);
    setOrigenArchivo(null);
    const input = document.getElementById(inputId) as HTMLInputElement | null;
    if (input) input.value = "";
  };

  const enviar = async () => {
    if (!archivo || !puedeEnviar || enviando) return;
    setEnviando(true);
    setError(null);
    setAvisoRefresco(null);
    try {
      const clave =
        recoveryKeyCompatible && recoveryKey
          ? recoveryKey
          : obtenerClaveReintento(sesionId, usuarioId, archivo);
      const aceptado = await subirAnalisisVideo(sesionId, archivo, clave);
      if (aceptado.estado !== "ENVIANDO") {
        confirmarClaveReintentoAceptada(sesionId, usuarioId, clave);
      } else {
        asociarClaveReintentoAnalisis(sesionId, usuarioId, clave, aceptado.id);
      }
      setAnalisis((actuales) => [
        aceptado,
        ...actuales.filter((item) => item.id !== aceptado.id),
      ]);
      if (["IMPORTANDO", "COMPLETADO"].includes(aceptado.estado)) {
        try {
          await actualizarTabla();
          setAvisoRefresco(null);
        } catch {
          setAvisoRefresco(
            "El análisis se guardó, pero no se pudo actualizar la tabla. Se volverá a intentar automáticamente.",
          );
        }
      }
      limpiarArchivoElegido();
    } catch (uploadError) {
      setError(mensajeError(uploadError));
      try {
        const respuesta = await listarAnalisisVideo(sesionId);
        setAnalisis(respuesta.items);
      } catch {
        // La clave queda persistida para reintentar la misma carga al recuperar la conexión.
      }
    } finally {
      setEnviando(false);
    }
  };

  const descartarClavePendiente = () => {
    if (
      activo ||
      !window.confirm(
        "Se eliminará únicamente la clave guardada en este navegador. Confirmá que no hay un análisis activo y que querés abandonar el reintento de ese archivo.",
      )
    ) {
      return;
    }
    descartarClaveReintento(sesionId, usuarioId);
    actualizarRevisionClave((version) => version + 1);
    setError(null);
  };

  const accionar = async (
    item: AnalisisVideo,
    accion: "retry" | "resolve" | "discard",
  ) => {
    if (
      accion === "discard" &&
      !window.confirm(
        "Se descartará este análisis para permitir otra carga. Se conservarán la sesión, los ingresos, las evaluaciones manuales y los archivos de auditoría. Si existen valores históricos sin procedencia verificable, el servidor rechazará el descarte. ¿Desea continuar?",
      )
    )
      return;
    if (
      accion === "resolve" &&
      !window.confirm(
        item.acceso_restringido && item.estado === "ENVIANDO"
          ? "La IA todavía podría haber aceptado este envío. Se conservará el estado incierto y no se eliminarán archivos remotos. La resolución es irreversible y liberará el bloqueo de la sesión. ¿Querés continuar?"
          : "La resolución es irreversible. Se conservarán resultados y archivos retenidos; solo se liberará el bloqueo de la sesión. ¿Querés continuar?",
      )
    ) {
      return;
    }
    setAccionId(item.id);
    setError(null);
    try {
      if (accion === "retry") {
        const actualizado = await reintentarAnalisisVideo(sesionId, item.id);
        setAnalisis((actuales) =>
          actuales.map((actual) =>
            actual.id === item.id ? actualizado : actual,
          ),
        );
      } else {
        if (accion === "discard")
          await descartarAnalisisVideo(sesionId, item.id);
        else await resolverAnalisisVideo(sesionId, item.id);
        const respuesta = await listarAnalisisVideo(sesionId);
        setAnalisis(respuesta.items);
        if (accion === "discard") {
          try {
            await actualizarTabla();
          } catch {
            setAvisoRefresco(
              "El análisis se descartó, pero no se pudo actualizar la tabla. Se volverá a intentar automáticamente.",
            );
          }
        }
      }
    } catch (actionError) {
      setError(mensajeError(actionError));
    } finally {
      setAccionId(null);
    }
  };

  return (
    <section
      className="analisis-video"
      aria-labelledby={`video-title-${sesionId}`}>
      <div className="analisis-video__encabezado">
        <div>
          <h2 id={`video-title-${sesionId}`}>Video de la manga</h2>
          <p className="orden-tanda__ayuda">
            Filmá a los animales pasando por la manga, en el orden que fue
            establecido previamente. Calcularemos la CC de cada uno.
          </p>
        </div>
        <div
          className="analisis-video__fuente-tabs"
          role="tablist"
          aria-label="Origen del video">
          <button
            type="button"
            role="tab"
            aria-selected={modo === "archivo"}
            disabled={Boolean(archivo)}
            onClick={() => setModo("archivo")}>
            <IconUpload size={16} stroke={2} />
            Subir archivo
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={modo === "camara"}
            disabled={Boolean(archivo)}
            onClick={() => setModo("camara")}>
            <IconVideo size={16} stroke={2} />
            Grabar con cámara
          </button>
        </div>
      </div>

      {!sesionAbierta && (
        <p className="analisis-video__nota">
          Solo se pueden enviar videos mientras la sesión está abierta.
        </p>
      )}
      {!ordenDisponible && (
        <p className="analisis-video__alerta">
          No se puede enviar el video porque hay ingresos históricos sin orden
          verificable.
        </p>
      )}
      {entradasCount === 0 && (
        <p className="analisis-video__nota">
          Registrá al menos un ingreso ordenado antes de cargar un video.
        </p>
      )}
      {activo?.estado === "ENVIANDO" &&
        !clavePendiente &&
        !recoveryKey &&
        !activo.acceso_restringido && (
          <p className="analisis-video__alerta">
            Este navegador no conserva la clave del envío pendiente. No se puede
            reenviar con seguridad; el estado se seguirá consultando sin crear
            otro trabajo.
          </p>
        )}

      <div className="analisis-video__panel">
        <div className="analisis-video__columna-principal">
          {archivo ? (
            <VideoListoPreview
              file={archivo}
              origen={origenArchivo ?? "archivo"}
              onRehacer={limpiarArchivoElegido}
            />
          ) : modo === "archivo" ? (
            <label
              htmlFor={inputId}
              className="analisis-video__dropzone"
              data-disabled={inputDeshabilitado || undefined}
              data-arrastrando={arrastrando || undefined}
              onDragOver={(event: DragEvent<HTMLLabelElement>) => {
                event.preventDefault();
                if (!inputDeshabilitado) setArrastrando(true);
              }}
              onDragLeave={() => setArrastrando(false)}
              onDrop={(event: DragEvent<HTMLLabelElement>) => {
                event.preventDefault();
                setArrastrando(false);
                if (inputDeshabilitado) return;
                const file = event.dataTransfer.files?.[0];
                if (file) elegirArchivo(file, "archivo");
              }}>
              <IconUpload size={28} stroke={1.5} />
              <strong>Elegí o arrastrá un video</strong>
              <span>MP4, MOV o WEBM — hasta 50 MiB</span>
              <input
                id={inputId}
                type="file"
                accept="video/mp4,video/quicktime,video/webm,.mp4,.mov,.webm"
                disabled={inputDeshabilitado}
                aria-label="Elegí o arrastrá un video (MP4, MOV o WEBM, máximo 50 MiB)"
                onChange={(event) => {
                  const file = event.currentTarget.files?.[0];
                  if (file) elegirArchivo(file, "archivo");
                }}
              />
            </label>
          ) : (
            <GrabadorVideoCamara
              disabled={inputDeshabilitado}
              onGrabado={(file) => elegirArchivo(file, "camara")}
            />
          )}

          {errorArchivo && (
            <p className="analisis-video__alerta" role="alert">
              {errorArchivo}
            </p>
          )}
          {clavePendiente &&
            archivo &&
            !coincideArchivoPendiente &&
            !recoveryKeyCompatible && (
              <div className="analisis-video__alerta" role="alert">
                <p>
                  Hay un intento incierto asociado a otro archivo. No se
                  generará una clave nueva automáticamente.
                </p>
              </div>
            )}
          {clavePendiente && !activo && estadoRecuperado && (
            <Button
              size="sm"
              variant="outline"
              onClick={descartarClavePendiente}>
              Descartar clave pendiente
            </Button>
          )}
          {(activo?.estado === "ENVIANDO" || rechazoAdmisionRetenido) &&
            archivo &&
            !puedeReenviarEnvioIncierto && (
              <p className="analisis-video__alerta" role="alert">
                Para recuperar este intento tenés que seleccionar el mismo
                archivo que originó la solicitud.
              </p>
            )}
        </div>
      </div>

      <div className="analisis-video__acciones-envio">
        {!cargando && !enviando && estadoTexto && (
          <span
            className="analisis-video__estado-texto"
            role="status"
            aria-live="polite">
            {estadoTexto}
          </span>
        )}
        {archivo && (
          <button
            type="button"
            className="analisis-video__descartar"
            onClick={limpiarArchivoElegido}>
            Descartar video
          </button>
        )}
        <Button
          colorPalette="brand"
          onClick={enviar}
          disabled={!puedeEnviar}
          loading={enviando}
          loadingText="Cargando video...">
          {enviando ? (
            "Cargando video..."
          ) : reintentarRechazoAdmision ? (
            "Reintentar admisión del mismo video"
          ) : puedeReenviarEnvioIncierto ? (
            "Reintentar el mismo envío"
          ) : (
            <>
              Cargar video y analizar
              <IconArrowRight size={16} stroke={2} />
            </>
          )}
        </Button>
      </div>
      {enviando && (
        <div
          className="analisis-video__progreso"
          role="status"
          aria-live="polite">
          <span>Subiendo video…</span>
          <div
            className="analisis-video__barra"
            role="progressbar"
            aria-label="Subiendo video"
            aria-valuetext="Progreso indeterminado"
          />
        </div>
      )}

      {errorConsulta && (
        <p className="analisis-video__alerta" role="alert">
          {errorConsulta}
        </p>
      )}
      {error && (
        <p className="analisis-video__alerta" role="alert">
          {error}
        </p>
      )}
      {avisoRefresco && (
        <div className="analisis-video__alerta" role="status">
          <p>{avisoRefresco}</p>
          <Button
            size="sm"
            variant="outline"
            onClick={() => {
              void recoveryRef.current?.requestEntriesRefresh().catch(() => {});
            }}>
            Reintentar actualización de ingresos
          </Button>
        </div>
      )}
      {!cargando && analisisVisible && !enviando && (
        <>
          {!["COMPLETADO", "ERROR"].includes(analisisVisible.estado) &&
            !(
              analisisVisible.estado === "IMPORTANDO" &&
              analisisVisible.error_code
            ) && (
              <div
                className="analisis-video__barra"
                role="progressbar"
                aria-label="Estado del análisis de video"
                aria-valuetext="Progreso indeterminado"
              />
            )}
          {(analisisVisible.estado === "ERROR" ||
            puedeDescartarAnalisis(analisisVisible) ||
            (analisisVisible.acceso_restringido &&
              analisisVisible.estado === "ENVIANDO")) && (
            <div className="analisis-video__acciones">
              {puedeDescartarAnalisis(analisisVisible) && (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => void accionar(analisisVisible, "discard")}
                  loading={accionId === analisisVisible.id}>
                  Descartar análisis y cargar otro video
                </Button>
              )}
              {!analisisVisible.acceso_restringido &&
                puedeReintentarAnalisis(analisisVisible) && (
                  <Button
                    size="sm"
                    onClick={() => void accionar(analisisVisible, "retry")}
                    loading={accionId === analisisVisible.id}>
                    Reintentar
                  </Button>
                )}
              {puedeResolverAnalisis(analisisVisible) && (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => void accionar(analisisVisible, "resolve")}
                  loading={accionId === analisisVisible.id}>
                  Resolver error
                </Button>
              )}
            </div>
          )}
        </>
      )}
      {discrepancia && !discrepancia.acceso_restringido && (
        <p className="analisis-video__alerta">
          Ingresos esperados: {discrepancia.entradas_count}. Pasajes detectados:{" "}
          {discrepancia.pasajes_count}.{" "}
          {discrepancia.aplicados_count > 0
            ? "Este análisis histórico tiene resultados aplicados: no se revertirán valores manuales automáticamente."
            : "No se aplicaron evaluaciones ni imágenes a los animales porque no se puede identificar dónde falta o sobra un pasaje."}{" "}
          Puede descartar el análisis para cargar otro video o usar la opción de
          cancelar la sesión.
        </p>
      )}
      {erroresRetenidos.map((item) => (
        <div className="analisis-video__error" key={item.id}>
          <span>
            {item.acceso_restringido
              ? item.requiere_cancelacion_sesion
                ? mensajeEstadoAnalisis(item)
                : "El análisis conserva un error y acceso restringido. Podés resolver el bloqueo sin consultar el contenido."
              : mensajeEstadoAnalisis(item)}
          </span>
          <div className="analisis-video__acciones">
            {puedeDescartarAnalisis(item) && (
              <Button
                size="sm"
                variant="outline"
                onClick={() => void accionar(item, "discard")}
                loading={accionId === item.id}>
                Descartar análisis y cargar otro video
              </Button>
            )}
            {!item.acceso_restringido && puedeReintentarAnalisis(item) && (
              <Button
                size="sm"
                onClick={() => void accionar(item, "retry")}
                loading={accionId === item.id}>
                Reintentar
              </Button>
            )}
            {puedeResolverAnalisis(item) && (
              <Button
                size="sm"
                variant="outline"
                onClick={() => void accionar(item, "resolve")}
                loading={accionId === item.id}>
                Resolver error
              </Button>
            )}
          </div>
        </div>
      ))}
    </section>
  );
}
