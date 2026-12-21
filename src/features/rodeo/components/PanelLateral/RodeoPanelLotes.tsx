import { useState } from "react";
import {
  IconEye,
  IconPencil,
  IconPolygon,
  IconTrash,
} from "@tabler/icons-react";
import { toast } from "react-toastify";
import { Tabla, type ColumnaTabla } from "@/components/ui/Tabla";
import { Paginador } from "@/components/ui/Paginador";
import { ConfirmacionDialog } from "@/components/ui/ConfirmacionDialog";
import {
  colorPorEstadoLote,
  labelPorEstadoLote,
  hexConAlpha,
} from "@/features/mapa/utils/estadoLoteColor";
import {
  calidadPasturaPorNdvi,
  labelCalidadPastura,
} from "@/features/mapa/utils/ndviColor";
import { CATEGORIA_ANIMAL_LABELS } from "@/features/animales/constants";
import { formatCC } from "@/features/configuracion/escalaCC";
import { eliminarLote } from "@/features/lotes/services/lotesService";
import { RenombrarPotreroModal } from "@/features/lotes/components/RenombrarPotreroModal";
import { EditarFormaPotreroModal } from "@/features/lotes/components/EditarFormaPotreroModal";
import { normalizeBackendDetail } from "@/features/auth";
import { ApiError } from "@/services/httpClient";
import { AgregarAnimalBotones } from "@/features/animales/components/AgregarAnimalBotones";
import type { LotePotreroFeature, LotePotreroPropiedades } from "@/features/mapa/types";

const TAMANO_PAGINA = 20;

type Props = {
  lotes: LotePotreroPropiedades[];
  features: LotePotreroFeature[];
  onSeleccionarLote: (loteId: number) => void;
  onVerDetalle: (loteId: number) => void;
  /** Columna Animales: si el potrero no tiene ninguno, un menú "Agregar
   * animales" reemplaza al tag en 0. */
  onCargaManual: (loteId: number) => void;
  onImportar: (loteId: number) => void;
  /** Se llama después de renombrar, eliminar o editar la forma de un
   * potrero, para que la tabla (y el mapa) se actualicen. */
  onChanged: () => void;
};

function formatearNumero(valor: number | null, decimales = 1): string {
  return valor === null ? "—" : valor.toFixed(decimales);
}

