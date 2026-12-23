import { useEvaluacionesFiltradas } from "./EvaluacionesFiltros";
import { Fragment, useEffect, useState } from "react";
import { Portal, Skeleton, Table } from "@chakra-ui/react";
import { IconChevronDown, IconPencil, IconX } from "@tabler/icons-react";
import { getImagenesEvaluacion } from "@/features/animales/services/animalesService";
import type {
  EvaluacionCC,
  EvidenciaImagenRead,
} from "@/features/animales/types";
import { formatFechaDeTimestamp } from "@/features/animales/utils/formatDate";
import { NIVEL_CC_HEX, nivelCC } from "@/features/animales/utils/ccColor";
import { formatCC } from "@/features/configuracion/escalaCC";

type AnimalEvaluacionesTableProps = {
  evaluaciones: EvaluacionCC[];
  onEdit: (evaluacion: EvaluacionCC) => void;
};

export function AnimalEvaluacionesTable({
  evaluaciones,
  onEdit,
}: AnimalEvaluacionesTableProps) {
  const { filtradas, filtros } = useEvaluacionesFiltradas(evaluaciones);
  const [expandedId, setExpandedId] = useState<number | null>(null);

  const toggleRow = (id: number) => {
    setExpandedId((current) => (current === id ? null : id));
  };

  return (
    // Mismo estilo que la tabla de animales de Rodeo: tarjeta, resumen arriba
    // y CC como número en el color del semáforo.
    <div className="animales-table__wrapper animal-evaluaciones-table__wrapper">
      <div className="animales-table__summary">
        <div>
          <span className="animales-table__summary-label">
            Evaluaciones registradas
          </span>
          <strong>{evaluaciones.length}</strong>
        </div>
        <div>
          <span className="animales-table__summary-label">
            Última evaluación
          </span>
          <strong>
            {evaluaciones.length > 0
              ? formatFechaDeTimestamp(evaluaciones[0].fecha)
              : "—"}
          </strong>
        </div>
      </div>

      {filtros}
      {filtradas.length === 0 && (
        <p role="status">No hay evaluaciones con estos filtros.</p>
      )}
      <Table.Root
        className="animales-table animal-evaluaciones-table"
        interactive
      >
        <Table.Header>
          <Table.Row>
            <Table.ColumnHeader>CC</Table.ColumnHeader>
            <Table.ColumnHeader>Fecha</Table.ColumnHeader>
            <Table.ColumnHeader>Observaciones</Table.ColumnHeader>
            <Table.ColumnHeader className="animal-evaluaciones-table__col-toggle" />
          </Table.Row>
        </Table.Header>
        <Table.Body>
          {filtradas.map((evaluacion) => {
            const isExpanded = expandedId === evaluacion.id;

            return (
              <Fragment key={evaluacion.id}>
                <Table.Row
                  className={`animales-table__row animal-evaluaciones-table__row${
                    isExpanded
                      ? " animal-evaluaciones-table__row--expanded"
                      : ""
                  }`}
                  tabIndex={0}
                  role="button"
                  aria-expanded={isExpanded}
                  aria-label={`Ver detalle de la evaluación del ${formatFechaDeTimestamp(evaluacion.fecha)}`}
                  onClick={() => toggleRow(evaluacion.id)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter" || event.key === " ") {
                      event.preventDefault();
                      toggleRow(evaluacion.id);
                    }
                  }}
                >
                  <Table.Cell
                    style={{
                      fontWeight: 700,
                      color:
                        evaluacion.valor_cc === null
                          ? undefined
                          : NIVEL_CC_HEX[
                              nivelCC(evaluacion.valor_cc, evaluacion.fecha)
                            ],
                    }}
                  >
                    {evaluacion.valor_cc === null
                      ? "Pendiente de CC"
                      : formatCC(evaluacion.valor_cc, 1)}
                  </Table.Cell>
                  <Table.Cell>
                    {formatFechaDeTimestamp(evaluacion.fecha)}
                  </Table.Cell>
                  <Table.Cell className="animal-evaluaciones-table__observaciones">
                    {evaluacion.observaciones?.trim() || "Sin observaciones."}
                  </Table.Cell>
                  <Table.Cell className="animal-evaluaciones-table__col-toggle">
                    <IconChevronDown
                      size={16}
                      stroke={1.75}
                      className={`animal-evaluaciones-table__chevron${
                        isExpanded
                          ? " animal-evaluaciones-table__chevron--open"
                          : ""
                      }`}
                    />
                  </Table.Cell>
                </Table.Row>

                {isExpanded && (
                  <Table.Row className="animal-evaluaciones-table__expand-row">
                    <Table.Cell colSpan={4}>
                      <AnimalEvaluacionRowDetail
                        evaluacion={evaluacion}
                        onEdit={() => onEdit(evaluacion)}
                      />
                    </Table.Cell>
                  </Table.Row>
                )}
              </Fragment>
            );
          })}
        </Table.Body>
      </Table.Root>
    </div>
  );
}

type AnimalEvaluacionRowDetailProps = {
  evaluacion: EvaluacionCC;
  onEdit: () => void;
};

function AnimalEvaluacionRowDetail({
  evaluacion,
  onEdit,
}: AnimalEvaluacionRowDetailProps) {
  const [imagenes, setImagenes] = useState<EvidenciaImagenRead[]>([]);
  const [imagenesLoading, setImagenesLoading] = useState(true);
  const [imagenesError, setImagenesError] = useState("");
  const [fullscreenImage, setFullscreenImage] =
    useState<EvidenciaImagenRead | null>(null);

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
        if (isMounted) {
          setImagenesError(
            "No pudimos cargar las imágenes de esta evaluación.",
          );
        }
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

  return (
    <div
      className="animal-evaluaciones-table__detail"
      onClick={(event) => event.stopPropagation()}
      onKeyDown={(event) => event.stopPropagation()}
    >
      <div className="animal-evaluaciones-table__detail-section">
        <span className="animal-evaluaciones-table__detail-label">
          Observaciones
        </span>
        <p>{evaluacion.observaciones?.trim() || "Sin observaciones."}</p>
      </div>

      <div className="animal-evaluaciones-table__detail-section">
        <span className="animal-evaluaciones-table__detail-label">Fotos</span>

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

        {!imagenesLoading && !imagenesError && imagenes.length === 0 && (
          <p className="animal-evaluaciones-table__detail-empty">
            Sin fotos asociadas a esta evaluación.
          </p>
        )}

        {!imagenesLoading && !imagenesError && imagenes.length > 0 && (
          <div className="animal-imagenes__grid animal-evaluaciones-table__detail-imagenes">
            {imagenes.map((imagen) => (
              <button
                key={imagen.id}
                type="button"
                className="animal-imagenes__thumb"
                aria-label="Ver imagen en pantalla completa"
                onClick={() => setFullscreenImage(imagen)}
              >
                <img src={imagen.url} alt="Evidencia visual de la evaluación" />
              </button>
            ))}
          </div>
        )}
      </div>

      <button
        type="button"
        className="animal-evaluaciones-table__detail-edit"
        onClick={onEdit}
      >
        <IconPencil size={14} stroke={1.75} />
        Editar evaluación
      </button>

      {fullscreenImage && (
        <Portal>
          <div
            className="animal-imagenes__lightbox"
            onClick={() => setFullscreenImage(null)}
          >
            <button
              type="button"
              className="animal-imagenes__lightbox-close"
              aria-label="Cerrar"
              onClick={(event) => {
                event.stopPropagation();
                setFullscreenImage(null);
              }}
            >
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
    </div>
  );
}
