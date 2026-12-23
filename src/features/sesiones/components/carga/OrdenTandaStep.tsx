import { useEffect, useRef, useState } from "react";
import { Button, Skeleton } from "@chakra-ui/react";
import { toast } from "react-toastify";
import { IconDeviceUsb, IconPlus, IconX } from "@tabler/icons-react";
import { ApiError } from "@/services/httpClient";
import { normalizeBackendDetail } from "@/features/auth";
import { getAnimal } from "@/features/animales/services/animalesService";
import type { Animal, EntradasSesionRead } from "@/features/animales/types";
import { formatCC } from "@/features/configuracion/escalaCC";
import { BuscadorAnimalOrden } from "./BuscadorAnimalOrden";

const caravanaDe = (animal: Animal) => animal.caravana ?? `#${animal.id}`;

export function OrdenTandaStep({
  sesionAbierta,
  entradasSesion,
  animalesPorId,
  onAnimalResuelto,
  onAgregar,
  onQuitar,
  onEditarAnimal,
  onContinuar,
  puedeContinuar,
}: {
  sesionAbierta: boolean;
  entradasSesion: EntradasSesionRead;
  animalesPorId: Map<number, Animal>;
  onAnimalResuelto: (animal: Animal) => void;
  onAgregar: (animal: Animal) => Promise<void>;
  onQuitar: (evaluacionId: number) => Promise<void>;
  onEditarAnimal: (animal: Animal) => void;
  onContinuar: () => void;
  puedeContinuar: boolean;
}) {
  const [agregando, setAgregando] = useState(false);
  const [quitandoId, setQuitandoId] = useState<number | null>(null);
  const pedidosEnVuelo = useRef<Set<number>>(new Set());

  const activas = entradasSesion.items.filter(
    (item) => item.estado !== "ANULADA",
  );

  // Si se vuelve a esta tanda después de recargar la página, `entradasSesion`
  // ya trae animal_id pero no el `Animal` completo: lo resuelve en segundo
  // plano para poder mostrar la caravana en vez de "#id".
  useEffect(() => {
    const faltantes = entradasSesion.items
      .filter((item) => item.estado !== "ANULADA")
      .map((item) => item.animal_id)
      .filter(
        (id) => !animalesPorId.has(id) && !pedidosEnVuelo.current.has(id),
      );
    faltantes.forEach((id) => {
      pedidosEnVuelo.current.add(id);
      getAnimal(id)
        .then(onAnimalResuelto)
        .catch(() => {})
        .finally(() => pedidosEnVuelo.current.delete(id));
    });
  }, [entradasSesion, animalesPorId, onAnimalResuelto]);

  const agregar = async (animal: Animal) => {
    setAgregando(true);
    try {
      onAnimalResuelto(animal);
      await onAgregar(animal);
    } catch (error) {
      toast.error(
        error instanceof ApiError
          ? normalizeBackendDetail(error.detail)
          : "No se pudo agregar el animal a la tanda.",
      );
    } finally {
      setAgregando(false);
    }
  };

  const quitar = async (evaluacionId: number) => {
    setQuitandoId(evaluacionId);
    try {
      await onQuitar(evaluacionId);
    } catch (error) {
      toast.error(
        error instanceof ApiError
          ? normalizeBackendDetail(error.detail)
          : "No se pudo quitar el animal de la tanda.",
      );
    } finally {
      setQuitandoId(null);
    }
  };

  return (
    <div className="orden-tanda">
      <div className="orden-tanda__encabezado">
        <div>
          <h2>Registrá el orden de esta tanda</h2>
          <p className="orden-tanda__ayuda">
            Agregá los animales en el mismo orden en que van a pasar por la
            manga. El video se asocia a cada uno por ese orden.
          </p>
        </div>
        <button
          type="button"
          className="orden-tanda__vaccahub"
          disabled={!sesionAbierta}
          aria-disabled="true"
          title="Conectar VaccaHub (próximamente)"
          onClick={() =>
            toast.info(
              "La conexión con VaccaHub todavía no está disponible. Usá la búsqueda manual.",
            )
          }>
          <IconDeviceUsb size={18} stroke={1.75} />
          Conectar VaccaHub (próximamente)
        </button>
      </div>

      <BuscadorAnimalOrden
        onSeleccionar={(animal) => void agregar(animal)}
        excluirIds={new Set(activas.map((item) => item.animal_id))}
        disabled={!sesionAbierta || agregando}
      />

      {activas.length === 0 ? (
        <p className="orden-tanda__vacio">
          Todavía no agregaste ningún animal a esta tanda.
        </p>
      ) : (
        <ol className="orden-tanda__lista">
          {activas.map((item) => {
            const animal = animalesPorId.get(item.animal_id);
            return (
              <li key={item.id} className="orden-tanda__fila">
                <span className="orden-tanda__posicion">
                  #{item.orden_entrada}
                </span>
                <button
                  type="button"
                  className="orden-tanda__animal"
                  onClick={() => animal && onEditarAnimal(animal)}
                  disabled={!animal}>
                  <span className="orden-tanda__caravana">
                    {animal ? caravanaDe(animal) : `#${item.animal_id}`}
                  </span>
                  <span className="orden-tanda__detalle">
                    {animal?.raza ?? (
                      <>
                        <span className="sr-only">Cargando…</span>
                        <Skeleton as="span" height="1em" width="3rem" display="inline-block" />
                      </>
                    )}
                    {item.valor_cc != null
                      ? ` · CC ${formatCC(item.valor_cc)}`
                      : ""}
                  </span>
                </button>
                <button
                  type="button"
                  className="orden-tanda__quitar"
                  aria-label={`Quitar ${animal ? caravanaDe(animal) : `#${item.animal_id}`} de la tanda`}
                  onClick={() => void quitar(item.id)}
                  disabled={quitandoId === item.id || !sesionAbierta}>
                  <IconX size={16} stroke={1.75} />
                </button>
              </li>
            );
          })}
        </ol>
      )}

      <div className="orden-tanda__continuar">
        <Button
          colorPalette="brand"
          onClick={onContinuar}
          disabled={!puedeContinuar}>
          <IconPlus size={18} stroke={2.25} />
          Continuar a video
        </Button>
        {!puedeContinuar && activas.length > 0 && (
          <span className="orden-tanda__nota">
            Hay ingresos sin orden verificable; volvé a cargar la sesión.
          </span>
        )}
      </div>
    </div>
  );
}
