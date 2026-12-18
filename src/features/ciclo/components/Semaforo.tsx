import type { NivelCC } from "@/features/animales/utils/ccColor";
import { NIVELES } from "../indicadores";

/** Barra fina, sin texto, con la parte crítica, en atención y normal. Las
 * cantidades van en el texto de al lado; el title las repite al pasar. */
export function BarraSemaforo({ conteo }: { conteo: Record<NivelCC, number> }) {
  const total = conteo.critico + conteo.atencion + conteo.normal;
  const resumen = NIVELES.map(({ nivel, plural }) => `${conteo[nivel]} ${plural}`).join(", ");
  return (
    <span className="semaforo-barra" role="img" aria-label={resumen} title={resumen}>
      {total > 0 &&
        NIVELES.filter(({ nivel }) => conteo[nivel] > 0).map(({ nivel }) => (
          <span key={nivel} className={`semaforo-barra__parte semaforo-barra__parte--${nivel}`} style={{ flexGrow: conteo[nivel] }} />
        ))}
    </span>
  );
}
