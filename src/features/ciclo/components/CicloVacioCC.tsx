import { Button } from "@chakra-ui/react";
import { IconClock, IconPlus } from "@tabler/icons-react";
import { formatDiaMes, type EstadoEtapa } from "../fechas";
import type { Etapa } from "../types";

type MomentoCC = "PRE_PARTO" | "PRE_SERVICIO";

const DESCRIPCION: Record<MomentoCC, string> = {
  PRE_SERVICIO:
    "Evaluar la condición corporal antes del servicio te muestra qué vacas llegan flacas, para decidir a tiempo destete precoz o suplementación.",
  PRE_PARTO:
    "Evaluar la condición corporal antes del parto te muestra qué vacas llegan flacas, para decidir a tiempo un plan de suplementación o un destete anticipado.",
};

const ALTURAS = [16, 28, 20, 26, 14];

/** Ilustración liviana tipo "skyline" de barras punteadas: no hay ningún
 * asset de este tipo en el repo, así que se dibuja acá, inline. El edificio
 * del medio va sólido, en el color del badge de estado (si hay uno), para
 * que la ilustración y el badge lean como una sola idea. */
function Ilustracion({ tono }: { tono?: "atrasada" | "proxima" | "ahora" }) {
  return (
    <svg
      className="ciclo-vacio-cc__ilustracion"
      width="120"
      height="40"
      viewBox="0 0 120 40"
      fill="none"
      aria-hidden="true">
      <line
        x1="0"
        y1="34"
        x2="120"
        y2="34"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeDasharray="3 4"
      />
      {ALTURAS.map((h, i) => {
        const destacado = i === 2 && tono;
        const x = 10 + i * 20;
        return (
          <rect
            key={x}
            x={x}
            y={34 - h}
            width="14"
            height={h}
            rx="2"
            className={
              destacado
                ? `ciclo-vacio-cc__ilustracion-destacado--${tono}`
                : undefined
            }
            stroke={destacado ? undefined : "currentColor"}
            strokeWidth="1.5"
            strokeDasharray={destacado ? undefined : "3 4"}
          />
        );
      })}
    </svg>
  );
}

/** Estado "todavía no cargaste nada" de una pestaña de CC (pre-parto o
 * pre-servicio): a diferencia del ProximoPaso compacto que se usa una vez que
 * ya hay sesiones, acá se explica qué es la CC de este momento y cómo se
 * carga, para alguien que todavía no lo hizo nunca. */
export function CicloVacioCC({
  momento,
  nombre,
  estado,
  etapa,
  onIniciar,
  iniciando,
}: {
  momento: MomentoCC;
  nombre: string;
  estado: EstadoEtapa;
  etapa?: Etapa;
  onIniciar: () => void;
  iniciando: boolean;
}) {
  const badge = etapa
    ? estado === "pasada"
      ? {
          label: "Atrasada",
          tono: "atrasada" as const,
          meta: `estaba planificada para el ${formatDiaMes(etapa.desde)}`,
        }
      : estado === "proxima"
        ? {
            label: "Próxima",
            tono: "proxima" as const,
            meta: `se planifica para el ${formatDiaMes(etapa.desde)}`,
          }
        : { label: "Ahora", tono: "ahora" as const, meta: "en curso" }
    : null;

  return (
    <div className="ciclo-vacio-cc">
      <Ilustracion tono={badge?.tono} />

      {badge && (
        <p
          className={`ciclo-vacio-cc__badge ciclo-vacio-cc__badge--${badge.tono}`}>
          <IconClock size={14} stroke={2} />
          <strong>{badge.label}</strong> · {badge.meta}
        </p>
      )}

      <strong className="ciclo-vacio-cc__titulo">
        Todavía no cargaste la CC {nombre}
      </strong>
      <p className="ciclo-vacio-cc__texto">{DESCRIPCION[momento]}</p>

      <Button
        size="md"
        colorPalette="brand"
        onClick={onIniciar}
        loading={iniciando}>
        <IconPlus size={18} stroke={2.25} />
        Iniciar sesión de CC
      </Button>
    </div>
  );
}
