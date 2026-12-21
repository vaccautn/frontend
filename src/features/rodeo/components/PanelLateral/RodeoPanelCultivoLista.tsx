import { useMemo, type KeyboardEvent } from "react";
import { IconPlant2 } from "@tabler/icons-react";
import { colorPorCultivo, labelPorCultivo } from "@/features/mapa/utils/cultivoColor";
import type { LotePotreroPropiedades } from "@/features/mapa/types";

type Props = {
  lotes: LotePotreroPropiedades[];
  onSeleccionarLote: (loteId: number) => void;
  /** Click en la tarjeta del grupo (fuera de un potrero puntual): centra el
   * mapa en todos sus potreros a la vez. */
  onSeleccionarGrupo: (loteIds: number[]) => void;
};

type GrupoCultivo = {
  cultivo: string | undefined;
  hectareas: number;
  lotes: LotePotreroPropiedades[];
};

function agruparPorCultivo(lotes: LotePotreroPropiedades[]): GrupoCultivo[] {
  const grupos = new Map<string | undefined, GrupoCultivo>();
  for (const lote of lotes) {
    const cultivos = lote.cultivos.length > 0 ? lote.cultivos : [undefined];
    for (const cultivo of cultivos) {
      const grupo = grupos.get(cultivo) ?? { cultivo, hectareas: 0, lotes: [] };
      grupo.hectareas += lote.superficie_ha ?? 0;
      grupo.lotes.push(lote);
      grupos.set(cultivo, grupo);
    }
  }
  return [...grupos.values()].sort((a, b) => b.hectareas - a.hectareas);
}

function formatearHa(valor: number): string {
  return `${valor.toFixed(valor % 1 === 0 ? 0 : 1)} ha`;
}

/** Lista agrupada por cultivo (nombre, color, hectáreas totales y potreros)
 * — reemplaza al detalle de un potrero puntual mientras no haya ninguno
 * seleccionado en el mapa de Cultivos. */
export function RodeoPanelCultivoLista({
  lotes,
  onSeleccionarLote,
  onSeleccionarGrupo,
}: Props) {
  const grupos = useMemo(() => agruparPorCultivo(lotes), [lotes]);

  const handleGrupoKeyDown = (event: KeyboardEvent<HTMLLIElement>, loteIds: number[]) => {
    if (event.key !== "Enter" && event.key !== " ") return;
    event.preventDefault();
    onSeleccionarGrupo(loteIds);
  };

  return (
    <div className="rodeo-panel__cultivos">
      <div className="rodeo-panel__titulo">
        <h2>Selecciona los cultivos</h2>
      </div>

      {grupos.length === 0 ? (
        <div className="rodeo-panel__vacio">
          <IconPlant2 size={32} stroke={1.5} />
          <h3>Todavía no hay potreros</h3>
          <p>Delimitá un potrero en la tab Potreros para poder asignarle un cultivo.</p>
        </div>
      ) : (
        <ul className="rodeo-panel__cultivo-lista">
          {grupos.map((grupo) => {
            const loteIds = grupo.lotes.map((lote) => lote.id);
            return (
              <li
                key={grupo.cultivo ?? "SIN_CULTIVO"}
                className="rodeo-panel__cultivo-grupo rodeo-panel__cultivo-grupo--clickeable"
                role="button"
                tabIndex={0}
                onClick={() => onSeleccionarGrupo(loteIds)}
                onKeyDown={(event) => handleGrupoKeyDown(event, loteIds)}>
                <div className="rodeo-panel__cultivo-grupo-header">
                  <span
                    className="rodeo-panel__cultivo-color"
                    style={{ backgroundColor: colorPorCultivo(grupo.cultivo) }}
                  />
                  <span className="rodeo-panel__cultivo-grupo-nombre">
                    {labelPorCultivo(grupo.cultivo)}
                  </span>
                  <span className="rodeo-panel__cultivo-grupo-meta">
                    {formatearHa(grupo.hectareas)} · {grupo.lotes.length}{" "}
                    {grupo.lotes.length === 1 ? "potrero" : "potreros"}
                  </span>
                </div>
                <ul className="rodeo-panel__cultivo-potreros">
                  {grupo.lotes.map((lote) => (
                    <li key={lote.id}>
                      <button
                        type="button"
                        className="rodeo-panel__cultivo-potrero-link"
                        onClick={(event) => {
                          event.stopPropagation();
                          onSeleccionarLote(lote.id);
                        }}>
                        {lote.nombre}
                      </button>
                    </li>
                  ))}
                </ul>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
