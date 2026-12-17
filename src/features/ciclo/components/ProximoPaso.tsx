import type { ReactNode } from "react";

export type TonoPaso = "tarea" | "ok" | "neutro";

const CHIP: Record<TonoPaso, string> = {
  tarea: "ciclo-etapa__chip--tarea",
  ok: "ciclo-etapa__chip--actual",
  neutro: "ciclo-etapa__chip--pasada",
};

/** Primera tarjeta de cada etapa: qué toca hacer y el botón para hacerlo. Lo
 * que se carga desde ahí (un parto, el tacto) se abre adentro, debajo. */
export function ProximoPaso({
  chip,
  tono,
  titulo,
  detalle,
  acciones,
  children,
}: {
  chip: string;
  tono: TonoPaso;
  titulo: string;
  detalle?: ReactNode;
  acciones?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <div className={`ciclo-paso ciclo-paso--${tono}`}>
      <span className={`ciclo-etapa__chip ${CHIP[tono]}`}>{chip}</span>
      <div className="ciclo-paso__texto">
        <strong>{titulo}</strong>
        {detalle && <span>{detalle}</span>}
      </div>
      {acciones && <div className="ciclo-barra__acciones">{acciones}</div>}
      {children && <div className="ciclo-paso__cuerpo">{children}</div>}
    </div>
  );
}
