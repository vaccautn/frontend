import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import {
  Button,
  Dialog,
  Field,
  Menu,
  Portal,
  Skeleton,
  Spinner,
  Textarea,
} from "@chakra-ui/react";
import {
  IconChevronDown,
  IconPlus,
  IconTrash,
  IconX,
} from "@tabler/icons-react";
import { toast } from "react-toastify";
import { normalizeBackendDetail } from "@/features/auth";
import {
  eliminarImagenEvaluacion,
  getImagenesEvaluacion,
  subirImagenesEvaluacion,
} from "@/features/animales/services/animalesService";
import type {
  EvaluacionCC,
  EvidenciaImagenRead,
  UpdateEvaluacionCCSesionPayload,
} from "@/features/animales/types";
import { getAnimalRfidLabel } from "@/features/animales/utils/animalRfid";
import {
  ACCEPT_IMAGEN,
  getImagenUploadErrorMessage,
  validarImagenes,
} from "@/features/animales/utils/imagenUploadErrors";
import { formatEventDateTime } from "@/utils/localDateTime";
import { ApiError } from "@/services/httpClient";
import { formatCC, rangoEscalaCC, VALORES_CC } from "@/features/configuracion/escalaCC";

type EditarEvaluacionDialogProps = {
  evaluacion: EvaluacionCC;
  onClose: () => void;
  onSubmit: (payload: UpdateEvaluacionCCSesionPayload) => Promise<boolean>;
  onDelete?: (evaluacion: EvaluacionCC) => void;
};


