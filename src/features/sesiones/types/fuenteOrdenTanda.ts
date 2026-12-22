/**
 * Arquitectura calcada de `src/features/lector/fuentes.ts` (`FuenteLecturas`):
 * de dónde viene el orden de una tanda — hoy, carga manual por búsqueda; a
 * futuro, el VaccaHub (USB primero, Bluetooth después). El resto de la
 * pantalla de carga no sabe cuál es la fuente activa.
 *
 * Para quien conecte el VaccaHub real más adelante:
 *  1. Implementar esta interfaz (puede extender/reusar `FuenteBase` de
 *     `features/lector/fuentes.ts` si el transporte es el mismo Web Serial,
 *     o escribir una clase nueva si es otro protocolo).
 *  2. Instanciar la fuente real DENTRO de `OrdenTandaStep` (conexión local a
 *     ese componente) — NO reusar el `LectorProvider` global: ese provider
 *     navega a la ficha del animal en cada lectura, que es el comportamiento
 *     incorrecto acá (acá cada lectura tiene que llamar a
 *     `registrarEntradaSesion` para esta tanda, no navegar a ningún lado).
 *  3. Reemplazar el botón "Conectar VaccaHub (próximamente)" de
 *     `OrdenTandaStep.tsx` por uno que llame a `fuente.conectar()`, y en
 *     `fuente.escuchar(...)` resolver la caravana/EID leído (misma idea que
 *     `resolverLectura.ts`) y agregarlo a la tanda igual que hace la
 *     búsqueda manual.
 *
 * Ninguna implementación real está registrada todavía — el dispositivo no
 * se puede probar en este entorno.
 */
export type EventoFuenteOrden =
  | { tipo: "lectura"; caravanaOEid: string }
  | { tipo: "error"; motivo: string }
  | {
      tipo: "estado";
      estado: "desconectado" | "conectando" | "conectado" | "error";
      error?: string;
    };

export interface FuenteOrdenTanda {
  readonly disponible: boolean;
  readonly motivoNoDisponible?: string;
  conectar(): Promise<void>;
  desconectar(): Promise<void>;
  escuchar(oyente: (evento: EventoFuenteOrden) => void): () => void;
}
