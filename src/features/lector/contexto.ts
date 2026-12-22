import { createContext, useContext, useEffect, useId, useRef } from "react";
import type { EstadoConexion } from "./fuentes";
import type { Lectura } from "./protocolo";

/** La misma caravana dentro de esta ventana se toma como una relectura y se ignora. */
export const VENTANA_RELECTURA_MS = 3000;

export type LectorContexto = {
  disponible: boolean;
  motivoNoDisponible?: string;
  estado: EstadoConexion;
  error?: string;
  conectar: () => void;
  desconectar: () => void;
};

export const LectorContext = createContext<LectorContexto | null>(null);

/** Estado y acciones del lector; `null` fuera de la app (p. ej. en el login). */
export function useLector(): LectorContexto | null {
  return useContext(LectorContext);
}

// ── Cambios sin guardar ────────────────────────────────────────────────────────

export type RegistroCambios = {
  marcar: (id: string, hayCambios: boolean) => void;
};

export const CambiosSinGuardarContext = createContext<RegistroCambios | null>(
  null,
);

/**
 * Un formulario avisa si tiene cambios sin guardar. Si llega una lectura del
 * lector mientras alguno tiene, se pide confirmación antes de navegar.
 * Fuera del LectorProvider no hace nada.
 */
export function useCambiosSinGuardar(hayCambios: boolean) {
  const registro = useContext(CambiosSinGuardarContext);
  const id = useId();
  useEffect(() => {
    if (!registro) return;
    registro.marcar(id, hayCambios);
    return () => registro.marcar(id, false);
  }, [registro, id, hayCambios]);
}

// ── Navegación desde una lectura ───────────────────────────────────────────────

/** Lo que el lector pone en el `state` de la navegación a la ficha o al alta. */
export type EstadoNavegacionLector = { lectura: Lectura };

export function lecturaDeNavegacion(state: unknown): Lectura | null {
  const lectura = (state as Partial<EstadoNavegacionLector> | null)?.lectura;
  return lectura && typeof lectura.codigo === "string" ? lectura : null;
}

// ── Lectura resuelta (el lector navegó a la ficha o al alta) ───────────────────

export type EscuchaLecturaResuelta = () => void;

export type RegistroLecturaResuelta = {
  suscribirse: (escucha: EscuchaLecturaResuelta) => () => void;
};

export const LecturaResueltaContext =
  createContext<RegistroLecturaResuelta | null>(null);

/**
 * Se ejecuta cuando el lector resuelve una lectura y navega (a la ficha o al
 * alta): sirve para cerrar overlays propios, como el buscador, antes de que la
 * navegación quede tapada por ellos. Fuera del LectorProvider no hace nada.
 */
export function useAlResolverLectura(escucha: EscuchaLecturaResuelta) {
  const registro = useContext(LecturaResueltaContext);
  const escuchaRef = useRef(escucha);
  useEffect(() => {
    escuchaRef.current = escucha;
  });
  useEffect(() => {
    if (!registro) return;
    return registro.suscribirse(() => escuchaRef.current());
  }, [registro]);
}