export function EditarEvaluacionDialog({
  evaluacion,
  onClose,
  onSubmit,
  onDelete,
}: EditarEvaluacionDialogProps) {
  const animalRfid = getAnimalRfidLabel(evaluacion.animal_rfid);
  const [valorCc, setValorCc] = useState<number | null>(evaluacion.valor_cc);
  const [observaciones, setObservaciones] = useState(evaluacion.observaciones);
  const [formError, setFormError] = useState("");
  const [pending, setPending] = useState(false);

  const [imagenes, setImagenes] = useState<EvidenciaImagenRead[]>([]);
  const [imagenesLoading, setImagenesLoading] = useState(true);
  const [imagenesError, setImagenesError] = useState("");
  const [isUploading, setIsUploading] = useState(false);
  const [confirmDeleteImage, setConfirmDeleteImage] =
    useState<EvidenciaImagenRead | null>(null);
  const [isDeletingImage, setIsDeletingImage] = useState(false);
  const [fullscreenImage, setFullscreenImage] =
    useState<EvidenciaImagenRead | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [imagenesEvaluacionId, setImagenesEvaluacionId] = useState(evaluacion.id);
  if (imagenesEvaluacionId !== evaluacion.id) {
    setImagenesEvaluacionId(evaluacion.id);
    setImagenes([]);
    setImagenesLoading(true);
    setImagenesError("");
  }

  useEffect(() => {
    let isMounted = true;

    getImagenesEvaluacion(evaluacion.id)
      .then((data) => {
        if (isMounted) setImagenes(data);
      })
      .catch(() => {
        if (isMounted)
          setImagenesError(
            "No pudimos cargar las imágenes de esta evaluación.",
          );
      })
      .finally(() => {
        if (isMounted) setImagenesLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, [evaluacion.id]);

  useEffect(() => {
    if (!fullscreenImage) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setFullscreenImage(null);
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [fullscreenImage]);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (pending) return;

    setFormError("");
    setPending(true);
    try {
      const refreshed = await onSubmit({
        ...(valorCc !== null ? { valor_cc: valorCc } : {}),
        observaciones,
      });
      if (!refreshed) return;
      toast.success("Evaluación actualizada correctamente.");
      onClose();
    } catch (error) {
      setFormError(
        error instanceof ApiError
          ? normalizeBackendDetail(error.detail)
          : "No se pudo actualizar la evaluación. Probá nuevamente.",
      );
    } finally {
      setPending(false);
    }
  };

  const handleAddImageClick = () => fileInputRef.current?.click();

  const handleFileInputChange = async (
    event: ChangeEvent<HTMLInputElement>,
  ) => {
    const files = Array.from(event.target.files ?? []);
    event.target.value = "";
    if (files.length === 0) return;
    const errorFormato = validarImagenes(files);
    if (errorFormato) {
      toast.error(errorFormato);
      return;
    }

    setIsUploading(true);
    try {
      const nuevas = await subirImagenesEvaluacion(evaluacion.id, files);
      setImagenes((current) => [...current, ...nuevas]);
      toast.success(
        nuevas.length > 1
          ? "Imágenes subidas correctamente."
          : "Imagen subida correctamente.",
      );
    } catch (error) {
      toast.error(getImagenUploadErrorMessage(error, files.length));
    } finally {
      setIsUploading(false);
    }
  };

  const handleDeleteImageConfirmed = async () => {
    if (!confirmDeleteImage) return;
    const imagen = confirmDeleteImage;
    setIsDeletingImage(true);
    try {
      await eliminarImagenEvaluacion(imagen.id);
      setImagenes((current) => current.filter((item) => item.id !== imagen.id));
      setConfirmDeleteImage(null);
    } catch (error) {
      toast.error(
        error instanceof ApiError
          ? (normalizeBackendDetail(error.detail) ??
              "No pudimos eliminar la imagen.")
          : "No pudimos eliminar la imagen.",
      );
    } finally {
      setIsDeletingImage(false);
    }
  };

  return (
    <>
      <Dialog.Root
        open
        onOpenChange={(details) => !details.open && !pending && onClose()}>
        <Portal>
          <Dialog.Backdrop className="animal-evaluacion__backdrop" />
          <Dialog.Positioner>
            <Dialog.Content className="animal-evaluacion__dialog">
              <Dialog.Header className="animal-evaluacion__header">
                <div>
                  <Dialog.Title>Editar evaluación</Dialog.Title>
                  <p>
                    RFID: {animalRfid} · Evaluada el{" "}
                    {formatEventDateTime(evaluacion.fecha)}
                  </p>
                </div>
                <Dialog.CloseTrigger asChild>
                  <button
                    type="button"
                    className="animal-form__close"
                    aria-label="Cerrar edición"
                    disabled={pending}>
                    ✕
                  </button>
                </Dialog.CloseTrigger>
              </Dialog.Header>

              <Dialog.Body className="animal-evaluacion__body">
                {formError && (
                  <p className="status-message error" role="alert">
                    {formError}
                  </p>
                )}

                <form
                  id="sesion-edit-form"
                  onSubmit={handleSubmit}
                  noValidate
                  className="animal-form__fields">
                  <Field.Root required>
                    <Field.Label>Condición corporal</Field.Label>
                    <Menu.Root>
                      <Menu.Trigger asChild>
                        <button
                          type="button"
                          className="animal-evaluacion__valor-trigger"
                          disabled={pending}
                          aria-label="Seleccionar valor de CC">
                          <span>{valorCc === null ? "Sin CC (pendiente)" : formatCC(valorCc)}</span>
                          <IconChevronDown
                            className="animal-evaluacion__valor-caret"
                            size={16}
                            stroke={1.5}
                          />
                        </button>
                      </Menu.Trigger>
                      <Portal>
                        <Menu.Positioner>
                          <Menu.Content className="animal-evaluacion__valor-menu">
                            <Menu.RadioItemGroup
                              value={String(valorCc ?? "")}
                              onValueChange={(details) =>
                                setValorCc(Number(details.value))
                              }>
                              {VALORES_CC.map((opcion) => (
                                <Menu.RadioItem
                                  key={opcion}
                                  value={String(opcion)}>
                                  {formatCC(opcion)}
                                </Menu.RadioItem>
                              ))}
                            </Menu.RadioItemGroup>
                          </Menu.Content>
                        </Menu.Positioner>
                      </Portal>
                    </Menu.Root>
                    <Field.HelperText>Escala de {rangoEscalaCC()}.</Field.HelperText>
                  </Field.Root>

                  <Field.Root>
                    <Field.Label>Observaciones</Field.Label>
                    <Textarea
                      value={observaciones}
                      onChange={(event) => setObservaciones(event.target.value)}
                      rows={3}
                      disabled={pending}
                      placeholder="Agregá una observación si hace falta."
                    />
                  </Field.Root>

                  <Field.Root>
                    <Field.Label>Imágenes</Field.Label>
                    {imagenesLoading && (
                      <div className="animal-imagenes__grid" role="status" aria-busy="true">
                        <span className="sr-only">Cargando imágenes…</span>
                        {[0, 1, 2].map((i) => (
                          <Skeleton key={i} boxSize="68px" borderRadius="var(--radius-sm)" />
                        ))}
                      </div>
                    )}
                    {!imagenesLoading && imagenesError && (
                      <p className="status-message error" role="alert">
                        {imagenesError}
                      </p>
                    )}
                    {!imagenesLoading && !imagenesError && (
                      <div className="animal-imagenes__grid">
                        {imagenes.map((imagen) => (
                          <div
                            key={imagen.id}
                            className="animal-imagenes__thumb-wrap">
                            <button
                              type="button"
                              className="animal-imagenes__thumb"
                              aria-label="Ver imagen en pantalla completa"
                              onClick={() => setFullscreenImage(imagen)}>
                              <img
                                src={imagen.url}
                                alt="Evidencia visual de la evaluación"
                              />
                            </button>
                            <button
                              type="button"
                              className="animal-imagenes__thumb-delete"
                              aria-label="Eliminar imagen"
                              onClick={() => setConfirmDeleteImage(imagen)}>
                              <IconX size={12} stroke={2} />
                            </button>
                          </div>
                        ))}
                        <button
                          type="button"
                          className="animal-imagenes__add-thumb"
                          aria-label="Agregar imagen"
                          onClick={handleAddImageClick}
                          disabled={isUploading}>
                          {isUploading ? (
                            <Spinner size="xs" />
                          ) : (
                            <IconPlus size={20} stroke={1.75} />
                          )}
                        </button>
                      </div>
                    )}
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept={ACCEPT_IMAGEN}
                      multiple
                      hidden
                      onChange={handleFileInputChange}
                    />
                  </Field.Root>
                </form>
              </Dialog.Body>

              <Dialog.Footer className="animal-evaluacion__footer animal-evaluacion__footer--split">
                {onDelete ? (
                  <Button
                    variant="ghost"
                    colorPalette="red"
                    onClick={() => onDelete(evaluacion)}
                    disabled={pending}>
                    <IconTrash size={16} stroke={1.5} />
                    Eliminar
                  </Button>
                ) : (
                  <span />
                )}
                <div className="animal-evaluacion__footer-actions">
                  <Button variant="ghost" onClick={onClose} disabled={pending}>
                    Cancelar
                  </Button>
                  <Button
                    colorPalette="brand"
                    type="submit"
                    form="sesion-edit-form"
                    loading={pending}
                    disabled={pending}>
                    Guardar cambios
                  </Button>
                </div>
              </Dialog.Footer>
            </Dialog.Content>
          </Dialog.Positioner>
        </Portal>
      </Dialog.Root>

      {fullscreenImage && (
        <Portal>
          <div
            className="animal-imagenes__lightbox"
            onClick={() => setFullscreenImage(null)}>
            <button
              type="button"
              className="animal-imagenes__lightbox-close"
              aria-label="Cerrar"
              onClick={(event) => {
                event.stopPropagation();
                setFullscreenImage(null);
              }}>
              <IconX size={20} stroke={1.75} />
            </button>
            <img
              src={fullscreenImage.url}
              alt="Evidencia visual de la evaluación en pantalla completa"
              onClick={(event) => event.stopPropagation()}
            />
          </div>
        </Portal>
      )}

      <Dialog.Root
        open={!!confirmDeleteImage}
        onOpenChange={(details) => {
          if (!details.open) setConfirmDeleteImage(null);
        }}>
        <Portal>
          <Dialog.Backdrop className="animal-evaluacion__backdrop" />
          <Dialog.Positioner>
            <Dialog.Content className="animal-imagenes__confirm-dialog">
              <div className="animal-imagenes__confirm-body">
                <p>¿Estás seguro de que querés eliminar esta imagen?</p>
                <div className="animal-imagenes__confirm-actions">
                  <button
                    type="button"
                    className="animal-imagenes__confirm-cancel"
                    onClick={() => setConfirmDeleteImage(null)}
                    disabled={isDeletingImage}>
                    Cancelar
                  </button>
                  <button
                    type="button"
                    className="animal-imagenes__confirm-delete"
                    onClick={handleDeleteImageConfirmed}
                    disabled={isDeletingImage}>
                    {isDeletingImage ? <Spinner size="xs" /> : "Eliminar"}
                  </button>
                </div>
              </div>
            </Dialog.Content>
          </Dialog.Positioner>
        </Portal>
      </Dialog.Root>
    </>
  );
}