export function RodeoPanelLotes({
  lotes,
  features,
  onSeleccionarLote,
  onVerDetalle,
  onCargaManual,
  onImportar,
  onChanged,
}: Props) {
  const [pagina, setPagina] = useState(0);
  const [loteARenombrar, setLoteARenombrar] = useState<LotePotreroPropiedades | null>(null);
  const [loteAEditarForma, setLoteAEditarForma] = useState<LotePotreroPropiedades | null>(null);
  const [loteAEliminar, setLoteAEliminar] = useState<LotePotreroPropiedades | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const handleEliminar = async () => {
    if (!loteAEliminar) return;
    setIsDeleting(true);
    try {
      await eliminarLote(loteAEliminar.id);
      toast.success("Potrero eliminado correctamente.");
      setLoteAEliminar(null);
      onChanged();
    } catch (err) {
      toast.error(
        err instanceof ApiError
          ? normalizeBackendDetail(err.detail)
          : "No se pudo eliminar el potrero. Puede tener animales o servicios asociados: reasignalos primero.",
      );
    } finally {
      setIsDeleting(false);
    }
  };

  const columnas: ColumnaTabla<LotePotreroPropiedades>[] = [
    {
      key: "nombre",
      header: "Lote",
      render: (lote) => (
        <span className="rodeo-panel__lotes-nombre">
          <span
            className="rodeo-panel__animal-dot"
            style={{ background: colorPorEstadoLote(lote.estado) }}
            title={labelPorEstadoLote(lote.estado)}
          />
          {lote.nombre}
        </span>
      ),
    },
    {
      key: "animales",
      header: "Animales",
      render: (lote) =>
        lote.cantidad_animales === 0 ? (
          <span
            className="rodeo-panel__agregar-animales"
            onClick={(event) => event.stopPropagation()}>
            <AgregarAnimalBotones
              onCargaManual={() => onCargaManual(lote.id)}
              onImportar={() => onImportar(lote.id)}
            />
          </span>
        ) : (
        <div className="rodeo-panel__lotes-tags">
          <span className="rodeo-panel__categoria-chip">
            {lote.cantidad_animales} animales
          </span>
          {Object.entries(lote.animales_por_categoria).map(
            ([categoria, cantidad]) => (
              <span key={categoria} className="rodeo-panel__categoria-chip">
                {cantidad}{" "}
                {(
                  CATEGORIA_ANIMAL_LABELS[categoria] ?? categoria
                ).toLowerCase()}
              </span>
            ),
          )}
        </div>
        ),
    },
    {
      key: "pastura",
      header: "Calidad de pastura",
      render: (lote) => {
        const calidad = calidadPasturaPorNdvi(lote.ndvi_promedio);
        const color = colorPorEstadoLote(calidad);
        return (
          <span
            className="rodeo-panel__badge"
            style={{ background: hexConAlpha(color, 0.14), color }}>
            {labelCalidadPastura(calidad)}
          </span>
        );
      },
    },
    {
      key: "hectareas",
      header: "Hectáreas",
      className: "tabla__col-numero",
      render: (lote) => formatearNumero(lote.superficie_ha),
    },
    {
      key: "cc",
      header: "CC prom.",
      className: "tabla__col-numero",
      render: (lote) => {
        const color = colorPorEstadoLote(lote.estado);
        return (
          <span
            className="rodeo-panel__badge"
            style={{ background: hexConAlpha(color, 0.14), color }}>
            {formatCC(lote.cc_promedio, 2)}
          </span>
        );
      },
    },
    {
      key: "acciones",
      header: "",
      className: "rodeo-panel__lotes-acciones",
      render: (lote) => (
        <div className="rodeo-panel__lote-item-acciones">
          <button
            type="button"
            className="rodeo-panel__lote-item-boton"
            aria-label={`Ver detalle de ${lote.nombre}`}
            title="Ver detalle"
            onClick={(event) => {
              event.stopPropagation();
              onVerDetalle(lote.id);
            }}>
            <IconEye size={16} stroke={1.75} />
          </button>
          <button
            type="button"
            className="rodeo-panel__lote-item-boton"
            aria-label={`Renombrar ${lote.nombre}`}
            title="Renombrar"
            onClick={(event) => {
              event.stopPropagation();
              setLoteARenombrar(lote);
            }}>
            <IconPencil size={16} stroke={1.75} />
          </button>
          <button
            type="button"
            className="rodeo-panel__lote-item-boton"
            aria-label={`Editar forma de ${lote.nombre}`}
            title="Editar forma"
            onClick={(event) => {
              event.stopPropagation();
              setLoteAEditarForma(lote);
            }}>
            <IconPolygon size={16} stroke={1.75} />
          </button>
          <button
            type="button"
            className="rodeo-panel__lote-item-boton rodeo-panel__lote-item-boton--danger"
            aria-label={`Eliminar ${lote.nombre}`}
            title="Eliminar"
            onClick={(event) => {
              event.stopPropagation();
              setLoteAEliminar(lote);
            }}>
            <IconTrash size={16} stroke={1.75} />
          </button>
        </div>
      ),
    },
  ];

  const lotesPagina = lotes.slice(
    pagina * TAMANO_PAGINA,
    (pagina + 1) * TAMANO_PAGINA,
  );

  return (
    <div className="rodeo-panel__lotes">
      <Tabla
        columnas={columnas}
        filas={lotesPagina}
        obtenerKey={(lote) => lote.id}
        onFilaClick={(lote) => onSeleccionarLote(lote.id)}
        ariaLabelFila={(lote) => `Seleccionar ${lote.nombre}`}
        mensajeVacio="Todavía no hay lotes creados."
      />

      <Paginador
        pagina={pagina}
        total={lotes.length}
        tamano={TAMANO_PAGINA}
        onChange={setPagina}
      />

      <RenombrarPotreroModal
        key={loteARenombrar?.id}
        lote={loteARenombrar}
        onClose={() => setLoteARenombrar(null)}
        onRenombrado={() => {
          setLoteARenombrar(null);
          onChanged();
        }}
      />

      <EditarFormaPotreroModal
        lote={loteAEditarForma}
        features={features}
        onClose={() => setLoteAEditarForma(null)}
        onGuardado={() => {
          setLoteAEditarForma(null);
          onChanged();
        }}
      />

      <ConfirmacionDialog
        open={loteAEliminar !== null}
        titulo="Eliminar potrero"
        confirmar="Eliminar"
        peligro
        pendiente={isDeleting}
        onClose={() => setLoteAEliminar(null)}
        onConfirm={handleEliminar}>
        Se eliminará el potrero "{loteAEliminar?.nombre}". Si tiene animales o
        servicios asociados, no se va a poder eliminar hasta que los
        reasignes.
      </ConfirmacionDialog>
    </div>
  );
}
