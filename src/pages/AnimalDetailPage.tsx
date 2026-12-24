import { errorEid, normalizarCaravana, normalizarEid } from "@/features/animales/utils/caravana";
import { Paginador } from "@/components/ui/Paginador";
import {
  getEvaluacionesPagina,
  getUltimaEvaluacionConfirmada,
  registerEvaluacionCc,
  subirImagenesEvaluacion,
} from "@/features/animales/services/animalesService";
import { ReevaluacionCC } from "@/features/animales/components/ReevaluacionCC";
import { formatCC } from "@/features/configuracion/escalaCC";
import { localNaiveNow } from "@/utils/localDateTime";
import {
  RegistrarEvaluacionCCDialog,
  type EvaluacionCCPendiente,
} from "@/features/animales/components/RegistrarEvaluacionCCDialog";
import { AnimalReproduccion } from "@/features/animales/components/AnimalReproduccion";
import { EstadoHembra } from "@/features/reproduccion/components/EstadoHembra";
import { AnimalCiclos } from "@/features/ciclo/components/AnimalCiclos";
import { EvaluacionFoto } from "@/features/animales/components/EvaluacionFoto";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
} from "react";
import {
  Link,
  useLocation,
  useNavigate,
  useParams,
  useSearchParams,
} from "react-router-dom";
import {
  Box,
  Button,
  Field,
  Input,
  NativeSelect,
  Skeleton,
  SkeletonCircle,
  Textarea,
} from "@chakra-ui/react";
import { toast } from "react-toastify";
import { IconArrowLeft, IconEdit, IconPlus, IconTrash } from "@tabler/icons-react";
import type {
  Animal,
  EstadoAnimal,
  EvaluacionCC,
} from "@/features/animales/types";
import {
  getAnimal,
  updateAnimal,
} from "@/features/animales/services/animalesService";
import { useAnimalDashboard } from "@/features/animales/hooks/useAnimalDashboard";
import {
  AnimalResumen,
  AnimalSeguimientoCC,
} from "@/features/animales/components/dashboard/AnimalDashboard";
import {
  formatFecha,
  formatMomento,
} from "@/features/animales/utils/formatDate";
import {
  labelsDeCategorias,
  CATEGORIAS_ANIMAL,
  DEFAULT_CC_SCALE,
  RAZAS,
  SEXOS,
  ESTADOS_FILTRO,
  sexoDeCategoria,
} from "@/features/animales/constants";
import { useBreadcrumb } from "@/components/layout/breadcrumbContexto";
import { getLotes } from "@/features/lotes/services/lotesService";
import type { LoteOption } from "@/features/lotes/types";
import {
  validarCaravana,
  validateRodeoEditarForm,
  type RodeoEditarFieldErrors,
  type RodeoEditarValues,
} from "@/features/animales/utils/animalesValidation";
import { normalizeBackendDetail } from "@/features/auth";
import { ApiError } from "@/services/httpClient";

import { BajaAnimalModal } from "../features/animales/components/BajaAnimalModal";
import { FechaInput } from "@/components/FechaInput";
import { Ficha, FichaFilas } from "@/components/ui/Ficha";
import "@/features/animales/components/animales.css";
import "@/features/rodeo/rodeo.css";
import { AnimalEvaluacionCCDialog } from "@/features/animales/components/AnimalEvaluacionCCDialog";
import { AnimalEvaluacionesTable } from "@/features/animales/components/AnimalEvaluacionesTable";
import { ReactivarAnimalDialog } from "@/features/animales/components/ReactivarAnimalDialog";
import { lecturaDeNavegacion, useCambiosSinGuardar } from "@/features/lector";

/** Los valores con los que arranca la edición de la ficha. */
function valoresEdicion(animal: Animal): RodeoEditarValues {
  return {
    caravana: animal.caravana ?? "",
    eid: animal.eid ?? "",
    raza: animal.raza,
    categoria: animal.categoria,
    fecha_nacimiento: animal.fecha_nacimiento ?? "",
    estado: animal.estado,
    observacion: animal.observacion ?? "",
    lote_id: animal.lote_id?.toString() ?? "",
  };
}

/** Color del estado según la paleta: activo en verde, muerto en rojo y el
 * resto (vendido, inactivo) neutro. */
