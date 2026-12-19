import { useMemo, useState, type ChangeEvent, type FormEvent } from "react";
import {
  Button,
  Dialog,
  Drawer,
  Field,
  Input,
  Portal,
} from "@chakra-ui/react";
import {
  IconCheck,
  IconPencil,
  IconPolygon,
  IconTrash,
  IconX,
} from "@tabler/icons-react";
import { toast } from "react-toastify";
import {
  createLote,
  eliminarLote,
  updateLote,
} from "@/features/lotes/services/lotesService";
import type { LoteOption } from "@/features/lotes/types";
import {
  CATEGORIAS_ANIMAL,
  CATEGORIA_ANIMAL_LABELS,
  CATEGORIAS_POR_SEXO,
  sexoDeCategoria,
} from "@/features/animales/constants";
import { normalizeBackendDetail, useAuth } from "@/features/auth";
import { ApiError } from "@/services/httpClient";
import { LoteFormaEditor } from "@/features/lotes/components/LoteFormaEditor";
import {
  guardarGeometriaLote,
  eliminarGeometriaLote,
} from "@/features/mapa/services/mapaService";
import type { LotePotreroFeature } from "@/features/mapa/types";
import "@/features/animales/components/animales.css";
import "@/features/lotes/components/lotes-drawer.css";

type Props = {
  open: boolean;
  onClose: () => void;
  lotes: LoteOption[];
  features: LotePotreroFeature[];
  onChanged: () => void;
};

function labelsDeCategorias(categorias: string[]): string {
  return categorias
    .map((categoria) => CATEGORIA_ANIMAL_LABELS[categoria] ?? categoria)
    .join(", ");
}

