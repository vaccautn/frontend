import { useEffect, useState } from "react";
import { getEstadoHembra } from "../reproduccionService";
import { ESTADO_CRIA_LABELS, textoReproductivo } from "../textos";
import type { EstadoHembra as Estado } from "../types";
import "../reproduccion.css";

/** Los dos atributos independientes de una hembra, debajo de la caravana:
 * estado reproductivo ("Preñada · cuerpo · FPP 12 sept") y de cría. */
export function EstadoHembra({ animalId, revision }: { animalId: number; revision: number }) {
  const [estado, setEstado] = useState<Estado | null>(null);

  useEffect(() => {
    let activo = true;
    getEstadoHembra(animalId)
      .then((e) => activo && setEstado(e))
      .catch(() => activo && setEstado(null)); // Sin estado la ficha se ve igual.
    return () => {
      activo = false;
    };
  }, [animalId, revision]);

  if (!estado || (!estado.reproductivo && !estado.cria)) return null;
  const r = estado.reproductivo;
  return (
    <ul className="estado-hembra" aria-label="Estado de la hembra">
      {r && (
        <li className={`estado-hembra__item${r.vencida ? " estado-hembra__item--aviso" : ""}`}>
          <span>Reproductivo</span>
          <strong>{textoReproductivo(r)}</strong>
          {r.vencida && <em>Parto pendiente o posible pérdida</em>}
        </li>
      )}
      {estado.cria && (
        <li className="estado-hembra__item">
          <span>Cría</span>
          <strong>{ESTADO_CRIA_LABELS[estado.cria]}</strong>
        </li>
      )}
    </ul>
  );
}
