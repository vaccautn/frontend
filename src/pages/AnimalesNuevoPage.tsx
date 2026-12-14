import { errorCaravana, errorEid, normalizarCaravana, normalizarEid } from "@/features/animales/utils/caravana";
import { useEffect, useState, type ChangeEvent, type FormEvent } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
  Button,
  Drawer,
  Field,
  Input,
  Portal,
  Textarea,
} from "@chakra-ui/react";
import { IconArrowNarrowLeft, IconPlus } from "@tabler/icons-react";
import { registerAnimal } from "@/features/animales/services/animalesService";
import { getLotes, createLote } from "@/features/lotes/services/lotesService";
import { ApiError } from "@/services/httpClient";
import {
  initialRodeoNuevoValues,
  validateRodeoNuevoForm,
  type RodeoNuevoFieldErrors,
  type RodeoNuevoValues,
} from "@/features/animales/utils/animalesValidation";
import { normalizeBackendDetail, useAuth } from "@/features/auth";
import {
  CATEGORIAS_ANIMAL,
  RAZAS,
  SEXOS,
  sexoDeCategoria,
} from "@/features/animales/constants";
import type { LoteOption } from "@/features/lotes/types";
import { SelectOpciones } from "@/components/SelectOpciones";
import { toast } from "react-toastify";
import { FechaInput } from "@/components/FechaInput";
import {
  lecturaDeNavegacion,
  useCambiosSinGuardar,
  type Lectura,
} from "@/features/lector";

/** Con una lectura del VaccaWho, el formulario arranca con lo leído (la
 * caravana o el EID) en su campo, que no se puede editar. */
function valoresIniciales(lectura: Lectura | null): RodeoNuevoValues {
  return lectura
    ? { ...initialRodeoNuevoValues, [lectura.tipo]: lectura.codigo }
    : initialRodeoNuevoValues;
}

