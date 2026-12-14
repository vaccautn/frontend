import { afterEach, describe, expect, it, vi } from "vitest";
import {
  BAUDIOS_VACCAWHO,
  FuentePrueba,
  FuenteSerial,
  MENSAJE_SIN_WEB_SERIAL,
  type EventoFuente,
} from "./fuentes";

function escucharTodo(fuente: { escuchar: FuenteSerial["escuchar"] }) {
  const eventos: EventoFuente[] = [];
  fuente.escuchar((evento) => eventos.push(evento));
  return eventos;
}

describe("FuentePrueba", () => {
  it("emite lo que se inyecta, pasado por el protocolo", async () => {
    const fuente = new FuentePrueba();
    const eventos = escucharTodo(fuente);
    await fuente.conectar();
    fuente.inyectar("arrancando");
    fuente.inyectar("CARAVANA:AB123A0015");
    fuente.inyectar("ERROR:SIN_DATOS");
    expect(eventos).toEqual([
      { tipo: "estado", estado: "conectado", error: undefined },
      {
        tipo: "mensaje",
        mensaje: {
          tipo: "lectura",
          lectura: { tipo: "caravana", codigo: "AB123A0015" },
        },
      },
      { tipo: "mensaje", mensaje: { tipo: "error", motivo: "SIN_DATOS" } },
    ]);
  });

  it("deja de avisar al que dejó de escuchar", () => {
    const fuente = new FuentePrueba();
    const oyente = vi.fn();
    const dejar = fuente.escuchar(oyente);
    dejar();
    fuente.inyectar("CARAVANA:AB123A0015");
    expect(oyente).not.toHaveBeenCalled();
  });

  it("simula una desconexión del lector", () => {
    const fuente = new FuentePrueba();
    const eventos = escucharTodo(fuente);
    fuente.perderConexion();
    expect(eventos).toEqual([
      {
        tipo: "estado",
        estado: "error",
        error: "Se perdió la conexión con el lector.",
      },
    ]);
  });
});

// ── FuenteSerial con un navigator.serial falso ─────────────────────────────────

function puertoFalso() {
  let controlador!: ReadableStreamDefaultController<Uint8Array>;
  const puerto = {
    readable: new ReadableStream<Uint8Array>({
      start: (c) => {
        controlador = c;
      },
    }),
    open: vi.fn().mockResolvedValue(undefined),
    close: vi.fn().mockResolvedValue(undefined),
  };
  const codificador = new TextEncoder();
  return {
    puerto,
    enviar: (texto: string) => controlador.enqueue(codificador.encode(texto)),
    desenchufar: () => controlador.error(new Error("desenchufado")),
  };
}

function conWebSerial(requestPort: () => Promise<unknown>) {
  vi.stubGlobal("isSecureContext", true);
  Object.defineProperty(navigator, "serial", {
    configurable: true,
    value: {
      requestPort,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    },
  });
}

const esperar = () => new Promise((resolver) => setTimeout(resolver, 0));

describe("FuenteSerial", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    delete (navigator as { serial?: unknown }).serial;
  });

  it("no está disponible sin Web Serial", () => {
    const fuente = new FuenteSerial();
    expect(fuente.disponible).toBe(false);
    expect(fuente.motivoNoDisponible).toBe(MENSAJE_SIN_WEB_SERIAL);
  });

  it("no está disponible fuera de un contexto seguro (HTTPS o localhost)", () => {
    conWebSerial(vi.fn());
    vi.stubGlobal("isSecureContext", false);
    expect(new FuenteSerial().disponible).toBe(false);
  });

  it("abre el puerto elegido y emite las lecturas línea por línea", async () => {
    const { puerto, enviar } = puertoFalso();
    conWebSerial(vi.fn().mockResolvedValue(puerto));
    const fuente = new FuenteSerial();
    const eventos = escucharTodo(fuente);

    await fuente.conectar();
    expect(puerto.open).toHaveBeenCalledWith({ baudRate: BAUDIOS_VACCAWHO });
    enviar("VaccaWho listo\r\nCARAVANA:AB12");
    enviar("3A0015\r\n");
    await esperar();

    expect(eventos).toEqual([
      { tipo: "estado", estado: "conectando", error: undefined },
      { tipo: "estado", estado: "conectado", error: undefined },
      {
        tipo: "mensaje",
        mensaje: {
          tipo: "lectura",
          lectura: { tipo: "caravana", codigo: "AB123A0015" },
        },
      },
    ]);
  });

  it("si el usuario cierra el selector sin elegir, no pasa nada", async () => {
    conWebSerial(vi.fn().mockRejectedValue(new DOMException("", "NotFoundError")));
    const fuente = new FuenteSerial();
    const eventos = escucharTodo(fuente);
    await fuente.conectar();
    expect(eventos).toEqual([]);
  });

  it("avisa si no puede abrir el puerto", async () => {
    const { puerto } = puertoFalso();
    puerto.open.mockRejectedValue(new Error("ocupado"));
    conWebSerial(vi.fn().mockResolvedValue(puerto));
    const fuente = new FuenteSerial();
    const eventos = escucharTodo(fuente);
    await fuente.conectar();
    expect(eventos.at(-1)).toMatchObject({ tipo: "estado", estado: "error" });
  });

  it("al desconectar cierra el puerto", async () => {
    const { puerto } = puertoFalso();
    conWebSerial(vi.fn().mockResolvedValue(puerto));
    const fuente = new FuenteSerial();
    const eventos = escucharTodo(fuente);
    await fuente.conectar();
    await fuente.desconectar();
    expect(puerto.close).toHaveBeenCalled();
    expect(eventos.at(-1)).toEqual({
      tipo: "estado",
      estado: "desconectado",
      error: undefined,
    });
  });

  it("si se pierde la conexión, lo informa como error", async () => {
    const { puerto, desenchufar } = puertoFalso();
    conWebSerial(vi.fn().mockResolvedValue(puerto));
    const fuente = new FuenteSerial();
    const eventos = escucharTodo(fuente);
    await fuente.conectar();
    desenchufar();
    await esperar();
    expect(eventos.at(-1)).toEqual({
      tipo: "estado",
      estado: "error",
      error: "Se perdió la conexión con el lector.",
    });
    expect(puerto.close).toHaveBeenCalled();
  });
});
