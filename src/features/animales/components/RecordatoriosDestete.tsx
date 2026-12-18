import { Button } from "@chakra-ui/react";
import { IconArrowRight } from "@tabler/icons-react";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { getJson } from "@/services/httpClient";
import { getAccessToken } from "@/features/auth";
import { formatDiaMes, relativoA } from "@/features/ciclo/fechas";
import "./recordatoriosDestete.css";

type Recordatorio = {
  id: number;
  animal_id: number;
  caravana: string | null;
  tipo: "DESTETE_PRECOZ" | "DESTETE_TEMPORARIO" | null;
  vencimiento: string;
};

const TIPO: Record<string, string> = {
  DESTETE_PRECOZ: "Destete precoz",
  DESTETE_TEMPORARIO: "Destete temporario",
};

const VISIBLES = 5;

/** Vacas destetadas por recomendación a las que toca volver a medir la CC.
 * El backend las saca de la lista cuando se carga una evaluación nueva. */
export function RecordatoriosDestete() {
  const [items, setItems] = useState<Recordatorio[]>([]);
  const [error, setError] = useState("");
  const [todas, setTodas] = useState(false);

  useEffect(() => {
    let cancel = false;
    getJson<Recordatorio[]>("/recordatorios", getAccessToken())
      .then((data) => !cancel && setItems(data))
      .catch(
        () =>
          !cancel &&
          setError("No se pudieron cargar los seguimientos de destete."),
      );
    return () => {
      cancel = true;
    };
  }, []);

  if (!items.length && !error) return null;

  const d = new Date();
  const hoy = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  const vencidas = items.filter((r) => r.vencimiento.slice(0, 10) < hoy);
  const mostradas = todas ? items : items.slice(0, VISIBLES);

  return (
    <section className="inicio__seccion" aria-labelledby="inicio-seguimientos">
      <div className="inicio__seccion-header">
        <div>
          <h2 id="inicio-seguimientos">Vacas para reevaluar</h2>
          <p className="inicio__seccion-meta">
            {items.length === 1
              ? "1 vaca destetada"
              : `${items.length} vacas destetadas`}{" "}
            por recomendación
            {vencidas.length > 0 && (
              <>
                {" · "}
                <strong className="seguimientos__vencidas">
                  {vencidas.length === 1
                    ? "1 vencida"
                    : `${vencidas.length} vencidas`}
                </strong>
              </>
            )}
            . Se completan solas al cargarles una nueva evaluación de CC.
          </p>
        </div>
      </div>

      {error && <p className="status-message error">{error}</p>}

      {items.length > 0 && (
        <ul className="seguimientos">
          {mostradas.map((r) => {
            const vencida = r.vencimiento.slice(0, 10) < hoy;
            return (
              <li key={r.id} className="seguimientos__fila">
                <strong className="seguimientos__caravana">
                  {r.caravana ?? `Animal ${r.animal_id}`}
                </strong>
                {r.tipo && (
                  <span className="seguimientos__tipo">{TIPO[r.tipo]}</span>
                )}
                <span
                  className={`seguimientos__cuando${vencida ? " seguimientos__cuando--vencida" : ""}`}
                >
                  {vencida ? "Venció" : "Vence"}{" "}
                  {relativoA(r.vencimiento, hoy)} ·{" "}
                  {formatDiaMes(r.vencimiento)}
                </span>
                <Link
                  className="seguimientos__ver"
                  to={`/rodeo/${r.animal_id}`}
                  aria-label={`Ver animal ${r.caravana ?? r.animal_id}`}
                >
                  Ver animal
                  <IconArrowRight size={14} stroke={1.75} />
                </Link>
              </li>
            );
          })}
        </ul>
      )}

      {items.length > VISIBLES && (
        <Button
          alignSelf="flex-start"
          colorPalette="brand"
          variant="ghost"
          size="sm"
          onClick={() => setTodas((v) => !v)}
        >
          {todas ? "Ver menos" : `Ver las ${items.length}`}
        </Button>
      )}
    </section>
  );
}
