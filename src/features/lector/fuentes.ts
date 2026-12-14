import {
  interpretarLinea,
  SeparadorLineas,
  type MensajeLector,
} from "./protocolo";

/**
 * Una "fuente de lecturas" es de dónde vienen las caravanas: hoy el VaccaWho por
 * cable USB (Web Serial); después, por Bluetooth. El resto de la app (qué hacer con
 * cada lectura) no sabe cuál es: cambiar de lector es agregar otra fuente.
 */

export type EstadoConexion =
  "desconectado" | "conectando" | "conectado" | "error";

export type EventoFuente =
  | { tipo: "mensaje"; mensaje: MensajeLector }
  | { tipo: "estado"; estado: EstadoConexion; error?: string };

export interface FuenteLecturas {
  /** Si este navegador puede usarla; si no, `motivoNoDisponible` dice por qué. */
  readonly disponible: boolean;
  readonly motivoNoDisponible?: string;
  /** Pide el dispositivo y lo abre. Tiene que llamarse desde un gesto del usuario. */
  conectar(): Promise<void>;
  desconectar(): Promise<void>;
  /** Devuelve la función para dejar de escuchar. */
  escuchar(oyente: (evento: EventoFuente) => void): () => void;
}

/** Lo común a las fuentes: avisar a los oyentes y pasar las líneas por el protocolo. */
abstract class FuenteBase implements FuenteLecturas {
  abstract readonly disponible: boolean;
  abstract readonly motivoNoDisponible?: string;
  private oyentes = new Set<(evento: EventoFuente) => void>();

  abstract conectar(): Promise<void>;
  abstract desconectar(): Promise<void>;

  escuchar(oyente: (evento: EventoFuente) => void): () => void {
    this.oyentes.add(oyente);
    return () => this.oyentes.delete(oyente);
  }

  protected emitir(evento: EventoFuente) {
    this.oyentes.forEach((oyente) => oyente(evento));
  }

  protected emitirEstado(estado: EstadoConexion, error?: string) {
    this.emitir({ tipo: "estado", estado, error });
  }

  protected procesarLinea(linea: string) {
    const mensaje = interpretarLinea(linea);
    if (mensaje) this.emitir({ tipo: "mensaje", mensaje });
  }
}

// ── Web Serial ─────────────────────────────────────────────────────────────────
// Tipos mínimos de la API (no están en lib.dom): solo lo que se usa acá.

type PuertoSerie = {
  readonly readable: ReadableStream<Uint8Array> | null;
  open(opciones: { baudRate: number }): Promise<void>;
  close(): Promise<void>;
};

type ApiSerie = {
  requestPort(): Promise<PuertoSerie>;
  addEventListener(tipo: "disconnect", oyente: (evento: Event) => void): void;
  removeEventListener(
    tipo: "disconnect",
    oyente: (evento: Event) => void,
  ): void;
};

/** Velocidad del puerto: tiene que coincidir con `Serial.begin` del firmware. */
export const BAUDIOS_VACCAWHO = 115200;

export const MENSAJE_SIN_WEB_SERIAL =
  "Tu navegador no puede conectarse al lector. Usá Chrome o Edge en una computadora.";

function apiSerie(): ApiSerie | undefined {
  if (typeof navigator === "undefined" || !window.isSecureContext)
    return undefined;
  return (navigator as Navigator & { serial?: ApiSerie }).serial;
}

/** El VaccaWho por cable USB. Solo Chromium de escritorio y en HTTPS o localhost. */
export class FuenteSerial extends FuenteBase {
  readonly disponible = apiSerie() !== undefined;
  readonly motivoNoDisponible = this.disponible
    ? undefined
    : MENSAJE_SIN_WEB_SERIAL;
  private puerto: PuertoSerie | null = null;
  private lector: ReadableStreamDefaultReader<Uint8Array> | null = null;
  private cerrando = false;

  private alDesconectarse = (evento: Event) => {
    if (evento.target === this.puerto)
      void this.cerrar("El lector se desconectó.");
  };

  async conectar(): Promise<void> {
    const serie = apiSerie();
    if (!serie || this.puerto) return;
    let puerto: PuertoSerie;
    try {
      puerto = await serie.requestPort();
    } catch {
      // El usuario cerró el selector sin elegir un puerto: no es un error.
      return;
    }
    this.emitirEstado("conectando");
    try {
      await puerto.open({ baudRate: BAUDIOS_VACCAWHO });
    } catch {
      this.emitirEstado(
        "error",
        "No se pudo abrir el lector. Fijate que no lo esté usando otro programa.",
      );
      return;
    }
    this.puerto = puerto;
    this.cerrando = false;
    serie.addEventListener("disconnect", this.alDesconectarse);
    this.emitirEstado("conectado");
    void this.leer(puerto);
  }

  async desconectar(): Promise<void> {
    await this.cerrar();
  }

  private async leer(puerto: PuertoSerie) {
    const separador = new SeparadorLineas();
    const decodificador = new TextDecoder();
    while (puerto.readable && !this.cerrando) {
      this.lector = puerto.readable.getReader();
      try {
        for (;;) {
          const { value, done } = await this.lector.read();
          if (done) break;
          const texto = decodificador.decode(value, { stream: true });
          separador
            .agregar(texto)
            .forEach((linea) => this.procesarLinea(linea));
        }
      } catch {
        // Error de lectura (p. ej. se desenchufó): lo resuelve `cerrar`.
        break;
      } finally {
        this.lector?.releaseLock();
        this.lector = null;
      }
    }
    if (!this.cerrando)
      await this.cerrar("Se perdió la conexión con el lector.");
  }

  private async cerrar(error?: string) {
    if (!this.puerto || this.cerrando) return;
    this.cerrando = true;
    const puerto = this.puerto;
    this.puerto = null;
    apiSerie()?.removeEventListener("disconnect", this.alDesconectarse);
    await this.lector?.cancel().catch(() => {});
    await puerto.close().catch(() => {});
    this.emitirEstado(error ? "error" : "desconectado", error);
  }
}

// ── Fuente de prueba ───────────────────────────────────────────────────────────

/** Fuente para los tests: las lecturas se inyectan como las líneas que mandaría el lector. */
export class FuentePrueba extends FuenteBase {
  readonly disponible: boolean;
  readonly motivoNoDisponible?: string;
  conectada = false;

  constructor({ disponible = true }: { disponible?: boolean } = {}) {
    super();
    this.disponible = disponible;
    this.motivoNoDisponible = disponible ? undefined : MENSAJE_SIN_WEB_SERIAL;
  }

  async conectar(): Promise<void> {
    this.conectada = true;
    this.emitirEstado("conectado");
  }

  async desconectar(): Promise<void> {
    this.conectada = false;
    this.emitirEstado("desconectado");
  }

  /** Simula una línea que llega del lector, p. ej. "CARAVANA:AB123A0015". */
  inyectar(linea: string) {
    this.procesarLinea(linea);
  }

  /** Simula que el lector se desconectó solo (p. ej. se desenchufó el cable). */
  perderConexion(error = "Se perdió la conexión con el lector.") {
    this.conectada = false;
    this.emitirEstado("error", error);
  }
}
