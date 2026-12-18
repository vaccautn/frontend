import { Button } from "@chakra-ui/react";
import { IconPlus } from "@tabler/icons-react";
import { useEffect, useState } from "react";
import { getJson } from "@/services/httpClient";
import { getAccessToken } from "@/features/auth";
import { formatDiaMes, relativoA } from "@/features/ciclo/fechas";
import { formatCC } from "@/features/configuracion/escalaCC";
import { CCRapida } from "./CCRapida";
import "./reevaluacionCC.css";

type Seguimiento = {
  tipo: "DESTETE_PRECOZ" | "DESTETE_TEMPORARIO" | null;
  cc_origen: number | null;
  fecha_evaluacion: string | null;
  aplicado_en: string;
  vencimiento: string;
};

const MEDIDA: Record<string, string> = {
  DESTETE_PRECOZ: "Destete precoz",
  DESTETE_TEMPORARIO: "Destete temporario",
};

function hoyLocal(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

/** Nueva CC desde la ficha, con el porqué: si la vaca tiene un destete por
 * una CC baja, cuenta cuándo fue y que toca volver a medirla para ver si se
 * recuperó; si no, muestra la última CC como referencia. */
export function ReevaluacionCC({
  animalId,
  caravana,
  ultima,
  revision,
  guardando,
  onElegir,
  onDetallada,
}: {
  animalId: number;
  caravana: string;
  ultima: { valor_cc: number; fecha: string } | null;
  /** Cambia después de guardar una CC, para volver a pedir el seguimiento. */
  revision: number;
  guardando: boolean;
  onElegir: (valor: number) => void;
  onDetallada: () => void;
}) {
  const [seguimiento, setSeguimiento] = useState<Seguimiento | null>(null);

  useEffect(() => {
    let cancel = false;
    getJson<Seguimiento[]>(
      `/recordatorios?animal_id=${animalId}`,
      getAccessToken(),
    )
      .then((data) => !cancel && setSeguimiento(data[0] ?? null))
      .catch(() => !cancel && setSeguimiento(null));
    return () => {
      cancel = true;
    };
  }, [animalId, revision]);

  const hoy = hoyLocal();
  const vencida = seguimiento
    ? seguimiento.vencimiento.slice(0, 10) < hoy
    : false;

  return (
    <section
      className={`reevaluacion-cc${seguimiento ? " reevaluacion-cc--seguimiento" : ""}${vencida ? " reevaluacion-cc--vencida" : ""}`}
      aria-labelledby="reevaluacion-cc-titulo"
    >
      <div className="reevaluacion-cc__texto">
        <span id="reevaluacion-cc-titulo" className="reevaluacion-cc__titulo">
          {seguimiento ? "Reevaluar CC" : "Nueva CC"}
          {seguimiento && (
            <span className="reevaluacion-cc__vence">
              {vencida ? "venció" : "vence"}{" "}
              {relativoA(seguimiento.vencimiento, hoy)}
            </span>
          )}
        </span>
        <p>
          {seguimiento ? (
            <>
              {MEDIDA[seguimiento.tipo ?? ""] ?? "Destete"}
              {seguimiento.cc_origen !== null &&
                seguimiento.fecha_evaluacion && (
                  <>
                    {" "}
                    por <strong>
                      CC {formatCC(seguimiento.cc_origen)}
                    </strong>{" "}
                    del {formatDiaMes(seguimiento.fecha_evaluacion)}
                  </>
                )}
            </>
          ) : ultima ? (
            <>
              Última: <strong>CC {formatCC(ultima.valor_cc)}</strong> del{" "}
              {formatDiaMes(ultima.fecha)}
            </>
          ) : (
            "Sin evaluaciones todavía"
          )}
        </p>
      </div>
      <div className="reevaluacion-cc__acciones">
        <CCRapida
          caravana={caravana}
          etiqueta="CC de hoy"
          deshabilitada={guardando}
          onElegir={onElegir}
        />
        <Button
          colorPalette="brand"
          variant="plain"
          size="sm"
          paddingInline="0"
          onClick={onDetallada}
        >
          <IconPlus size={16} stroke={1.75} />
          Con foto u observación
        </Button>
      </div>
    </section>
  );
}
