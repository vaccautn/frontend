import { useEffect, useRef, useState, type ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import { Dialog, IconButton, Portal } from "@chakra-ui/react";
import {
  IconCornerDownLeft,
  IconGenderFemale,
  IconGenderMale,
  IconSearch,
  IconX,
} from "@tabler/icons-react";
import { getLotes } from "@/features/lotes/services/lotesService";
import { useAlResolverLectura } from "@/features/lector";
import { ApiError } from "@/services/httpClient";
import { esEidValido, normalizarEid } from "../utils/caravana";
import { getAnimales, getAnimalPorIdentificacion } from "../services/animalesService";
import { CATEGORIA_ANIMAL_LABELS } from "../constants";
import type { Animal } from "../types";
import { Contexto } from "./buscadorAnimalesContexto";
import "./buscador-animales.css";

const DEBOUNCE_MS = 250;
const MAX_RESULTADOS = 8;

const caravanaDe = (animal: Animal) => animal.caravana ?? `#${animal.id}`;

/** Busca animales por caravana o por RFID (igual que el lector: 15 dígitos
 * exactos). Un único modal, centrado y con estilo "paleta de comandos", que
 * cualquier disparador puede abrir con `useBuscadorAnimales`. Elegir un
 * resultado abre el detalle del animal. */
export function BuscadorAnimalesProvider({ children }: { children: ReactNode }) {
  const navigate = useNavigate();
  const inputRef = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [resultados, setResultados] = useState<Animal[]>([]);
  const [buscando, setBuscando] = useState(false);
  const [resaltado, setResaltado] = useState(0);
  const [nombreLote, setNombreLote] = useState<Map<number, string>>(new Map());

  useEffect(() => {
    getLotes()
      .then((lotes) => setNombreLote(new Map(lotes.map((l) => [l.id, l.nombre]))))
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!open) return;
    const id = requestAnimationFrame(() => inputRef.current?.focus());
    return () => cancelAnimationFrame(id);
  }, [open]);

  // El lector (RFID/VaccaWho) navega directo a la ficha del animal apenas lee
  // un tag, sin pasar por acá: si el modal estaba abierto, lo cerramos al
  // resolverse la lectura para que el resultado del escaneo quede a la vista.
  useAlResolverLectura(() => {
    setOpen(false);
    setQuery("");
    setResultados([]);
  });

  useEffect(() => {
    const texto = query.trim();
    if (!texto) return;
    let cancelado = false;
    const timer = window.setTimeout(() => {
      const eid = normalizarEid(texto);
      // Un EID se busca exacto (igual que el lector al leer un tag); una
      // caravana admite coincidencia parcial mientras se escribe.
      const buscar = esEidValido(eid)
        ? getAnimalPorIdentificacion(eid)
            .then((animal) => [animal])
            .catch((error) => {
              if (error instanceof ApiError && error.status === 404) return [];
              throw error;
            })
        : getAnimales({ caravana: texto }).then((animales) => {
            const bajo = texto.toLowerCase();
            const empieza = (a: Animal) =>
              caravanaDe(a).toLowerCase().startsWith(bajo) ? 0 : 1;
            return [...animales]
              .sort((a, b) => empieza(a) - empieza(b))
              .slice(0, MAX_RESULTADOS);
          });
      buscar
        .then((animales) => {
          if (cancelado) return;
          setResultados(animales);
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
  }, [query]);

  const cerrar = () => {
    setOpen(false);
    setQuery("");
    setResultados([]);
  };

  const seleccionar = (animal: Animal) => {
    cerrar();
    navigate(`/animal/${animal.id}`);
  };

  return (
    <Contexto.Provider value={{ abrir: () => setOpen(true) }}>
      {children}
      <Dialog.Root
        open={open}
        onOpenChange={({ open: siguiente }) => (siguiente ? setOpen(true) : cerrar())}
        placement="center"
      >
        <Portal>
          <Dialog.Backdrop className="buscador-modal__backdrop" />
          <Dialog.Positioner>
            <Dialog.Content className="buscador-modal">
              <div className="buscador-modal__barra">
                <IconSearch className="buscador-modal__icono" size={19} stroke={2.25} />
                <input
                  ref={inputRef}
                  className="buscador-modal__input"
                  placeholder="Buscar por caravana o RFID…"
                  aria-label="Buscar animales por caravana o RFID"
                  role="combobox"
                  aria-expanded={resultados.length > 0}
                  aria-controls="buscador-modal-lista"
                  value={query}
                  onChange={(event) => {
                    const valor = event.target.value;
                    setQuery(valor);
                    const hayTexto = valor.trim() !== "";
                    setBuscando(hayTexto);
                    if (!hayTexto) {
                      setResultados([]);
                      setResaltado(0);
                    }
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
                      if (animal) seleccionar(animal);
                    }
                  }}
                />
                <Dialog.CloseTrigger asChild>
                  <IconButton
                    className="buscador-modal__cerrar"
                    aria-label="Cerrar buscador"
                    variant="ghost"
                    size="sm"
                  >
                    <IconX size={18} />
                  </IconButton>
                </Dialog.CloseTrigger>
              </div>
              <div
                id="buscador-modal-lista"
                className="buscador-modal__lista"
                role="listbox"
              >
                {resultados.length === 0 ? (
                  <div className="buscador-animales__vacio">
                    {!query.trim()
                      ? "Escribí una caravana o pasá el RFID."
                      : buscando
                        ? "Buscando…"
                        : "No hay animales con esa caravana o RFID."}
                  </div>
                ) : (
                  resultados.map((animal, i) => {
                    const lote =
                      animal.lote_id !== null ? nombreLote.get(animal.lote_id) : null;
                    const hembra = animal.sexo === "HEMBRA";
                    return (
                      <div
                        key={animal.id}
                        role="option"
                        aria-selected={i === resaltado}
                        className="buscador-animales__item"
                        data-highlighted={i === resaltado || undefined}
                        onMouseEnter={() => setResaltado(i)}
                        onClick={() => seleccionar(animal)}
                      >
                        <span
                          className="buscador-animales__avatar"
                          data-sexo={hembra ? "hembra" : "macho"}
                        >
                          {hembra ? (
                            <IconGenderFemale size={16} stroke={2} />
                          ) : (
                            <IconGenderMale size={16} stroke={2} />
                          )}
                        </span>
                        <span className="buscador-animales__texto">
                          <span className="buscador-animales__caravana">
                            {caravanaDe(animal)}
                          </span>
                          <span className="buscador-animales__meta">
                            {CATEGORIA_ANIMAL_LABELS[animal.categoria] ?? animal.categoria}
                            {lote ? ` · ${lote}` : ""}
                          </span>
                        </span>
                        <IconCornerDownLeft
                          className="buscador-animales__enter"
                          size={16}
                          stroke={1.75}
                        />
                      </div>
                    );
                  })
                )}
              </div>
              <div className="buscador-animales__pie" aria-hidden="true">
                <span>
                  <kbd>↑</kbd>
                  <kbd>↓</kbd> navegar
                </span>
                <span>
                  <kbd>↵</kbd> abrir
                </span>
                <span>
                  <kbd>esc</kbd> cerrar
                </span>
              </div>
            </Dialog.Content>
          </Dialog.Positioner>
        </Portal>
      </Dialog.Root>
    </Contexto.Provider>
  );
}
