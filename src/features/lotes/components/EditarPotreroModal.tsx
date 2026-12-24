import { useEffect, useMemo, useState, type FormEvent } from "react";
import { Button, Dialog, Field, Input, Portal, Skeleton } from "@chakra-ui/react";
import { toast } from "react-toastify";
import { FechaInput } from "@/components/FechaInput";
import {
  CATEGORIAS_ANIMAL,
  CATEGORIAS_POR_SEXO,
  labelsDeCategorias,
  sexoDeCategoria,
} from "@/features/animales/constants";
import { normalizeBackendDetail } from "@/features/auth";
import { LoteFormaEditor, type FormaEditada } from "@/features/lotes/components/LoteFormaEditor";
import { CULTIVOS } from "@/features/lotes/constants";
import {
  getCultivoDeLote,
  setCultivoDeLote,
  updateCultivoLote,
} from "@/features/lotes/services/cultivoLoteService";
import { updateLote } from "@/features/lotes/services/lotesService";
import { eliminarGeometriaLote, guardarGeometriaLote } from "@/features/mapa/services/mapaService";
import type { CultivoLoteDetalle, LotePotreroFeature } from "@/features/mapa/types";
import { ApiError } from "@/services/httpClient";
import "@/features/lotes/components/potrero-forms.css";

type Props = {
  /** El potrero a editar. Se toma al montar: hay que montar el modal al abrirlo. */
  lote: LotePotreroFeature;
  features: LotePotreroFeature[];
  onClose: () => void;
  /** Hubo cambios guardados: hay que volver a pedir los lotes. */
  onActualizado: () => void;
};

/** Edición completa de un potrero: nombre, categorías, cultivo con su fecha de
 * siembra y contorno. Se guarda todo junto y solo se manda lo que cambió. */
