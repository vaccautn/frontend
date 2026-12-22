import { useMemo, type KeyboardEvent } from "react";
import { IconButton } from "@chakra-ui/react";
import { IconPencil, IconPlant2 } from "@tabler/icons-react";
import {
  colorPorCultivo,
  labelPorCultivo,
} from "@/features/mapa/utils/cultivoColor";
import { useColoresCultivo } from "@/features/mapa/hooks/useColoresCultivo";
import type {
  CultivoLoteDetalle,
  LotePotreroPropiedades,
} from "@/features/mapa/types";

export type PlantacionAEditar = {
  loteId: number;
  loteNombre: string;
  planting: CultivoLoteDetalle;
};

type Props = {
  lotes: LotePotreroPropiedades[];
  onSeleccionarLote: (loteId: number) => void;
  /** Click en la tarjeta del grupo (fuera de un potrero puntual): centra el
   * mapa en todos sus potreros a la vez. */
  onSeleccionarGrupo: (loteIds: number[]) => void;
  /** Lápiz de una fila: abre el modal rico (tipo, hectáreas, fechas). */
  onEditarPlantacion: (detalle: PlantacionAEditar) => void;
};

type FilaPotrero = {
  lote: LotePotreroPropiedades;
  planting?: CultivoLoteDetalle;
};

type GrupoCultivo = {
  cultivo: string | undefined;
  hectareas: number;
  filas: FilaPotrero[];
};

function agruparPorCultivo(lotes: LotePotreroPropiedades[]): GrupoCultivo[] {
  const grupos = new Map<string | undefined, GrupoCultivo>();
  for (const lote of lotes) {
    const planting = lote.cultivo ?? undefined;
    const clave = planting?.tipo_cultivo;
    const grupo = grupos.get(clave) ?? { cultivo: clave, hectareas: 0, filas: [] };
    grupo.hectareas += planting?.hectareas ?? (planting ? (lote.superficie_ha ?? 0) : 0);
    grupo.filas.push({ lote, planting });
    grupos.set(clave, grupo);
  }
  return [...grupos.values()].sort((a, b) => b.hectareas - a.hectareas);
}

function formatearHa(valor: number | null): string {
  if (valor === null) return "—";
  return `${valor.toFixed(valor % 1 === 0 ? 0 : 1)} ha`;
}

/** Lista agrupada por cultivo (tarjeta con color, hectáreas totales y
 * potreros) — reemplaza al detalle de un potrero puntual mientras no haya
 * ninguno seleccionado en el mapa de Cultivos. Cada fila de potrero muestra
 * sus propias hectáreas plantadas y, al pasar el mouse, el lápiz que abre el
 * modal rico (tipo/hectáreas/fechas) de esa plantación puntual. */
export function RodeoPanelCultivoLista({
  lotes,
  onSeleccionarLote,
  onSeleccionarGrupo,
  onEditarPlantacion,
}: Props) {
  const grupos = useMemo(() => agruparPorCultivo(lotes), [lotes]);
  const { colores } = useColoresCultivo();

  const handleGrupoKeyDown = (
    event: KeyboardEvent<HTMLLIElement>,
    loteIds: number[],
  ) => {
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
          <p>
            Delimitá un potrero en la tab Potreros para poder asignarle un
            cultivo.
          </p>
        </div>
      ) : (
        <ul className="rodeo-panel__cultivo-lista">
          {grupos.map((grupo) => {
            const loteIds = grupo.filas.map((fila) => fila.lote.id);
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
                    style={{
                      backgroundColor: colorPorCultivo(grupo.cultivo, colores),
                    }}
                  />
                  <span className="rodeo-panel__cultivo-grupo-nombre">
                    {labelPorCultivo(grupo.cultivo)}
                  </span>
                  <span className="rodeo-panel__cultivo-grupo-meta">
                    {formatearHa(grupo.hectareas)} · {grupo.filas.length}{" "}
                    {grupo.filas.length === 1 ? "potrero" : "potreros"}
                  </span>
                </div>
                <ul className="rodeo-panel__cultivo-potreros">
                  {grupo.filas.map(({ lote, planting }) => (
                    <li
                      key={lote.id}
                      className="rodeo-panel__cultivo-potrero-row">
                      <button
                        type="button"
                        className="rodeo-panel__cultivo-potrero-link"
                        onClick={(event) => {
                          event.stopPropagation();
                          onSeleccionarLote(lote.id);
                        }}>
                        {lote.nombre}
                      </button>

                      {planting && (
                        <IconButton
                          size="2xs"
                          variant="ghost"
                          className="rodeo-panel__cultivo-potrero-editar"
                          aria-label={`Editar cultivo de ${lote.nombre}`}
                          title="Editar cultivo"
                          onClick={(event) => {
                            event.stopPropagation();
                            onEditarPlantacion({
                              loteId: lote.id,
                              loteNombre: lote.nombre,
                              planting,
                            });
                          }}>
                          <IconPencil size={14} stroke={1.75} />
                        </IconButton>
                      )}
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