export function LotesDrawer({
  open,
  onClose,
  lotes,
  features,
  onChanged,
}: Props) {
  const { user } = useAuth();

  const [nuevoNombre, setNuevoNombre] = useState("");
  const [nuevoCategorias, setNuevoCategorias] = useState<string[]>([]);
  const [nuevoPoligono, setNuevoPoligono] = useState<GeoJSON.Polygon | null>(
    null,
  );
  const [mostrarFormaNueva, setMostrarFormaNueva] = useState(false);
  const [nuevoError, setNuevoError] = useState("");
  const [isCreating, setIsCreating] = useState(false);

  const [editingId, setEditingId] = useState<number | null>(null);
  const [editingNombre, setEditingNombre] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  const [loteAEliminar, setLoteAEliminar] = useState<LoteOption | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const [loteFormaId, setLoteFormaId] = useState<number | null>(null);

  const sexoNuevo = nuevoCategorias.length > 0 ? sexoDeCategoria(nuevoCategorias[0]) : "";

  const poligonoDelLoteEnEdicion = useMemo(() => {
    if (loteFormaId === null) return null;
    return (
      features.find((f) => f.properties.id === loteFormaId)?.geometry ?? null
    );
  }, [features, loteFormaId]);

  const editorAbierto = mostrarFormaNueva || loteFormaId !== null;

  const startEditing = (lote: LoteOption) => {
    setEditingId(lote.id);
    setEditingNombre(lote.nombre);
  };

  const cancelEditing = () => {
    setEditingId(null);
    setEditingNombre("");
  };

  const toggleCategoria = (categoria: string) => {
    setNuevoError("");
    setNuevoCategorias((actuales) => {
      if (actuales.includes(categoria)) {
        return actuales.filter((c) => c !== categoria);
      }
      return [...actuales, categoria];
    });
  };

  const resetFormularioCrear = () => {
    setNuevoNombre("");
    setNuevoCategorias([]);
    setNuevoPoligono(null);
    setMostrarFormaNueva(false);
    setNuevoError("");
  };

  const handleCrear = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isCreating) return;

    if (!nuevoNombre.trim()) {
      setNuevoError("El nombre del lote es obligatorio.");
      return;
    }
    if (nuevoCategorias.length === 0) {
      setNuevoError("Elegí al menos una categoría para el lote.");
      return;
    }

    setIsCreating(true);
    try {
      const nuevoLote = await createLote({
        nombre: nuevoNombre.trim(),
        descripcion: "",
        categorias: nuevoCategorias,
        usuario_administrador_id: user?.id ?? 0,
        activo: true,
      });
      if (nuevoPoligono) {
        try {
          await guardarGeometriaLote(nuevoLote.id, { geom: nuevoPoligono });
        } catch {
          toast.error(
            "El lote se creó, pero no se pudo guardar su forma en el mapa. Probá cargarla de nuevo desde la lista.",
          );
        }
      }
      toast.success("Lote creado correctamente.");
      resetFormularioCrear();
      onChanged();
    } catch (error) {
      setNuevoError(
        error instanceof ApiError
          ? normalizeBackendDetail(error.detail)
          : "No se pudo crear el lote. Probá nuevamente.",
      );
    } finally {
      setIsCreating(false);
    }
  };

  const handleGuardarNombre = async (lote: LoteOption) => {
    const nombre = editingNombre.trim();
    if (!nombre) {
      toast.error("El nombre del lote no puede quedar vacío.");
      return;
    }
    if (nombre === lote.nombre) {
      cancelEditing();
      return;
    }

    setIsSaving(true);
    try {
      await updateLote(lote.id, { nombre });
      toast.success("Nombre del lote actualizado.");
      cancelEditing();
      onChanged();
    } catch (error) {
      toast.error(
        error instanceof ApiError
          ? normalizeBackendDetail(error.detail)
          : "No se pudo actualizar el lote.",
      );
    } finally {
      setIsSaving(false);
    }
  };

  const handleEliminar = async () => {
    if (!loteAEliminar) return;
    setIsDeleting(true);
    try {
      await eliminarLote(loteAEliminar.id);
      toast.success("Lote eliminado correctamente.");
      setLoteAEliminar(null);
      onChanged();
    } catch {
      // El backend no distingue en el body por qué falló el delete (puede
      // ser una violación de FK por animales o servicios asociados): se
      // avisa con un mensaje que cubre el caso más probable.
      toast.error(
        "No se pudo eliminar el lote. Puede tener animales o servicios asociados: reasignalos primero.",
      );
    } finally {
      setIsDeleting(false);
    }
  };

  const handleGuardarForma = async (
    lote: LoteOption,
    geom: GeoJSON.Polygon,
  ) => {
    try {
      await guardarGeometriaLote(lote.id, { geom });
      toast.success(`Forma de "${lote.nombre}" guardada.`);
      setLoteFormaId(null);
      onChanged();
    } catch (error) {
      toast.error(
        error instanceof ApiError
          ? normalizeBackendDetail(error.detail)
          : "No se pudo guardar la forma del lote.",
      );
    }
  };

  const handleQuitarForma = async (lote: LoteOption) => {
    try {
      await eliminarGeometriaLote(lote.id);
      toast.success(`Se quitó el polígono de "${lote.nombre}".`);
      setLoteFormaId(null);
      onChanged();
    } catch (error) {
      toast.error(
        error instanceof ApiError
          ? normalizeBackendDetail(error.detail)
          : "No se pudo quitar el polígono.",
      );
    }
  };

  return (
    <>
      <Drawer.Root
        open={open}
        onOpenChange={(details) => {
          if (!details.open) onClose();
        }}
        placement="end"
        size={editorAbierto ? "xl" : "md"}>
        <Portal>
          <Drawer.Backdrop className="animal-form__backdrop" />
          <Drawer.Positioner>
            <Drawer.Content className="animal-form">
              <Drawer.Header className="animal-form__header">
                <Drawer.Title>Lotes</Drawer.Title>
                <Drawer.CloseTrigger asChild>
                  <button
                    type="button"
                    className="animal-form__close"
                    aria-label="Cerrar">
                    ✕
                  </button>
                </Drawer.CloseTrigger>
              </Drawer.Header>

              <Drawer.Body className="animal-form__body">
                <form
                  onSubmit={handleCrear}
                  noValidate
                  className="lotes-drawer__crear">
                  {nuevoError && (
                    <p className="status-message error" role="alert">
                      {nuevoError}
                    </p>
                  )}

                  <Field.Root>
                    <Field.Label>Nombre del lote nuevo</Field.Label>
                    <Input
                      value={nuevoNombre}
                      onChange={(event: ChangeEvent<HTMLInputElement>) => {
                        setNuevoNombre(event.target.value);
                        setNuevoError("");
                      }}
                    />
                  </Field.Root>

                  <Field.Root>
                    <Field.Label>Categorías</Field.Label>
                    <div className="lotes-drawer__categorias">
                      {CATEGORIAS_ANIMAL.map(({ value, label }) => {
                        const activo = nuevoCategorias.includes(value);
                        const bloqueado =
                          !activo &&
                          sexoNuevo !== "" &&
                          !CATEGORIAS_POR_SEXO[sexoNuevo].includes(value);
                        return (
                          <button
                            key={value}
                            type="button"
                            className={`lotes-drawer__chip${activo ? " lotes-drawer__chip--activo" : ""}`}
                            disabled={bloqueado}
                            onClick={() => toggleCategoria(value)}>
                            {label}
                          </button>
                        );
                      })}
                    </div>
                  </Field.Root>

                  {!mostrarFormaNueva && (
                    <button
                      type="button"
                      className="lotes-drawer__link-btn"
                      onClick={() => setMostrarFormaNueva(true)}>
                      <IconPolygon size={16} stroke={1.75} />
                      {nuevoPoligono
                        ? "Editar la forma en el mapa"
                        : "Agregar su forma en el mapa (opcional)"}
                    </button>
                  )}

                  {mostrarFormaNueva && (
                    <LoteFormaEditor
                      features={features}
                      poligonoInicial={nuevoPoligono}
                      onPoligonoListo={(geom) => {
                        setNuevoPoligono(geom);
                        setMostrarFormaNueva(false);
                      }}
                      onQuitar={
                        nuevoPoligono
                          ? () => {
                              setNuevoPoligono(null);
                              setMostrarFormaNueva(false);
                            }
                          : undefined
                      }
                    />
                  )}

                  <Button
                    type="submit"
                    colorPalette="brand"
                    loading={isCreating}
                    loadingText="Creando...">
                    Crear lote
                  </Button>
                </form>

                <div className="lotes-drawer__divider" />

                {lotes.length === 0 ? (
                  <p className="status-message">Todavía no hay lotes creados.</p>
                ) : (
                  <ul className="lotes-drawer__lista">
                    {lotes.map((lote) => {
                      const isEditing = editingId === lote.id;
                      const formaAbierta = loteFormaId === lote.id;
                      const tienePoligono =
                        features.find((f) => f.properties.id === lote.id)
                          ?.geometry != null;
                      return (
                        <li key={lote.id} className="lotes-drawer__item-wrap">
                          <div className="lotes-drawer__item">
                            {isEditing ? (
                              <Input
                                size="sm"
                                autoFocus
                                value={editingNombre}
                                onChange={(event) =>
                                  setEditingNombre(event.target.value)
                                }
                                onKeyDown={(event) => {
                                  if (event.key === "Enter") {
                                    event.preventDefault();
                                    handleGuardarNombre(lote);
                                  }
                                  if (event.key === "Escape") cancelEditing();
                                }}
                              />
                            ) : (
                              <div className="lotes-drawer__item-info">
                                <span className="lotes-drawer__item-nombre">
                                  {lote.nombre}
                                </span>
                                <span className="lotes-drawer__item-categoria">
                                  {labelsDeCategorias(lote.categorias)}
                                </span>
                              </div>
                            )}

                            <div className="lotes-drawer__item-actions">
                              {isEditing ? (
                                <>
                                  <button
                                    type="button"
                                    className="lotes-drawer__icon-btn"
                                    aria-label="Guardar nombre"
                                    disabled={isSaving}
                                    onClick={() => handleGuardarNombre(lote)}>
                                    <IconCheck size={16} stroke={2} />
                                  </button>
                                  <button
                                    type="button"
                                    className="lotes-drawer__icon-btn"
                                    aria-label="Cancelar edición"
                                    disabled={isSaving}
                                    onClick={cancelEditing}>
                                    <IconX size={16} stroke={2} />
                                  </button>
                                </>
                              ) : (
                                <>
                                  <button
                                    type="button"
                                    className="lotes-drawer__icon-btn"
                                    aria-label={`Renombrar ${lote.nombre}`}
                                    onClick={() => startEditing(lote)}>
                                    <IconPencil size={16} stroke={1.75} />
                                  </button>
                                  <button
                                    type="button"
                                    className={`lotes-drawer__icon-btn${formaAbierta ? " lotes-drawer__icon-btn--activo" : ""}`}
                                    aria-label={`Editar forma de ${lote.nombre}`}
                                    onClick={() =>
                                      setLoteFormaId((actual) =>
                                        actual === lote.id ? null : lote.id,
                                      )
                                    }>
                                    <IconPolygon size={16} stroke={1.75} />
                                  </button>
                                  {tienePoligono && (
                                    <button
                                      type="button"
                                      className="lotes-drawer__icon-btn lotes-drawer__icon-btn--danger"
                                      aria-label={`Quitar polígono de ${lote.nombre}`}
                                      onClick={() => handleQuitarForma(lote)}>
                                      <IconX size={16} stroke={1.75} />
                                    </button>
                                  )}
                                  <button
                                    type="button"
                                    className="lotes-drawer__icon-btn lotes-drawer__icon-btn--danger"
                                    aria-label={`Eliminar ${lote.nombre}`}
                                    onClick={() => setLoteAEliminar(lote)}>
                                    <IconTrash size={16} stroke={1.75} />
                                  </button>
                                </>
                              )}
                            </div>
                          </div>

                          {formaAbierta && (
                            <LoteFormaEditor
                              features={features}
                              poligonoInicial={poligonoDelLoteEnEdicion}
                              onPoligonoListo={(geom) =>
                                handleGuardarForma(lote, geom)
                              }
                              onQuitar={
                                tienePoligono
                                  ? () => handleQuitarForma(lote)
                                  : undefined
                              }
                            />
                          )}
                        </li>
                      );
                    })}
                  </ul>
                )}
              </Drawer.Body>
            </Drawer.Content>
          </Drawer.Positioner>
        </Portal>
      </Drawer.Root>

      <Dialog.Root
        open={loteAEliminar !== null}
        onOpenChange={(details) => !details.open && setLoteAEliminar(null)}>
        <Portal>
          <Dialog.Backdrop className="animal-evaluacion__backdrop" />
          <Dialog.Positioner>
            <Dialog.Content>
              <Dialog.Header>
                <Dialog.Title>Eliminar lote</Dialog.Title>
              </Dialog.Header>
              <Dialog.Body>
                Se eliminará el lote "{loteAEliminar?.nombre}". Si tiene
                animales o servicios asociados, no se va a poder eliminar
                hasta que los reasignes.
              </Dialog.Body>
              <Dialog.Footer>
                <Button
                  variant="ghost"
                  onClick={() => setLoteAEliminar(null)}
                  disabled={isDeleting}>
                  Cancelar
                </Button>
                <Button
                  colorPalette="red"
                  onClick={handleEliminar}
                  loading={isDeleting}>
                  Eliminar
                </Button>
              </Dialog.Footer>
            </Dialog.Content>
          </Dialog.Positioner>
        </Portal>
      </Dialog.Root>
    </>
  );
}
