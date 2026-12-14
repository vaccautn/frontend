import { Button } from "@chakra-ui/react";
import { IconAlertTriangle, IconCalendarEvent, IconX } from "@tabler/icons-react";
import { useNavigate } from "react-router-dom";
import { formatDiaMes } from "../fechas";
import { rutaDefinirServicio, type AvisoServicio as Aviso } from "../types";
import "../ciclo.css";

function cuando(dias: number) {
  if (dias === 0) return "hoy";
  if (dias === 1) return "mañana";
  return `en ${dias} días`;
}

function textoAviso(aviso: Aviso) {
  if (aviso.nivel === "URGENTE") {
    return {
      titulo: "Falta definir el servicio",
      detalle: `Tenía que empezar el ${formatDiaMes(aviso.fecha_inicio_servicio)}. Elegí qué lotes van: el servicio arranca el día que lo definas.`,
    };
  }
  return {
    titulo: `El servicio empieza ${cuando(aviso.dias)}`,
    detalle: `Elegí qué lotes de vientres y de toros van al servicio del ${formatDiaMes(aviso.fecha_inicio_servicio)}. Entran los animales que estén en esos lotes cuando arranque.`,
  };
}

type Props = {
  aviso: Aviso;
  /** "banda": aviso global arriba del contenido. "tarjeta": dentro de una pantalla. */
  variante?: "banda" | "tarjeta";
  onCerrar?: () => void;
};

/** Aviso para definir qué lotes van al servicio. Sube de tono con la
 * urgencia: tarea (ocre suave), advertencia (ocre) y urgente (rojo). */
export function AvisoServicio({ aviso, variante = "tarjeta", onCerrar }: Props) {
  const navigate = useNavigate();
  const { titulo, detalle } = textoAviso(aviso);
  const Icono = aviso.nivel === "URGENTE" ? IconAlertTriangle : IconCalendarEvent;
  return (
    <div
      className={`aviso-servicio aviso-servicio--${variante} aviso-servicio--${aviso.nivel.toLowerCase()}`}
      role={aviso.nivel === "URGENTE" ? "alert" : "status"}>
      <span className="aviso-servicio__icono" aria-hidden>
        <Icono size={20} stroke={1.75} />
      </span>
      <div className="aviso-servicio__texto">
        <strong>{titulo}</strong>
        <span>{detalle}</span>
      </div>
      <Button
        size="sm"
        colorPalette={aviso.nivel === "URGENTE" ? "red" : "brand"}
        onClick={() =>
          navigate(
            rutaDefinirServicio(
              aviso.ciclo_id,
              aviso.fecha_inicio_sugerida,
              aviso.fecha_fin_sugerida,
            ),
          )
        }>
        Definir servicio
      </Button>
      {onCerrar && (
        <button
          type="button"
          className="aviso-servicio__cerrar"
          aria-label="Ocultar hasta mañana"
          title="Ocultar hasta mañana"
          onClick={onCerrar}>
          <IconX size={16} stroke={2} />
        </button>
      )}
    </div>
  );
}
