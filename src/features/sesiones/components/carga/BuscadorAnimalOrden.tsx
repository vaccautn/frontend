import { useEffect, useRef, useState } from "react";
import { IconCornerDownLeft, IconSearch } from "@tabler/icons-react";
import { ApiError } from "@/services/httpClient";
import {
  esEidValido,
  normalizarEid,
} from "@/features/animales/utils/caravana";
import {
  getAnimales,
  getAnimalPorIdentificacion,
} from "@/features/animales/services/animalesService";
import type { Animal } from "@/features/animales/types";

const DEBOUNCE_MS = 250;
const MAX_RESULTADOS = 8;

const caravanaDe = (animal: Animal) => animal.caravana ?? `#${animal.id}`;

/** Buscador inline (no modal, a diferencia de `BuscadorAnimales`) para
 * agregar animales a la tanda en curso: misma lógica de búsqueda (caravana
 * parcial o EID exacto), pero el resultado se agrega a la lista en vez de
 * navegar a la ficha del animal. */
export function BuscadorAnimalOrden({
  onSeleccionar,
  excluirIds,
  disabled,
}: {
  onSeleccionar: (animal: Animal) => void;
  excluirIds: Set<number>;
  disabled?: boolean;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");
  const [resultados, setResultados] = useState<Animal[]>([]);
  const [buscando, setBuscando] = useState(false);
  const [resaltado, setResaltado] = useState(0);

  useEffect(() => {
    const texto = query.trim();
    if (!texto) return;
    let cancelado = false;
    const timer = window.setTimeout(() => {
      const eid = normalizarEid(texto);
      const buscar = esEidValido(eid)
        ? getAnimalPorIdentificacion(eid)
            .then((animal) => [animal])
            .catch((error) => {
              if (error instanceof ApiError && error.status === 404) return [];
              throw error;
            })
        : getAnimales({ caravana: texto, estado: "ACTIVO" }).then(
            (animales) => {
              const bajo = texto.toLowerCase();
              const empieza = (a: Animal) =>
                caravanaDe(a).toLowerCase().startsWith(bajo) ? 0 : 1;
              return [...animales]
                .sort((a, b) => empieza(a) - empieza(b))
                .slice(0, MAX_RESULTADOS);
            },
          );
      buscar
        .then((animales) => {
          if (cancelado) return;
          setResultados(animales.filter((a) => !excluirIds.has(a.id)));
          setResaltado(0);
        })
        .catch(() => {
          if (cancelado) return;
          setResultados([]);
          setResaltado(0);
        })
        .finally(() => !cancelado && setBuscando(false));
    }, DEBOUNCE_MS);
    return () => {
      cancelado = true;
      window.clearTimeout(timer);
    };
  }, [query, excluirIds]);

  const elegir = (animal: Animal) => {
    onSeleccionar(animal);
    setQuery("");
    setResultados([]);
    inputRef.current?.focus();
  };

  return (
    <div className="buscador-orden">
      <div className="buscador-orden__barra">
        <IconSearch className="buscador-orden__icono" size={17} stroke={2.25} />
        <input
          ref={inputRef}
          className="buscador-orden__input"
          placeholder="Buscar por caravana o RFID para agregar a la tanda…"
          aria-label="Buscar animal por caravana o RFID"
          role="combobox"
          aria-expanded={resultados.length > 0}
          aria-controls="buscador-orden-lista"
          disabled={disabled}
          value={query}
          onChange={(event) => {
            const valor = event.target.value;
            setQuery(valor);
            const hayTexto = valor.trim() !== "";
            setBuscando(hayTexto);
            if (!hayTexto) setResultados([]);
          }}
          onKeyDown={(event) => {
            if (event.key === "ArrowDown") {
              event.preventDefault();
              setResaltado((i) => Math.min(i + 1, resultados.length - 1));
            } else if (event.key === "ArrowUp") {
              event.preventDefault();
              setResaltado((i) => Math.max(i - 1, 0));
            } else if (event.key === "Enter") {
              const animal = resultados[resaltado];
              if (animal) elegir(animal);
            }
          }}
        />
      </div>
      {query.trim() !== "" && (
        <div id="buscador-orden-lista" className="buscador-orden__lista" role="listbox">
          {resultados.length === 0 ? (
            <div className="buscador-orden__vacio">
              {buscando ? "Buscando…" : "No hay animales activos con esa caravana o RFID."}
            </div>
          ) : (
            resultados.map((animal, i) => (
              <div
                key={animal.id}
                role="option"
                aria-selected={i === resaltado}
                className="buscador-orden__item"
                data-highlighted={i === resaltado || undefined}
                onMouseEnter={() => setResaltado(i)}
                onClick={() => elegir(animal)}
              >
                <span className="buscador-orden__caravana">{caravanaDe(animal)}</span>
                <span className="buscador-orden__meta">{animal.raza}</span>
                <IconCornerDownLeft size={15} stroke={1.75} />
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
