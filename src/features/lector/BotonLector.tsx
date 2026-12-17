import { IconNfc, IconNfcOff } from "@tabler/icons-react";
import { toast } from "react-toastify";
import { useLector } from "./contexto";
import type { EstadoConexion } from "./fuentes";
import "./lector.css";

const TEXTOS: Record<EstadoConexion, { etiqueta: string; accion: string }> = {
  desconectado: {
    etiqueta: "Conectar lector",
    accion: "Conectar el lector VaccaWho",
  },
  conectando: {
    etiqueta: "Conectando…",
    accion: "Conectando el lector VaccaWho",
  },
  conectado: {
    etiqueta: "Lector conectado",
    accion: "Desconectar el lector VaccaWho",
  },
  error: {
    etiqueta: "Reconectar lector",
    accion: "Reconectar el lector VaccaWho",
  },
};

/**
 * Botón de Configuración para conectar el VaccaWho, con el estado de la
 * conexión. La conexión vive en el layout y sigue activa al navegar. Web Serial necesita un gesto del usuario para elegir el puerto, por
 * eso la conexión arranca acá. Si el navegador no lo soporta, el botón queda
 * deshabilitado y al tocarlo explica por qué.
 */
export function BotonLector() {
  const lector = useLector();
  if (!lector) return null;
  const {
    disponible,
    motivoNoDisponible,
    estado,
    error,
    conectar,
    desconectar,
  } = lector;

  if (!disponible) {
    return (
      <button
        type="button"
        className="boton-lector boton-lector--no-disponible"
        aria-disabled="true"
        aria-label={`Conectar lector (no disponible): ${motivoNoDisponible}`}
        title={motivoNoDisponible}
        onClick={() => toast.info(motivoNoDisponible)}
      >
        <IconNfcOff size={20} stroke={1.75} />
        <span className="boton-lector__texto">Conectar lector</span>
      </button>
    );
  }

  const { etiqueta, accion } = TEXTOS[estado];
  return (
    <button
      type="button"
      className={`boton-lector boton-lector--${estado}`}
      aria-label={accion}
      title={error ?? accion}
      disabled={estado === "conectando"}
      onClick={estado === "conectado" ? desconectar : conectar}
    >
      <span className="boton-lector__icono">
        <IconNfc size={20} stroke={1.75} />
        <span className="boton-lector__punto" aria-hidden="true" />
      </span>
      <span className="boton-lector__texto" role="status">
        {etiqueta}
      </span>
    </button>
  );
}
