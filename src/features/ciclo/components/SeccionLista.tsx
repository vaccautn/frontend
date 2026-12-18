import type { ReactNode } from "react";

export type FiltroLista<T extends string> = { valor: T; label: string; cuenta: number };

/** Última sección de cada etapa: el título con la cantidad, los filtros y la
 * tabla. Mismo aspecto que Vientres en Servicio y tacto. */
export function SeccionLista<T extends string>({
  id,
  titulo,
  cantidad,
  derecha,
  filtros,
  filtro,
  onFiltro,
  children,
}: {
  id: string;
  titulo: string;
  cantidad: number;
  derecha?: ReactNode;
  filtros?: FiltroLista<T>[];
  filtro?: T;
  onFiltro?: (valor: T) => void;
  children: ReactNode;
}) {
  return (
    <section className="vientres" aria-labelledby={id}>
      <div className="vientres__barra">
        <h2 id={id}>
          {titulo} <span>· {cantidad}</span>
        </h2>
        {derecha}
      </div>
      {filtros && (
        <div className="vientres__filtros" role="group" aria-label={`Filtrar ${titulo.toLowerCase()}`}>
          {filtros.map(({ valor, label, cuenta }) => (
            <button
              key={valor}
              type="button"
              aria-pressed={filtro === valor}
              className={`vientres__filtro${filtro === valor ? " vientres__filtro--activo" : ""}`}
              onClick={() => onFiltro?.(valor)}>
              {label} <span>{cuenta}</span>
            </button>
          ))}
        </div>
      )}
      {children}
    </section>
  );
}
