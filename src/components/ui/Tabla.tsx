import type { KeyboardEvent, ReactNode } from "react";
import { Skeleton, Table } from "@chakra-ui/react";
import "./tabla.css";

const FILAS_SKELETON = 5;

export type ColumnaTabla<T> = {
  key: string;
  header: ReactNode;
  render: (item: T) => ReactNode;
  className?: string;
};

export type SeleccionTabla<T> = {
  seleccionados: ReadonlySet<number>;
  /** Ids que se pueden tildar — define "seleccionar todos" y el indeterminado del header. */
  seleccionables: ReadonlySet<number>;
  obtenerId: (item: T) => number;
  onSeleccionar: (id: number) => void;
  onSeleccionarTodos?: (ids: number[]) => void;
};

type Props<T> = {
  columnas: ColumnaTabla<T>[];
  filas: T[];
  obtenerKey: (item: T) => string | number;
  /** Si viene, la fila es clickeable y accesible por teclado (Enter/Espacio). */
  onFilaClick?: (item: T) => void;
  ariaLabelFila?: (item: T) => string;
  /** Clase extra por fila (p. ej. para atenuar una fila sin dejar de usar la tabla compartida). */
  filaClassName?: (item: T) => string | undefined;
  loading?: boolean;
  error?: string;
  mensajeVacio?: string;
  seleccion?: SeleccionTabla<T>;
};

/** Tabla genérica: estructura, accesibilidad de fila y estados de carga/error/
 * vacío para listar cualquier dato en filas y columnas. El contenido de cada
 * celda lo define quien la usa vía `columnas[].render`; la selección por
 * checkbox es opcional (prop `seleccion`). Basada en la que tenía
 * AnimalesTabla.tsx, ahora compartida (ver ese archivo para un ejemplo de uso
 * con selección + fila clickeable). */
export function Tabla<T>({
  columnas,
  filas,
  obtenerKey,
  onFilaClick,
  ariaLabelFila,
  loading = false,
  error = "",
  mensajeVacio = "No se encontraron resultados.",
  seleccion,
  filaClassName,
}: Props<T>) {
  const handleRowKeyDown = (event: KeyboardEvent<HTMLTableRowElement>, item: T) => {
    if (!onFilaClick) return;
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      onFilaClick(item);
    }
  };

  if (error) return <p className="status-message error">{error}</p>;

  // Con datos previos, la tabla queda visible (atenuada) mientras recarga:
  // reemplazarla por el aviso achicaba la página y se perdía el scroll.
  if (loading && filas.length === 0) {
    return (
      <div className="tabla__wrapper" aria-busy="true" role="status">
        <span className="sr-only">Cargando…</span>
        <Table.Root className="tabla">
          <Table.Header>
            <Table.Row>
              {seleccion && <Table.ColumnHeader className="tabla__check-col" />}
              {columnas.map((columna) => (
                <Table.ColumnHeader key={columna.key} className={columna.className}>
                  {columna.header}
                </Table.ColumnHeader>
              ))}
            </Table.Row>
          </Table.Header>
          <Table.Body>
            {Array.from({ length: FILAS_SKELETON }, (_, i) => (
              <Table.Row key={i}>
                {seleccion && <Table.Cell className="tabla__check-col" />}
                {columnas.map((columna) => (
                  <Table.Cell key={columna.key} className={columna.className}>
                    <Skeleton height="1rem" />
                  </Table.Cell>
                ))}
              </Table.Row>
            ))}
          </Table.Body>
        </Table.Root>
      </div>
    );
  }

  const seleccionablesArray = seleccion ? Array.from(seleccion.seleccionables) : [];
  const cantidadSeleccionada = seleccion
    ? seleccionablesArray.filter((id) => seleccion.seleccionados.has(id)).length
    : 0;
  const todosSeleccionados =
    seleccion !== undefined &&
    seleccionablesArray.length > 0 &&
    cantidadSeleccionada === seleccionablesArray.length;

  return (
    <div
      className={`tabla__wrapper${loading ? " tabla__wrapper--cargando" : ""}`}
      aria-busy={loading}>
      <Table.Root className="tabla" interactive={Boolean(onFilaClick)}>
        <Table.Header>
          <Table.Row>
            {seleccion && (
              <Table.ColumnHeader className="tabla__check-col">
                {seleccion.onSeleccionarTodos && (
                  <input
                    type="checkbox"
                    className="vacca-checkbox"
                    aria-label={todosSeleccionados ? "Deseleccionar todos" : "Seleccionar todos"}
                    title={todosSeleccionados ? "Deseleccionar todos" : "Seleccionar todos"}
                    checked={todosSeleccionados}
                    ref={(el) => {
                      if (el) el.indeterminate = cantidadSeleccionada > 0 && !todosSeleccionados;
                    }}
                    disabled={seleccionablesArray.length === 0}
                    onChange={() =>
                      seleccion.onSeleccionarTodos!(todosSeleccionados ? [] : seleccionablesArray)
                    }
                  />
                )}
              </Table.ColumnHeader>
            )}
            {columnas.map((columna) => (
              <Table.ColumnHeader key={columna.key} className={columna.className}>
                {columna.header}
              </Table.ColumnHeader>
            ))}
          </Table.Row>
        </Table.Header>
        <Table.Body>
          {filas.length === 0 ? (
            <Table.Row>
              <Table.Cell colSpan={columnas.length + (seleccion ? 1 : 0)}>{mensajeVacio}</Table.Cell>
            </Table.Row>
          ) : (
            filas.map((item) => {
              const id = seleccion?.obtenerId(item);
              const extra = filaClassName?.(item);
              return (
                <Table.Row
                  key={obtenerKey(item)}
                  className={`tabla__row${onFilaClick ? " tabla__row--clickeable" : ""}${extra ? ` ${extra}` : ""}`}
                  tabIndex={onFilaClick ? 0 : undefined}
                  role={onFilaClick ? "button" : undefined}
                  aria-label={ariaLabelFila?.(item)}
                  onClick={onFilaClick ? () => onFilaClick(item) : undefined}
                  onKeyDown={onFilaClick ? (event) => handleRowKeyDown(event, item) : undefined}>
                  {seleccion && id !== undefined && (
                    <Table.Cell
                      className="tabla__check-col"
                      onClick={(event) => event.stopPropagation()}
                      onKeyDown={(event) => event.stopPropagation()}>
                      <input
                        type="checkbox"
                        className="vacca-checkbox"
                        aria-label={`Seleccionar ${obtenerKey(item)}`}
                        checked={seleccion.seleccionados.has(id)}
                        onChange={() => seleccion.onSeleccionar(id)}
                        disabled={!seleccion.seleccionables.has(id)}
                      />
                    </Table.Cell>
                  )}
                  {columnas.map((columna) => (
                    <Table.Cell key={columna.key} className={columna.className}>
                      {columna.render(item)}
                    </Table.Cell>
                  ))}
                </Table.Row>
              );
            })
          )}
        </Table.Body>
      </Table.Root>
    </div>
  );
}