function tonoEstado(estado: Animal["estado"]) {
  if (estado === "ACTIVO") return "exito";
  if (estado === "MUERTO") return "alerta";
  return "neutro";
}

function labelEstado(estado: Animal["estado"]) {
  return (
    ESTADOS_FILTRO.find((e) => e.value === estado)?.label ??
    estado.charAt(0) + estado.slice(1).toLowerCase()
  );
}

/** Cada animal arma la ficha de cero: al pasar de uno a otro (p. ej. con el
 * lector o el buscador) no queda nada del anterior, como una edición a medias. */
export function AnimalDetailPage() {
  const { id } = useParams<{ id: string }>();
  return <DetalleAnimal key={id} />;
}

function DetalleAnimal() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const location = useLocation();
  const [params, setParams] = useSearchParams();
  const desde = params.get("evalDesde") ?? "";
  const hasta = params.get("evalHasta") ?? "";
  const ccFiltro = params.get("evalCC") ?? "";
  const pagina = Math.max(0, Number(params.get("evalPage")) || 0);
  const enCiclo = params.get("seccion") === "ciclo";
  const [totalEvaluaciones, setTotalEvaluaciones] = useState(0);
  const [portadaId, setPortadaId] = useState<number | null>(null);
  const [revisionPortada, setRevisionPortada] = useState(0);
  const [revisionReproduccion, setRevisionReproduccion] = useState(0);

  const [evaluacionSeleccionada, setEvaluacionSeleccionada] =
    useState<EvaluacionCC | null>(null);
  const [animal, setAnimal] = useState<Animal | null>(null);
  const [animalLoading, setAnimalLoading] = useState(true);
  const [animalError, setAnimalError] = useState("");
  const [evaluaciones, setEvaluaciones] = useState<EvaluacionCC[]>([]);
  const [evaluacionesLoading, setEvaluacionesLoading] = useState(false);
  const [evaluacionesError, setEvaluacionesError] = useState("");
  const [animalParaBaja, setAnimalParaBaja] = useState<Animal | null>(null);

  const [isDetailsOpen, setIsDetailsOpen] = useState(false);

  const [isEditingDetails, setIsEditingDetails] = useState(false);
  const [editValues, setEditValues] = useState<RodeoEditarValues | null>(null);
  const [editErrors, setEditErrors] = useState<RodeoEditarFieldErrors>({});
  const [editFormError, setEditFormError] = useState("");
  const [isSavingDetails, setIsSavingDetails] = useState(false);
  const [lotes, setLotes] = useState<LoteOption[]>([]);
  const [isReactivarOpen, setIsReactivarOpen] = useState(false);
  // Si se llegó leyendo la caravana con el VaccaWho y el animal está dado de
  // baja, se ofrece reactivarlo.
  const desdeLector = lecturaDeNavegacion(location.state) !== null;

  useCambiosSinGuardar(
    isEditingDetails &&
      !!editValues &&
      !!animal &&
      (Object.keys(editValues) as (keyof RodeoEditarValues)[]).some(
        (campo) => editValues[campo] !== valoresEdicion(animal)[campo],
      ),
  );

  const latestEvaluacionesRequestId = useRef(0);

  useEffect(() => {
    getLotes()
      .then(setLotes)
      .catch(() => {
        /* si falla, el selector de lote queda solo con "Sin lote" */
      });
  }, []);

  const animalId = Number(id);
  useEffect(() => {
    let cancel = false;
    getUltimaEvaluacionConfirmada(animalId)
      .then((data) => {
        if (!cancel)
          setPortadaId(
            data.items.find((e) => e.estado === "CONFIRMADA")?.id ?? null,
          );
      })
      .catch(() => {
        if (!cancel) setPortadaId(null);
      });
    return () => {
      cancel = true;
    };
  }, [animalId, revisionPortada]);
  const {
    data: dashboardData,
    loading: dashboardLoading,
    error: dashboardError,
    refetch: refetchDashboard,
  } = useAnimalDashboard(animalId);
  const [registrandoCC, setRegistrandoCC] = useState(false);
  const [guardandoCC, setGuardandoCC] = useState(false);

  const canStartBajaFlow = animal?.estado === "ACTIVO";

  const sinEvaluaciones =
    evaluaciones.length === 0 && pagina === 0 && !desde && !hasta && !ccFiltro;

  const fetchAnimal = useCallback(async () => {
    setAnimalLoading(true);
    setAnimalError("");

    try {
      const data = await getAnimal(Number(id));
      setAnimal(data);
    } catch {
      setAnimalError("No se pudo cargar la información del animal.");
    } finally {
      setAnimalLoading(false);
    }
  }, [id]);

  const fetchEvaluaciones = useCallback(
    async (animalId: number) => {
      const requestId = ++latestEvaluacionesRequestId.current;
      setEvaluacionesLoading(true);
      setEvaluacionesError("");

      try {
        const history = await getEvaluacionesPagina(
          animalId,
          pagina,
          desde,
          hasta,
          ccFiltro,
        );

        if (latestEvaluacionesRequestId.current !== requestId) return;

        setEvaluaciones(history.items);
        setTotalEvaluaciones(history.total);
      } catch {
        if (latestEvaluacionesRequestId.current !== requestId) return;

        setEvaluacionesError("No se pudo cargar el historial de evaluaciones.");
      } finally {
        if (latestEvaluacionesRequestId.current === requestId) {
          setEvaluacionesLoading(false);
        }
      }
    },
    [pagina, desde, hasta, ccFiltro],
  );

  const handleRefreshEvaluaciones = useCallback(() => {
    if (!animal) return Promise.resolve();
    setRevisionPortada(value => value + 1);

    return fetchEvaluaciones(animal.id);
  }, [animal, fetchEvaluaciones]);

  // Una CC suelta va a la sesión de reevaluaciones del día (la arma el backend).
  const guardarCC = async (data: EvaluacionCCPendiente): Promise<boolean> => {
    if (!animal) return false;
    if (data.valorCc === null) {
      toast.error("Elegí el valor de CC.");
      return false;
    }
    try {
      const evaluacion = await registerEvaluacionCc({
        animal_id: animal.id,
        valor_cc: data.valorCc,
        escala_min: data.escalaMin,
        escala_max: data.escalaMax,
        observaciones: data.observaciones,
        fecha: data.fecha,
      });
      await subirImagenesEvaluacion(evaluacion.id, data.files).catch(() =>
        toast.error("La CC se guardó, pero no se pudieron subir las fotos."),
      );
      toast.success(`CC ${formatCC(data.valorCc)} registrada.`);
      await handleRefreshEvaluaciones();
      refetchDashboard();
      return true;
    } catch (error) {
      toast.error(
        error instanceof ApiError
          ? normalizeBackendDetail(error.detail)
          : "No se pudo registrar la CC. Probá nuevamente.",
      );
      return false;
    }
  };

  const guardarCCRapida = async (valor: number) => {
    setGuardandoCC(true);
    await guardarCC({
      valorCc: valor,
      escalaMin: DEFAULT_CC_SCALE.min,
      escalaMax: DEFAULT_CC_SCALE.max,
      observaciones: "",
      fecha: localNaiveNow(),
      files: [],
    });
    setGuardandoCC(false);
  };

  const handleBajaSuccess = () => {
    navigate("/potreros", { state: { refresh: true } });
  };

  const startEditingDetails = () => {
    if (!animal) return;

    setEditValues(valoresEdicion(animal));
    setEditErrors({});
    setEditFormError("");
    setIsEditingDetails(true);
  };

  const cancelEditingDetails = () => {
    setIsEditingDetails(false);
    setEditValues(null);
    setEditErrors({});
    setEditFormError("");
  };

  const setEditField = (field: keyof RodeoEditarValues, value: string) => {
    if (field === "caravana") value = normalizarCaravana(value);
    setEditValues((current) =>
      current ? { ...current, [field]: value } : current,
    );
    const error =
      field === "caravana" && value
        ? validarCaravana(value, animal?.caravana ?? null)
        : field === "eid"
          ? errorEid(value)
          : null;
    setEditErrors((current) => ({ ...current, [field]: error ?? undefined }));
    setEditFormError("");
  };

  const updateEditField =
    (field: keyof RodeoEditarValues) =>
    (
      event: ChangeEvent<
        HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement
      >,
    ) =>
      setEditField(field, event.target.value);

  const handleSaveDetails = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isSavingDetails || !editValues || !animal) return;

    const nextErrors = validateRodeoEditarForm(
      editValues,
      animal.caravana,
    );
    setEditErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setIsSavingDetails(true);
    try {
      const caravana = normalizarCaravana(editValues.caravana);
      const updated = await updateAnimal(animal.id, {
        // Solo si cambió: una caravana con el formato anterior se conserva sin validarla.
        ...(caravana !== animal.caravana ? { caravana } : {}),
        eid: normalizarEid(editValues.eid) || null,
        ...(editValues.raza ? { raza: editValues.raza } : {}),
        categoria: editValues.categoria,
        fecha_nacimiento: editValues.fecha_nacimiento || null,
        estado: editValues.estado as EstadoAnimal,
        observacion: editValues.observacion.trim(),
        lote_id: editValues.lote_id ? Number(editValues.lote_id) : null,
      });
      setAnimal(updated);
      toast.success("Animal actualizado correctamente.");
      setIsEditingDetails(false);
      setEditValues(null);
    } catch (error) {
      if (error instanceof ApiError) {
        setEditFormError(
          normalizeBackendDetail(error.detail) ??
            "Error al actualizar el animal.",
        );
      } else {
        setEditFormError("No se pudo actualizar el animal. Probá nuevamente.");
      }
    } finally {
      setIsSavingDetails(false);
    }
  };

  useEffect(() => {
    let cancelled = false;
    void Promise.resolve().then(() => {
      if (!cancelled) void fetchAnimal();
    });
    return () => {
      cancelled = true;
    };
  }, [fetchAnimal, location.state]);
  useEffect(() => {
    let cancelled = false;
    void Promise.resolve().then(() => {
      if (!cancelled) void fetchEvaluaciones(animalId);
    });
    return () => {
      cancelled = true;
    };
  }, [animalId, fetchEvaluaciones, location.state]);

  const loteDelAnimal = lotes.find((l) => l.id === animal?.lote_id);
  useBreadcrumb(
    animal
      ? [
          { label: "Potreros", to: "/potreros" },
          ...(loteDelAnimal
            ? [{ label: loteDelAnimal.nombre, to: `/potreros/${loteDelAnimal.id}` }]
            : []),
          { label: animal.caravana ?? `#${animal.id}` },
        ]
      : [],
  );

  return (
    <section className="animal-page animal-page--detalle">
      {!animal && <div className="animal-page__topbar">
        <Button
          colorPalette="brand"
          variant="ghost"
          paddingInlineStart="0.75rem"
          paddingInlineEnd="0.75rem"
          marginInlineStart="-0.75rem"
          className="animal-page__back-link"
          onClick={() => navigate("/potreros")}
        >
          <IconArrowLeft size={16} stroke={1.5} />
          Volver
        </Button>
      </div>}

      {animalLoading && (
        <div role="status" aria-busy="true">
          <span className="sr-only">Cargando…</span>
          <Box display="flex" alignItems="center" gap="4" mb="4">
            <SkeletonCircle size="16" />
            <Box flex="1">
              <Skeleton height="0.8rem" width="5rem" mb="2" />
              <Skeleton height="1.75rem" width="14rem" maxWidth="100%" mb="2" />
              <Skeleton height="1rem" width="9rem" />
            </Box>
          </Box>
        </div>
      )}
      {animalError && (
        <p className="status-message error" role="alert">
          {animalError}
        </p>
      )}

      {animal && (
        <>
          <div className="animal-page__hero">
            <div>
              <div className="animal-page__titulo">
                <h1>{animal.caravana ?? `#${animal.id}`}</h1>
                <span
                  className={`estado-pill estado-pill--${tonoEstado(animal.estado)}`}
                >
                  {labelEstado(animal.estado)}
                </span>
              </div>
              {animal.sexo === "HEMBRA" && (
                <EstadoHembra animalId={animal.id} revision={revisionReproduccion} />
              )}
            </div>
            <div className="animal-page__acciones">
              <Ficha
                titulo="Ficha del animal"
                abierta={isDetailsOpen}
                onAbiertaChange={(abierta) => {
                  if (!abierta && isEditingDetails) cancelEditingDetails();
                  setIsDetailsOpen(abierta);
                }}
                editando={isEditingDetails}
              >
                {isEditingDetails && editValues ? (
                  <form
                    onSubmit={handleSaveDetails}
                    noValidate
                    className="animal-edit-page__form"
                  >
                    {editFormError && (
                      <p
                        className="status-message error animal-edit-page__field--full"
                        role="alert"
                      >
                        {editFormError}
                      </p>
                    )}

                    <Field.Root invalid={!!editErrors.caravana}>
                      <Field.Label>Caravana</Field.Label>
                      <Input
                        maxLength={20} value={editValues.caravana}
                        onChange={updateEditField("caravana")}
                      />
                      <Field.ErrorText>{editErrors.caravana}</Field.ErrorText>
                    </Field.Root>

                    <Field.Root invalid={!!editErrors.eid}>
                      <Field.Label>EID (opcional)</Field.Label>
                      <Input
                        maxLength={21}
                        inputMode="numeric"
                        placeholder="15 dígitos de la caravana electrónica"
                        value={editValues.eid}
                        onChange={updateEditField("eid")}
                      />
                      <Field.ErrorText>{editErrors.eid}</Field.ErrorText>
                    </Field.Root>

                    <Field.Root invalid={!!editErrors.raza}>
                      <Field.Label>Raza</Field.Label>
                      <NativeSelect.Root>
                        <NativeSelect.Field
                          value={editValues.raza}
                          onChange={updateEditField("raza")}
                        >
                          <option value="">Seleccioná una raza</option>
                          {RAZAS.map((raza) => (
                            <option key={raza} value={raza}>
                              {raza}
                            </option>
                          ))}
                        </NativeSelect.Field>
                        <NativeSelect.Indicator />
                      </NativeSelect.Root>
                      <Field.ErrorText>{editErrors.raza}</Field.ErrorText>
                    </Field.Root>

                    <Field.Root invalid={!!editErrors.categoria}>
                      <Field.Label>Categoría</Field.Label>
                      <NativeSelect.Root>
                        <NativeSelect.Field
                          value={editValues.categoria}
                          onChange={updateEditField("categoria")}
                        >
                          <option value="">Seleccioná la categoría</option>
                          {CATEGORIAS_ANIMAL.map(({ value, label }) => (
                            <option key={value} value={value}>
                              {label}
                            </option>
                          ))}
                        </NativeSelect.Field>
                        <NativeSelect.Indicator />
                      </NativeSelect.Root>
                      <Field.HelperText>
                        Sexo:{" "}
                        {SEXOS.find(
                          (s) => s.value === sexoDeCategoria(editValues.categoria),
                        )?.label ?? "—"}{" "}
                        (sale de la categoría)
                      </Field.HelperText>
                      <Field.ErrorText>{editErrors.categoria}</Field.ErrorText>
                    </Field.Root>

                    <Field.Root invalid={!!editErrors.fecha_nacimiento}>
                      <Field.Label>Fecha de nacimiento</Field.Label>
                      <FechaInput
                        value={editValues.fecha_nacimiento}
                        max={new Date().toISOString().split("T")[0]}
                        onChange={(fecha) =>
                          setEditField("fecha_nacimiento", fecha)
                        }
                      />
                      <Field.ErrorText>
                        {editErrors.fecha_nacimiento}
                      </Field.ErrorText>
                    </Field.Root>

                    <Field.Root invalid={!!editErrors.estado}>
                      <Field.Label>Estado</Field.Label>
                      <NativeSelect.Root>
                        <NativeSelect.Field
                          value={editValues.estado}
                          onChange={updateEditField("estado")}
                        >
                          <option value="">Seleccioná el estado</option>
                          {ESTADOS_FILTRO.map(({ value, label }) => (
                            <option key={value} value={value}>
                              {label}
                            </option>
                          ))}
                        </NativeSelect.Field>
                        <NativeSelect.Indicator />
                      </NativeSelect.Root>
                      <Field.ErrorText>{editErrors.estado}</Field.ErrorText>
                    </Field.Root>

                    <Field.Root className="animal-edit-page__field--full">
                      <Field.Label>Observación</Field.Label>
                      <Textarea
                        value={editValues.observacion}
                        onChange={updateEditField("observacion")}
                        rows={3}
                      />
                    </Field.Root>

                    <Field.Root className="animal-edit-page__field--full">
                      <Field.Label>Lote</Field.Label>
                      <NativeSelect.Root>
                        <NativeSelect.Field
                          value={editValues.lote_id}
                          onChange={updateEditField("lote_id")}
                        >
                          <option value="">Sin lote</option>
                          {lotes
                            .filter(
                              (lote) =>
                                lote.activo ||
                                String(lote.id) === editValues.lote_id,
                            )
                            .map((lote) => (
                              <option key={lote.id} value={lote.id}>
                                {lote.nombre} · {labelsDeCategorias(lote.categorias)}
                              </option>
                            ))}
                        </NativeSelect.Field>
                        <NativeSelect.Indicator />
                      </NativeSelect.Root>
                    </Field.Root>

                    <div className="animal-edit-page__actions">
                      <Button
                        type="button"
                        variant="outline"
                        className="animal-form__cancel"
                        onClick={cancelEditingDetails}
                        disabled={isSavingDetails}
                      >
                        Cancelar
                      </Button>
                      <Button
                        type="submit"
                        colorPalette="brand"
                        loading={isSavingDetails}
                        loadingText="Guardando..."
                      >
                        Guardar cambios
                      </Button>
                    </div>
                  </form>
                ) : (
                  <>
                    <FichaFilas
                      filas={[
                        { label: "EID", valor: animal.eid, vacio: "Sin EID" },
                        {
                          label: "Fecha de nacimiento",
                          valor: animal.fecha_nacimiento
                            ? formatFecha(animal.fecha_nacimiento)
                            : null,
                        },
                        { label: "Raza", valor: animal.raza },
                        {
                          label: "Sexo",
                          valor:
                            SEXOS.find((s) => s.value === animal.sexo)?.label ??
                            animal.sexo,
                        },
                        {
                          label: "Observación",
                          valor: animal.observacion,
                          vacio: "Sin observaciones",
                        },
                        {
                          label: "Fecha de alta",
                          valor: formatMomento(animal.creado_en),
                        },
                      ]}
                    />
                    <div className="ficha__acciones">
                      <button
                        type="button"
                        className="animal-detail__action"
                        onClick={startEditingDetails}
                      >
                        <IconEdit size={16} stroke={1.5} />
                        Editar
                      </button>
                      <span
                        className={`animal-detail__action-tooltip-target${
                          canStartBajaFlow
                            ? ""
                            : " animal-detail__action-tooltip-target--disabled"
                        }`}
                        title={
                          canStartBajaFlow
                            ? undefined
                            : "No es posible dar de baja o eliminar al animal porque ya no se encuentra activo."
                        }
                      >
                        <button
                          type="button"
                          className="animal-detail__action animal-detail__action--danger"
                          onClick={() => setAnimalParaBaja(animal)}
                          disabled={!canStartBajaFlow}
                        >
                          <IconTrash size={16} stroke={1.5} />
                          Eliminar
                        </button>
                      </span>
                    </div>
                  </>
                )}
              </Ficha>
              {animal.estado === "ACTIVO" && (
                <Button
                  colorPalette="brand"
                  onClick={() => setRegistrandoCC(true)}
                >
                  <IconPlus size={18} stroke={1.5} />
                  Registrar evaluación de CC
                </Button>
              )}
            </div>
          </div>

          {desdeLector && animal.estado !== "ACTIVO" && (
            <div className="animal-reactivar" role="status">
              <p>
                <strong>Este animal no está activo: figura como{" "}
                {labelEstado(animal.estado).toLowerCase()}.</strong> Si volvió
                al rodeo, reactivalo en vez de cargarlo de nuevo.
              </p>
              <Button
                colorPalette="brand"
                onClick={() => setIsReactivarOpen(true)}
              >
                Reactivar
              </Button>
            </div>
          )}

          <nav
            className="rodeo-tabs rodeo-tabs--sin-sangria"
            aria-label="Secciones del animal"
          >
            {[
              { seccion: "", label: "Información", activa: !enCiclo },
              { seccion: "?seccion=ciclo", label: "Ciclo reproductivo", activa: enCiclo },
            ].map(({ seccion, label, activa }) => (
              <Link
                key={label}
                to={{ search: seccion }}
                state={location.state}
                className="rodeo-tabs__item"
                aria-current={activa ? "page" : undefined}
              >
                {label}
              </Link>
            ))}
          </nav>

          {enCiclo ? (
            <>
              {animal.sexo === "HEMBRA" && <AnimalCiclos animalId={animal.id} />}
              <AnimalReproduccion
                animalId={animal.id}
                onCambio={() => setRevisionReproduccion((v) => v + 1)}
              />
            </>
          ) : (
            <>
              <AnimalResumen
                animal={animal}
                lote={loteDelAnimal}
                data={dashboardData}
                loading={dashboardLoading}
                error={dashboardError}
                onVerFicha={() => setIsDetailsOpen(true)}
                accion={
                  animal.estado === "ACTIVO" && (
                    <ReevaluacionCC
                      animalId={animal.id}
                      caravana={animal.caravana ?? String(animal.id)}
                      ultima={dashboardData?.evolucion.at(-1) ?? null}
                      revision={revisionPortada}
                      guardando={guardandoCC}
                      onElegir={(valor) => void guardarCCRapida(valor)}
                      onDetallada={() => setRegistrandoCC(true)}
                    />
                  )
                }
                foto={
                  <EvaluacionFoto
                    key={`${portadaId ?? "sin-foto"}-${revisionPortada}`}
                    evaluacionId={portadaId}
                    caravana={animal.caravana ?? `#${animal.id}`}
                    ampliable
                  />
                }
              />

              <section
                className="animal-detail__section"
                id="historial-evaluaciones"
              >
                <div className="animal-detail__section-header">
                  <h2>Historial de evaluaciones</h2>
                </div>

                {evaluacionesLoading ? (
                  <div role="status" aria-busy="true">
                    <span className="sr-only">Cargando historial…</span>
                    {[0, 1, 2].map((i) => (
                      <Skeleton key={i} height="1rem" mb="3" />
                    ))}
                  </div>
                ) : evaluacionesError ? (
                  <p className="status-message error" role="alert">
                    {evaluacionesError}
                  </p>
                ) : sinEvaluaciones ? (
                  <p className="animal-detail__empty">
                    Este animal todavía no tiene evaluaciones registradas.
                  </p>
                ) : (
                  <div>
                    <AnimalEvaluacionesTable
                      evaluaciones={evaluaciones}
                      onEdit={setEvaluacionSeleccionada}
                    />
                    <Paginador
                      pagina={pagina}
                      total={totalEvaluaciones}
                      onChange={(value) =>
                        setParams(
                          (current) => {
                            const next = new URLSearchParams(current);
                            next.set("evalPage", String(value));
                            return next;
                          },
                          { preventScrollReset: true },
                        )
                      }
                    />
                  </div>
                )}
              </section>

              <AnimalSeguimientoCC
                data={dashboardData}
                loading={dashboardLoading}
              />
            </>
          )}
        </>
      )}

      <RegistrarEvaluacionCCDialog
        animal={animal}
        open={registrandoCC && !!animal}
        onClose={() => setRegistrandoCC(false)}
        onGuardar={guardarCC}
        ccObligatoria
      />

      {animal && (
        <ReactivarAnimalDialog
          open={isReactivarOpen}
          animal={animal}
          lotes={lotes}
          onClose={() => setIsReactivarOpen(false)}
          onReactivado={(actualizado) => {
            setAnimal(actualizado);
            setIsReactivarOpen(false);
            toast.success("Animal reactivado correctamente.");
          }}
        />
      )}

      {animalParaBaja && (
        <BajaAnimalModal
          animal={animalParaBaja}
          onClose={() => setAnimalParaBaja(null)}
          onSuccess={handleBajaSuccess}
        />
      )}
      {evaluacionSeleccionada && (
        <AnimalEvaluacionCCDialog
          key={evaluacionSeleccionada.id}
          evaluacion={evaluacionSeleccionada}
          onClose={() => setEvaluacionSeleccionada(null)}
          onSaved={handleRefreshEvaluaciones}
          onDeleted={handleRefreshEvaluaciones}
        />
      )}
    </section>
  );
}
