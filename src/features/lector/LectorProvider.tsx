import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import { ConfirmacionDialog } from "@/components/ui/ConfirmacionDialog";
import {
  CambiosSinGuardarContext,
  LectorContext,
  LecturaResueltaContext,
  VENTANA_RELECTURA_MS,
  type EscuchaLecturaResuelta,
  type EstadoNavegacionLector,
  type LectorContexto,
  type RegistroCambios,
  type RegistroLecturaResuelta,
} from "./contexto";
import {
  FuenteSerial,
  type EstadoConexion,
  type FuenteLecturas,
} from "./fuentes";
import { mensajeErrorLector, type Lectura } from "./protocolo";
import { resolverLectura } from "./resolverLectura";

type Props = {
  /** Por defecto, el VaccaWho por USB. Los tests pasan una FuentePrueba. */
  fuente?: FuenteLecturas;
  children: ReactNode;
};

const nombreLectura = (lectura: Lectura) =>
  `${lectura.tipo === "eid" ? "el EID" : "la caravana"} ${lectura.codigo}`;

/**
 * Mantiene la conexión con el lector mientras se navega por la app (se monta en
 * AppLayout) y decide qué hacer con cada lectura: abrir la ficha del animal o el
 * alta con lo leído precargado. Si hay un formulario con cambios sin guardar,
 * primero pide confirmación.
 */
export function LectorProvider({ fuente: fuenteInicial, children }: Props) {
  const [fuente] = useState<FuenteLecturas>(
    () => fuenteInicial ?? new FuenteSerial(),
  );
  const [estado, setEstado] = useState<EstadoConexion>("desconectado");
  const [error, setError] = useState<string>();
  const [pendiente, setPendiente] = useState<Lectura | null>(null);
  const navigate = useNavigate();
  const conCambios = useRef(new Set<string>());
  const ultima = useRef<{ codigo: string; en: number } | null>(null);
  const escuchasLectura = useRef(new Set<EscuchaLecturaResuelta>());

  const abrir = useCallback(
    async (lectura: Lectura) => {
      const state: EstadoNavegacionLector = { lectura };
      try {
        const resultado = await resolverLectura(lectura);
        if (resultado.tipo === "animal") {
          navigate(`/animal/${resultado.animal.id}`, { state });
          escuchasLectura.current.forEach((escucha) => escucha());
        } else if (resultado.tipo === "nuevo") {
          navigate("/potreros/carga-tabla", { state });
          escuchasLectura.current.forEach((escucha) => escucha());
        } else {
          toast.error(resultado.mensaje);
        }
      } catch {
        toast.error(
          `No se pudo buscar ${nombreLectura(lectura)}. Probá de nuevo.`,
        );
      }
    },
    [navigate],
  );

  useEffect(
    () =>
      fuente.escuchar((evento) => {
        if (evento.tipo === "estado") {
          setEstado(evento.estado);
          setError(evento.error);
          return;
        }
        const { mensaje } = evento;
        if (mensaje.tipo === "error") {
          toast.warning(mensajeErrorLector(mensaje.motivo));
          return;
        }
        const { lectura } = mensaje;
        const ahora = Date.now();
        const anterior = ultima.current;
        if (
          anterior?.codigo === lectura.codigo &&
          ahora - anterior.en < VENTANA_RELECTURA_MS
        ) {
          return;
        }
        ultima.current = { codigo: lectura.codigo, en: ahora };
        if (conCambios.current.size > 0) setPendiente(lectura);
        else void abrir(lectura);
      }),
    [fuente, abrir],
  );

  // Al salir de la app (p. ej. cerrar sesión) se libera el puerto.
  useEffect(() => () => void fuente.desconectar(), [fuente]);

  const registro = useMemo<RegistroCambios>(
    () => ({
      marcar: (id, hayCambios) => {
        if (hayCambios) conCambios.current.add(id);
        else conCambios.current.delete(id);
      },
    }),
    [],
  );

  const registroLecturas = useMemo<RegistroLecturaResuelta>(
    () => ({
      suscribirse: (escucha) => {
        escuchasLectura.current.add(escucha);
        return () => escuchasLectura.current.delete(escucha);
      },
    }),
    [],
  );

  const contexto = useMemo<LectorContexto>(
    () => ({
      disponible: fuente.disponible,
      motivoNoDisponible: fuente.motivoNoDisponible,
      estado,
      error,
      conectar: () => {
        setError(undefined);
        fuente.conectar().catch(() => {
          setEstado("error");
          setError("No se pudo conectar el lector.");
        });
      },
      desconectar: () => void fuente.desconectar(),
    }),
    [fuente, estado, error],
  );

  return (
    <LectorContext.Provider value={contexto}>
      <CambiosSinGuardarContext.Provider value={registro}>
        <LecturaResueltaContext.Provider value={registroLecturas}>
          {children}
          <ConfirmacionDialog
            open={pendiente !== null}
            titulo="Tenés cambios sin guardar"
            confirmar="Descartar cambios"
            peligro
            onClose={() => setPendiente(null)}
            onConfirm={() => {
              const lectura = pendiente;
              setPendiente(null);
              if (lectura) void abrir(lectura);
            }}
          >
            {pendiente && (
              <p>
                Leíste {nombreLectura(pendiente)}. Si seguís, se pierden los
                cambios que no guardaste.
              </p>
            )}
          </ConfirmacionDialog>
        </LecturaResueltaContext.Provider>
      </CambiosSinGuardarContext.Provider>
    </LectorContext.Provider>
  );
}