function FormularioAlta({ lectura }: { lectura: Lectura | null }) {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [open, setOpen] = useState(true);
  const [iniciales] = useState(() => valoresIniciales(lectura));
  const [values, setValues] = useState<RodeoNuevoValues>(iniciales);
  const [errors, setErrors] = useState<RodeoNuevoFieldErrors>({});
  const [formError, setFormError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [lotes, setLotes] = useState<LoteOption[]>([]);
  const [lotesLoading, setLotesLoading] = useState(true);
  const [lotesError, setLotesError] = useState("");

  const [isCreatingLote, setIsCreatingLote] = useState(false);
  const [nuevoLoteNombre, setNuevoLoteNombre] = useState("");
  const [nuevoLoteDescripcion, setNuevoLoteDescripcion] = useState("");
  const [nuevoLoteCategoria, setNuevoLoteCategoria] = useState("");
  const [nuevoLoteError, setNuevoLoteError] = useState("");

  const leida = (campo: keyof RodeoNuevoValues) => lectura?.tipo === campo;

  const hayCambios =
    open &&
    ((Object.keys(values) as (keyof RodeoNuevoValues)[]).some(
      (campo) => values[campo] !== iniciales[campo],
    ) ||
      !!nuevoLoteNombre.trim() ||
      !!nuevoLoteDescripcion.trim() ||
      !!nuevoLoteCategoria);
  useCambiosSinGuardar(hayCambios);

  useEffect(() => {
    getLotes()
      .then((data) => {
        const activos = data.filter((lote) => lote.activo);
        setLotes(activos);
        if (activos.length === 0) setIsCreatingLote(true);
      })
      .catch(() =>
        setLotesError("No se pudieron cargar los lotes disponibles."),
      )
      .finally(() => setLotesLoading(false));
  }, []);

  const close = (refresh = false) => {
    setOpen(false);
    setTimeout(() => navigate("/rodeo", { state: { refresh } }), 250);
  };

  const setField = (field: keyof RodeoNuevoValues, value: string) => {
    if (field === "caravana") value = normalizarCaravana(value);
    setValues((current) => ({ ...current, [field]: value }));
    const error =
      field === "caravana" && value
        ? errorCaravana(value)
        : field === "eid"
          ? errorEid(value)
          : null;
    setErrors((current) => ({ ...current, [field]: error ?? undefined }));
    setFormError("");
  };

  const updateField =
    (field: keyof RodeoNuevoValues) =>
    (event: ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
      setField(field, event.target.value);

  // El sexo no se elige: se deduce de la categoría.
  const sexo = SEXOS.find((s) => s.value === sexoDeCategoria(values.categoria));

  const toggleCreatingLote = () => {
    setIsCreatingLote((current) => !current);
    setNuevoLoteError("");
    setErrors((current) => ({ ...current, lote_id: undefined }));
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isSubmitting) return;

    setNuevoLoteError("");

    const nextErrors = validateRodeoNuevoForm(values);
    if (isCreatingLote) {
      delete nextErrors.lote_id;
    }
    setErrors(nextErrors);

    if (isCreatingLote && !nuevoLoteNombre.trim()) {
      setNuevoLoteError("El nombre del lote es obligatorio.");
      return;
    }
    if (isCreatingLote && !nuevoLoteCategoria) {
      setNuevoLoteError("La categoría del lote es obligatoria.");
      return;
    }
    if (Object.keys(nextErrors).length > 0) return;

    setIsSubmitting(true);
    try {
      let loteId: number;
      let creoLote = false;

      if (isCreatingLote) {
        const nuevoLote = await createLote({
          nombre: nuevoLoteNombre.trim(),
          descripcion: nuevoLoteDescripcion.trim(),
          categoria: nuevoLoteCategoria,
          usuario_administrador_id: user?.id ?? 0,
          activo: true,
        });
        loteId = nuevoLote.id;
        creoLote = true;

        // El lote ya quedó creado en el backend: si el registro del animal
        // falla más abajo (p. ej. caravana duplicada) y el usuario reintenta
        // desde el mismo drawer, hay que reusar este lote en vez de crear
        // uno nuevo en cada intento.
        setLotes((current) => [...current, nuevoLote]);
        setValues((current) => ({ ...current, lote_id: String(nuevoLote.id) }));
        setIsCreatingLote(false);
      } else {
        loteId = Number(values.lote_id);
      }

      await registerAnimal({
        caravana: normalizarCaravana(values.caravana),
        ...(normalizarEid(values.eid) ? { eid: normalizarEid(values.eid) } : {}),
        ...(values.raza ? { raza: values.raza } : {}),
        ...(values.categoria ? { categoria: values.categoria } : {}),
        ...(values.fecha_nacimiento
          ? { fecha_nacimiento: values.fecha_nacimiento }
          : {}),
        lote_id: loteId,
      });

      toast.success(
        creoLote
          ? "Lote y animal registrados correctamente."
          : "Animal registrado correctamente.",
      );
      close(true);
    } catch (error) {
      if (error instanceof ApiError) {
        setFormError(
          normalizeBackendDetail(error.detail) ??
            "Error al registrar el animal.",
        );
      } else {
        setFormError("No se pudo registrar el animal. Probá nuevamente.");
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Drawer.Root
      open={open}
      onOpenChange={(details) => {
        if (!details.open) close();
      }}
      placement="end"
      size="md"
    >
      <Portal>
        <Drawer.Backdrop className="animal-form__backdrop" />
        <Drawer.Positioner>
          <Drawer.Content className="animal-form">
            <Drawer.Header className="animal-form__header">
              <Drawer.Title>Registrar animal</Drawer.Title>
              <Drawer.CloseTrigger asChild>
                <button
                  type="button"
                  className="animal-form__close"
                  aria-label="Cerrar"
                >
                  ✕
                </button>
              </Drawer.CloseTrigger>
            </Drawer.Header>

            <Drawer.Body className="animal-form__body">
              {formError && (
                <p className="status-message error" role="alert">
                  {formError}
                </p>
              )}

              <form
                id="animal-nuevo-form"
                onSubmit={handleSubmit}
                noValidate
                className="animal-form__fields"
              >
                <Field.Root invalid={!!errors.caravana}>
                  <Field.Label>Caravana</Field.Label>
                  <Input
                    maxLength={20} value={values.caravana}
                    onChange={updateField("caravana")}
                    placeholder="AB123 A001 5"
                    readOnly={leida("caravana")}
                  />
                  <Field.HelperText>
                    {leida("caravana")
                      ? "Leída con el lector: no está en tu rodeo."
                      : "Caravana visual: CUIG, número del animal y dígito verificador."}
                  </Field.HelperText>
                  <Field.ErrorText>{errors.caravana}</Field.ErrorText>
                </Field.Root>

                <Field.Root invalid={!!errors.eid}>
                  <Field.Label>EID (opcional)</Field.Label>
                  <Input
                    maxLength={21}
                    inputMode="numeric"
                    value={values.eid}
                    onChange={updateField("eid")}
                    placeholder="032 000 123456789"
                    readOnly={leida("eid")}
                  />
                  <Field.HelperText>
                    {leida("eid")
                      ? "Leído con el lector: no está en tu rodeo. Completá la caravana visual."
                      : "Los 15 dígitos de la caravana electrónica (botón, bolo o chip)."}
                  </Field.HelperText>
                  <Field.ErrorText>{errors.eid}</Field.ErrorText>
                </Field.Root>

                <Field.Root invalid={!!errors.raza}>
                  <Field.Label>Raza (opcional)</Field.Label>
                  <SelectOpciones
                    aria-label="Raza"
                    placeholder="Seleccioná una raza"
                    opciones={RAZAS.map((raza) => ({
                      value: raza,
                      label: raza,
                    }))}
                    value={values.raza}
                    onChange={(raza) => setField("raza", raza)}
                  />
                  <Field.ErrorText>{errors.raza}</Field.ErrorText>
                </Field.Root>

                <Field.Root invalid={!!errors.categoria}>
                  <Field.Label>
                    Categoría (por defecto, la del lote)
                  </Field.Label>
                  <SelectOpciones
                    aria-label="Categoría"
                    placeholder="Seleccioná una categoría"
                    opciones={[...CATEGORIAS_ANIMAL]}
                    value={values.categoria}
                    onChange={(categoria) => setField("categoria", categoria)}
                  />
                  <Field.HelperText>
                    {sexo
                      ? `Sexo: ${sexo.label} ${sexo.symbol} (sale de la categoría)`
                      : "El sexo sale de la categoría."}
                  </Field.HelperText>
                  <Field.ErrorText>{errors.categoria}</Field.ErrorText>
                </Field.Root>

                <Field.Root invalid={!!errors.fecha_nacimiento}>
                  <Field.Label>Fecha de nacimiento (opcional)</Field.Label>
                  <FechaInput
                    value={values.fecha_nacimiento}
                    onChange={(fecha) => setField("fecha_nacimiento", fecha)}
                  />
                  <Field.ErrorText>{errors.fecha_nacimiento}</Field.ErrorText>
                </Field.Root>

                {!isCreatingLote && (
                  <Field.Root invalid={!!errors.lote_id}>
                    <Field.Label className="label_button">
                      Lote
                      <div className="animal-form__lote-toggle">
                        <IconPlus stroke={1.5} />
                        <button
                          type="button"
                          className="animal-form__link-button"
                          onClick={toggleCreatingLote}
                        >
                          {isCreatingLote
                            ? "Usar lote existente"
                            : "Crear nuevo lote"}
                        </button>
                      </div>
                    </Field.Label>
                    <SelectOpciones
                      aria-label="Lote"
                      placeholder={
                        lotesLoading
                          ? "Cargando lotes..."
                          : "Seleccioná un lote"
                      }
                      opciones={lotes.map((lote) => ({
                        value: String(lote.id),
                        label: lote.nombre,
                      }))}
                      value={values.lote_id}
                      onChange={(loteId) => setField("lote_id", loteId)}
                    />
                    <Field.ErrorText>{errors.lote_id}</Field.ErrorText>
                    {lotesError && (
                      <p className="status-message error">{lotesError}</p>
                    )}
                  </Field.Root>
                )}

                {isCreatingLote && (
                  <>
                    <Field.Root invalid={!!nuevoLoteError}>
                      <Field.Label className="label_button">
                        Nombre del lote
                        <div className="animal-form__lote-toggle">
                          <IconArrowNarrowLeft stroke={1.5} />
                          <button
                            type="button"
                            className="animal-form__link-button"
                            onClick={toggleCreatingLote}
                          >
                            {isCreatingLote
                              ? "Usar lote existente"
                              : "Crear nuevo lote"}
                          </button>
                        </div>
                      </Field.Label>
                      <Input
                        value={nuevoLoteNombre}
                        onChange={(event) => {
                          setNuevoLoteNombre(event.target.value);
                          setNuevoLoteError("");
                        }}
                      />
                      <Field.ErrorText>{nuevoLoteError}</Field.ErrorText>
                    </Field.Root>

                    <Field.Root>
                      <Field.Label>Categoría del lote</Field.Label>
                      <SelectOpciones
                        aria-label="Categoría del lote"
                        placeholder="Seleccioná una categoría"
                        opciones={[...CATEGORIAS_ANIMAL]}
                        value={nuevoLoteCategoria}
                        onChange={(categoria) => {
                          setNuevoLoteCategoria(categoria);
                          setNuevoLoteError("");
                        }}
                      />
                    </Field.Root>

                    <Field.Root>
                      <Field.Label>Descripción del lote</Field.Label>
                      <Textarea
                        value={nuevoLoteDescripcion}
                        onChange={(event) =>
                          setNuevoLoteDescripcion(event.target.value)
                        }
                        rows={2}
                      />
                    </Field.Root>
                  </>
                )}

                {!lotesLoading &&
                  lotes.length === 0 &&
                  !lotesError &&
                  !isCreatingLote && (
                    <p className="status-message error">
                      No tenés lotes disponibles para registrar animales.
                    </p>
                  )}
              </form>
            </Drawer.Body>

            <Drawer.Footer className="animal-form__footer">
              <Button
                type="button"
                variant="outline"
                className="animal-form__cancel"
                onClick={() => close()}
              >
                Cancelar
              </Button>
              <Button
                type="submit"
                form="animal-nuevo-form"
                colorPalette="brand"
                loading={isSubmitting}
                loadingText="Registrando..."
              >
                Registrar animal
              </Button>
            </Drawer.Footer>
          </Drawer.Content>
        </Drawer.Positioner>
      </Portal>
    </Drawer.Root>
  );
}

/** Cada navegación al alta arma el formulario de cero: si llega otra lectura
 * con el formulario abierto, se cargan los datos nuevos. */
function AnimalesNuevoPage() {
  const location = useLocation();
  return (
    <FormularioAlta
      key={location.key}
      lectura={lecturaDeNavegacion(location.state)}
    />
  );
}

export default AnimalesNuevoPage;
