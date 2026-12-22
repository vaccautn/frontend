import { useState, type ChangeEvent, type FormEvent } from "react";
import { Button, Dialog, Field, Input, Portal } from "@chakra-ui/react";
import { toast } from "react-toastify";
import { createLote } from "@/features/lotes/services/lotesService";
import { setCultivoDeLote } from "@/features/lotes/services/cultivoLoteService";
import type { LoteOption } from "@/features/lotes/types";
import { CULTIVOS } from "@/features/lotes/constants";
import {
  CATEGORIAS_ANIMAL,
  CATEGORIAS_POR_SEXO,
  sexoDeCategoria,
} from "@/features/animales/constants";
import { normalizeBackendDetail, useAuth } from "@/features/auth";
import { ApiError } from "@/services/httpClient";
import { LoteFormaEditor } from "@/features/lotes/components/LoteFormaEditor";
import { guardarGeometriaLote } from "@/features/mapa/services/mapaService";
import type { LotePotreroFeature } from "@/features/mapa/types";
import "@/features/lotes/components/potrero-forms.css";

type Props = {
  open: boolean;
  onClose: () => void;
  features: LotePotreroFeature[];
  /** Se llama apenas se crea el potrero (paso 1) y de nuevo al guardar su
   * forma (paso 2), para que la tabla se actualice sin esperar a cerrar. */
  onCreado: () => void;
};

/** Modal centrado, en dos pasos: datos del potrero (nombre, cultivos,
 * categorías) y, recién después de creado, dibujar su forma en el mapa. */
export function CrearPotreroModal({ open, onClose, features, onCreado }: Props) {
  const { user } = useAuth();

  const [paso, setPaso] = useState<1 | 2>(1);
  const [nombre, setNombre] = useState("");
  const [categorias, setCategorias] = useState<string[]>([]);
  const [cultivo, setCultivo] = useState("");
  const [error, setError] = useState("");
  const [isCreating, setIsCreating] = useState(false);
  const [loteCreado, setLoteCreado] = useState<LoteOption | null>(null);

  const sexo = categorias.length > 0 ? sexoDeCategoria(categorias[0]) : "";

  const resetear = () => {
    setPaso(1);
    setNombre("");
    setCategorias([]);
    setCultivo("");
    setError("");
    setLoteCreado(null);
  };

  const cerrar = () => {
    resetear();
    onClose();
  };

  const toggleCategoria = (categoria: string) => {
    setError("");
    setCategorias((actuales) =>
      actuales.includes(categoria)
        ? actuales.filter((c) => c !== categoria)
        : [...actuales, categoria],
    );
  };

  const elegirCultivo = (valor: string) => {
    setCultivo((actual) => (actual === valor ? "" : valor));
  };

  const handleContinuar = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isCreating) return;
    if (!nombre.trim()) {
      setError("El nombre del potrero es obligatorio.");
      return;
    }
    if (categorias.length === 0) {
      setError("Elegí al menos una categoría para el potrero.");
      return;
    }

    setIsCreating(true);
    try {
      const nuevoLote = await createLote({
        nombre: nombre.trim(),
        descripcion: "",
        categorias,
        usuario_administrador_id: user?.id ?? 0,
        activo: true,
      });
      if (cultivo) {
        try {
          await setCultivoDeLote(nuevoLote.id, cultivo);
        } catch {
          toast.error(
            `Potrero "${nuevoLote.nombre}" creado, pero no se pudo guardar su cultivo. Probá cargarlo de nuevo desde su detalle.`,
          );
        }
      }
      setLoteCreado(nuevoLote);
      setPaso(2);
      onCreado();
    } catch (err) {
      setError(
        err instanceof ApiError
          ? normalizeBackendDetail(err.detail)
          : "No se pudo crear el potrero. Probá nuevamente.",
      );
    } finally {
      setIsCreating(false);
    }
  };

  const handlePoligonoListo = async (geom: GeoJSON.Polygon) => {
    if (!loteCreado) return;
    try {
      await guardarGeometriaLote(loteCreado.id, { geom });
      toast.success(`Potrero "${loteCreado.nombre}" creado correctamente.`);
      onCreado();
      cerrar();
    } catch (err) {
      toast.error(
        err instanceof ApiError
          ? normalizeBackendDetail(err.detail)
          : "El potrero se creó, pero no se pudo guardar su forma en el mapa. Probá cargarla de nuevo desde su fila en la tabla.",
      );
      cerrar();
    }
  };

  return (
    <Dialog.Root open={open} onOpenChange={(details) => !details.open && cerrar()}>
      <Portal>
        <Dialog.Backdrop />
        <Dialog.Positioner>
          <Dialog.Content className="potrero-modal">
            <Dialog.Header>
              <Dialog.Title>
                {paso === 1 ? "Nuevo potrero" : `Forma de "${loteCreado?.nombre}"`}
              </Dialog.Title>
            </Dialog.Header>

            {paso === 1 ? (
              <form onSubmit={handleContinuar} noValidate>
                <Dialog.Body className="potrero-modal__crear">
                  {error && (
                    <p className="status-message error" role="alert">
                      {error}
                    </p>
                  )}

                  <Field.Root>
                    <Field.Label>Nombre del potrero</Field.Label>
                    <Input
                      value={nombre}
                      onChange={(event: ChangeEvent<HTMLInputElement>) => {
                        setNombre(event.target.value);
                        setError("");
                      }}
                    />
                  </Field.Root>

                  <Field.Root>
                    <Field.Label>Cultivo</Field.Label>
                    <div className="lotes-drawer__categorias">
                      {CULTIVOS.map(({ value, label }) => (
                        <button
                          key={value}
                          type="button"
                          className={`lotes-drawer__chip${cultivo === value ? " lotes-drawer__chip--activo" : ""}`}
                          onClick={() => elegirCultivo(value)}>
                          {label}
                        </button>
                      ))}
                    </div>
                  </Field.Root>

                  <Field.Root>
                    <Field.Label>Categorías de animales</Field.Label>
                    <div className="lotes-drawer__categorias">
                      {CATEGORIAS_ANIMAL.map(({ value, label }) => {
                        const activo = categorias.includes(value);
                        const bloqueado =
                          !activo && sexo !== "" && !CATEGORIAS_POR_SEXO[sexo].includes(value);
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
                </Dialog.Body>
                <Dialog.Footer>
                  <Button variant="ghost" onClick={cerrar} disabled={isCreating}>
                    Cancelar
                  </Button>
                  <Button
                    type="submit"
                    colorPalette="brand"
                    loading={isCreating}
                    loadingText="Creando...">
                    Continuar
                  </Button>
                </Dialog.Footer>
              </form>
            ) : (
              <Dialog.Body className="potrero-modal__forma">
                <LoteFormaEditor features={features} onPoligonoListo={handlePoligonoListo} />
                <button type="button" className="lotes-drawer__link-btn" onClick={cerrar}>
                  Dibujar la forma más tarde
                </button>
              </Dialog.Body>
            )}
          </Dialog.Content>
        </Dialog.Positioner>
      </Portal>
    </Dialog.Root>
  );
}