export function EditarPotreroModal({ lote, features, onClose, onActualizado }: Props) {
  // Foto de los datos al abrir: si un guardado queda a medias y se recargan
  // los lotes, no se pisa lo que falta guardar.
  const [inicial] = useState(lote);
  const { id: loteId, animales_por_categoria: animalesPorCategoria } = inicial.properties;

  const [nombre, setNombre] = useState(inicial.properties.nombre);
  const [categorias, setCategorias] = useState<string[]>(inicial.properties.categorias);
  // undefined: todavía no llegó (o falló), así que el cultivo no se toca. Se
  // pide aparte porque /lotes/mapa solo trae el activo, no el ya cosechado.
  const [cultivoInicial, setCultivoInicial] = useState<CultivoLoteDetalle | null>();
  const [errorCultivo, setErrorCultivo] = useState(false);
  const [cultivo, setCultivo] = useState("");
  const [fechaSiembra, setFechaSiembra] = useState("");
  const [forma, setForma] = useState<FormaEditada>({
    poligono: inicial.geometry,
    incompleta: false,
  });
  const [quitarForma, setQuitarForma] = useState(false);
  const [error, setError] = useState("");
  const [guardando, setGuardando] = useState(false);

  useEffect(() => {
    let activo = true;
    getCultivoDeLote(loteId)
      .then((fila) => {
        if (!activo) return;
        setCultivoInicial(fila);
        setCultivo(fila?.tipo_cultivo ?? "");
        setFechaSiembra(fila?.fecha_siembra ?? "");
      })
      .catch(() => {
        if (activo) setErrorCultivo(true);
      });
    return () => {
      activo = false;
    };
  }, [loteId]);

  const featuresMapa = useMemo(
    () => (quitarForma ? features.filter((f) => f.properties.id !== loteId) : features),
    [features, quitarForma, loteId],
  );

  const sexo = categorias.length > 0 ? sexoDeCategoria(categorias[0]) : "";
  const conAnimales = Object.keys(animalesPorCategoria).filter(
    (c) => animalesPorCategoria[c] > 0 && !categorias.includes(c),
  );

  const toggleCategoria = (categoria: string) => {
    setError("");
    setCategorias((actuales) =>
      actuales.includes(categoria)
        ? actuales.filter((c) => c !== categoria)
        : [...actuales, categoria],
    );
  };

  // La fecha es de cada cultivo: al cambiarlo arranca vacía.
  const elegirCultivo = (valor: string) => {
    const nuevo = cultivo === valor ? "" : valor;
    setCultivo(nuevo);
    setFechaSiembra(
      nuevo && nuevo === cultivoInicial?.tipo_cultivo ? (cultivoInicial.fecha_siembra ?? "") : "",
    );
  };

  const guardar = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (guardando) return;
    const nombreLimpio = nombre.trim();
    if (!nombreLimpio) return setError("El nombre del potrero no puede quedar vacío.");
    if (categorias.length === 0) return setError("Elegí al menos una categoría para el potrero.");
    if (forma.incompleta) {
      return setError("Terminá de marcar el contorno en el mapa o cancelalo antes de guardar.");
    }

    const { nombre: nombreInicial, categorias: categoriasIniciales } = inicial.properties;
    const cambioNombre = nombreLimpio !== nombreInicial;
    const cambioCategorias =
      [...categorias].sort().join() !== [...categoriasIniciales].sort().join();
    const tipoInicial = cultivoInicial?.tipo_cultivo ?? "";
    const siembraInicial = cultivo === tipoInicial ? (cultivoInicial?.fecha_siembra ?? "") : "";

    const pasos: (() => Promise<unknown>)[] = [];
    if (cambioNombre || cambioCategorias) {
      pasos.push(() =>
        updateLote(loteId, {
          ...(cambioNombre ? { nombre: nombreLimpio } : {}),
          ...(cambioCategorias ? { categorias } : {}),
        }),
      );
    }
    if (cultivoInicial !== undefined) {
      if (cultivo !== tipoInicial) pasos.push(() => setCultivoDeLote(loteId, cultivo || null));
      if (cultivo && fechaSiembra !== siembraInicial) {
        pasos.push(() => updateCultivoLote(loteId, { fecha_siembra: fechaSiembra || null }));
      }
    }
    const { poligono } = forma;
    if (poligono && poligono !== inicial.geometry) {
      pasos.push(() => guardarGeometriaLote(loteId, { geom: poligono }));
    } else if (!poligono && inicial.geometry) {
      pasos.push(() => eliminarGeometriaLote(loteId));
    }
    if (pasos.length === 0) return onClose();

    setError("");
    setGuardando(true);
    let guardados = 0;
    try {
      for (const paso of pasos) {
        await paso();
        guardados += 1;
      }
      toast.success(`Potrero "${nombreLimpio}" actualizado.`);
      onActualizado();
      onClose();
    } catch (err) {
      const detalle =
        err instanceof ApiError
          ? normalizeBackendDetail(err.detail)
          : "No se pudo guardar. Probá nuevamente.";
      setError(guardados > 0 ? `Se guardó solo una parte de los cambios. ${detalle}` : detalle);
      if (guardados > 0) onActualizado();
      setGuardando(false);
    }
  };

  return (
    <Dialog.Root
      open
      scrollBehavior="inside"
      onOpenChange={(details) => !details.open && !guardando && onClose()}>
      <Portal>
        <Dialog.Backdrop />
        <Dialog.Positioner>
          <Dialog.Content className="potrero-modal potrero-modal--editar" asChild>
            <form onSubmit={guardar} noValidate>
              <Dialog.Header>
                <Dialog.Title>Editar potrero</Dialog.Title>
              </Dialog.Header>
              <Dialog.Body className="potrero-modal__editar">
                {error && (
                  <p className="status-message error potrero-modal__error" role="alert">
                    {error}
                  </p>
                )}
                <div className="potrero-modal__crear">
                  <Field.Root>
                    <Field.Label>Nombre del potrero</Field.Label>
                    <Input
                      maxLength={120}
                      value={nombre}
                      onChange={(event) => {
                        setNombre(event.target.value);
                        setError("");
                      }}
                    />
                  </Field.Root>

                  <div className="potrero-modal__grupo" role="group" aria-labelledby="editar-categorias">
                    <span id="editar-categorias">Categorías de animales</span>
                    <div className="lotes-drawer__categorias">
                      {CATEGORIAS_ANIMAL.map(({ value, label }) => {
                        const activo = categorias.includes(value);
                        return (
                          <button
                            key={value}
                            type="button"
                            aria-pressed={activo}
                            className={`lotes-drawer__chip${activo ? " lotes-drawer__chip--activo" : ""}`}
                            disabled={
                              !activo && sexo !== "" && !CATEGORIAS_POR_SEXO[sexo].includes(value)
                            }
                            onClick={() => toggleCategoria(value)}>
                            {label}
                          </button>
                        );
                      })}
                    </div>
                    {conAnimales.length > 0 && (
                      <p className="potrero-modal__aviso">
                        Hay animales en el potrero de categorías sin marcar:{" "}
                        {labelsDeCategorias(conAnimales)}. No se mueven al guardar.
                      </p>
                    )}
                  </div>

                  <div className="potrero-modal__grupo" role="group" aria-labelledby="editar-cultivo">
                    <span id="editar-cultivo">Cultivo</span>
                    {errorCultivo ? (
                      <p className="potrero-modal__aviso" role="alert">
                        No se pudo cargar el cultivo actual. Cerrá y volvé a abrir para editarlo.
                      </p>
                    ) : cultivoInicial === undefined ? (
                      <Skeleton height="1.8rem" borderRadius="999px" />
                    ) : (
                      <div className="lotes-drawer__categorias">
                        {CULTIVOS.map(({ value, label }) => (
                          <button
                            key={value}
                            type="button"
                            aria-pressed={cultivo === value}
                            className={`lotes-drawer__chip${cultivo === value ? " lotes-drawer__chip--activo" : ""}`}
                            onClick={() => elegirCultivo(value)}>
                            {label}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  {cultivo && (
                    <div className="potrero-modal__grupo">
                      <label htmlFor="editar-siembra">Fecha de siembra</label>
                      <FechaInput
                        id="editar-siembra"
                        value={fechaSiembra}
                        max={
                          cultivo === cultivoInicial?.tipo_cultivo
                            ? (cultivoInicial.fecha_fin ?? undefined)
                            : undefined
                        }
                        onChange={setFechaSiembra}
                      />
                      {fechaSiembra && (
                        <button
                          type="button"
                          className="lotes-drawer__link-btn"
                          onClick={() => setFechaSiembra("")}>
                          Quitar fecha
                        </button>
                      )}
                    </div>
                  )}
                </div>

                <div className="potrero-modal__grupo" role="group" aria-labelledby="editar-contorno">
                  <span id="editar-contorno">Contorno en el mapa</span>
                  {quitarForma && (
                    <p className="potrero-modal__aviso">
                      El contorno anterior se quita al guardar.{" "}
                      <button
                        type="button"
                        className="lotes-drawer__link-btn"
                        onClick={() => setQuitarForma(false)}>
                        Deshacer
                      </button>
                    </p>
                  )}
                  <LoteFormaEditor
                    key={quitarForma ? "sin-forma" : "con-forma"}
                    features={featuresMapa}
                    poligonoInicial={quitarForma ? null : inicial.geometry}
                    onCambio={setForma}
                    onQuitar={inicial.geometry ? () => setQuitarForma(true) : undefined}
                  />
                </div>
              </Dialog.Body>
              <Dialog.Footer>
                <Button variant="ghost" onClick={onClose} disabled={guardando}>
                  Cancelar
                </Button>
                <Button
                  type="submit"
                  colorPalette="brand"
                  loading={guardando}
                  loadingText="Guardando...">
                  Guardar cambios
                </Button>
              </Dialog.Footer>
            </form>
          </Dialog.Content>
        </Dialog.Positioner>
      </Portal>
    </Dialog.Root>
  );
}
