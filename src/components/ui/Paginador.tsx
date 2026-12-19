import { IconButton } from "@chakra-ui/react";
import { IconChevronLeft, IconChevronRight } from "@tabler/icons-react";
import "./paginador.css";

type Props = {
  pagina: number;
  total: number;
  tamano?: number;
  onChange: (pagina: number) => void;
};

/** Botones de página con elipsis: siempre la primera y la última, más una
 * ventana de una página antes y después de la actual. */
function paginasVisibles(actual: number, totalPaginas: number): (number | "…")[] {
  const delta = 1;
  const inicio = Math.max(2, actual - delta);
  const fin = Math.min(totalPaginas - 1, actual + delta);

  const paginas: (number | "…")[] = [1];
  if (inicio > 2) paginas.push("…");
  for (let p = inicio; p <= fin; p++) paginas.push(p);
  if (fin < totalPaginas - 1) paginas.push("…");
  if (totalPaginas > 1) paginas.push(totalPaginas);
  return paginas;
}

export function Paginador({ pagina, total, tamano = 50, onChange }: Props) {
  const totalPaginas = Math.max(1, Math.ceil(total / tamano));
  // Con una sola página los botones no hacen nada: no se muestra.
  if (totalPaginas === 1 && pagina === 0) return null;

  const paginaActual = pagina + 1;
  const desde = pagina * tamano + 1;
  const hasta = Math.min(paginaActual * tamano, total);

  return (
    <nav className="paginador" aria-label="Paginación">
      <span className="paginador__resumen" role="status">
        Mostrando {desde} a {hasta} de {total} resultados
      </span>
      <div className="paginador__paginas">
        <IconButton
          className="paginador__flecha"
          aria-label="Página anterior"
          variant="ghost"
          size="sm"
          disabled={pagina <= 0}
          onClick={() => onChange(pagina - 1)}>
          <IconChevronLeft size={18} stroke={2} />
        </IconButton>
        {paginasVisibles(paginaActual, totalPaginas).map((item, indice) =>
          item === "…" ? (
            <span key={`puntos-${indice}`} className="paginador__puntos" aria-hidden="true">
              …
            </span>
          ) : (
            <button
              key={item}
              type="button"
              className={`paginador__pagina${item === paginaActual ? " paginador__pagina--activa" : ""}`}
              aria-label={`Página ${item}`}
              aria-current={item === paginaActual ? "page" : undefined}
              onClick={() => onChange(item - 1)}>
              {item}
            </button>
          ),
        )}
        <IconButton
          className="paginador__flecha"
          aria-label="Página siguiente"
          variant="ghost"
          size="sm"
          disabled={paginaActual >= totalPaginas}
          onClick={() => onChange(pagina + 1)}>
          <IconChevronRight size={18} stroke={2} />
        </IconButton>
      </div>
    </nav>
  );
}
