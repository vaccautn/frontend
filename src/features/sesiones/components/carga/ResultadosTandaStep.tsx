import { useEffect, useRef } from "react";
import { getAnimal } from "@/features/animales/services/animalesService";
import type { Animal, EntradasSesionRead } from "@/features/animales/types";
import type { AnalisisVideoCompleto } from "@/features/sesiones/types/analisisVideo";
import { formatCC } from "@/features/configuracion/escalaCC";

const caravanaDe = (animal: Animal) => animal.caravana ?? `#${animal.id}`;

const LABEL_CC_ESTADO: Record<string, string> = {
  APLICADA: "CC aplicada",
  CONSERVADA: "Se conservó el valor manual",
  SIN_CC: "Sin CC",
};

const LABEL_IMAGEN_ESTADO: Record<string, string> = {
  PENDIENTE: "Imagen pendiente",
  GUARDADA: "Imagen guardada",
  SIN_IMAGEN: "Sin imagen",
  ERROR: "Error al guardar la imagen",
};

/** Códigos crudos del pipeline de IA (ver `PASSAGE_WARNINGS` en el repo IA y
 * `CODIGOS_ADVERTENCIA_IA` en vacca-backend) traducidos a texto legible —
 * misma redacción que ya usa la UI de prueba del propio repo IA
 * (`web/src/components.jsx`), para no inventar una segunda traducción. */
// const LABEL_ADVERTENCIA: Record<string, string> = {
//   duplicate_track_id_unresolved:
//     "Hay identificadores de trayectoria duplicados; la atribución no se resolvió.",
//   invalid_confidence_unresolved:
//     "La confianza no fue válida para resolver la atribución.",
//   missing_incumbent_attribution_unresolved:
//     "No se pudo resolver la atribución a partir de la referencia previa.",
//   possible_track_id_reuse_unresolved:
//     "Un identificador de trayectoria podría haberse reutilizado; no se resolvió.",
//   missing_incumbent_reference_unavailable_or_stale:
//     "La referencia previa no está disponible o es antigua; la atribución sigue sin resolverse.",
//   ambiguous_dominance_unresolved:
//     "La evidencia fue ambigua; no se resolvió la atribución.",
//   finalized_track_reentry_unresolved:
//     "La reaparición de un animal tras perderse de la cámara no se pudo atribuir.",
//   possible_fragment_identity_unresolved:
//     "La posible continuidad entre dos pasajes sigue sin resolverse.",
//   recovery_confirmation_exceeds_gap_at_sample_rate:
//     "La confirmación excede el intervalo de recuperación; no se resolvió la atribución.",
//   untracked_detection_attribution_unresolved:
//     "Hay detecciones cuya atribución a un pasaje no se resolvió.",
//   cantidad_pasajes_distinta_a_entradas:
//     "La cantidad de pasajes detectados no coincide con los animales registrados.",
//   sin_pasajes: "No se detectó ningún pasaje en el video.",
// };

const LABEL_MOTIVO: Record<string, string> = {
  imagen_ia_no_admitida: "La IA no pudo guardar la imagen de este pasaje.",
  sin_cc_ni_imagen: "No se obtuvo CC ni imagen para este pasaje.",
};

/** Revisión de resultados de una tanda ya analizada: una tarjeta por cada
 * pasaje detectado por la IA, cruzando `resultados[]` (que no trae CC ni
 * caravana) contra `entradasSesion.items` (que sí los tiene) por
 * `evaluacion_id`. No existía ninguna pantalla así antes de este cambio —
 * `resultados[]`/`imagen_url`/`advertencias` ya estaban en el tipo pero
 * ninguna UI los mostraba. */
export function ResultadosTandaStep({
  analisis,
  entradasSesion,
  animalesPorId,
  onAnimalResuelto,
}: {
  analisis: AnalisisVideoCompleto;
  entradasSesion: EntradasSesionRead;
  animalesPorId: Map<number, Animal>;
  onAnimalResuelto: (animal: Animal) => void;
}) {
  const porEvaluacionId = new Map(
    entradasSesion.items.map((item) => [item.id, item]),
  );
  const pedidosEnVuelo = useRef<Set<number>>(new Set());

  useEffect(() => {
    const faltantes = analisis.resultados
      .map((r) => r.animal_id)
      .filter((id): id is number => id !== null)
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
  }, [analisis, animalesPorId, onAnimalResuelto]);

  const resultadosOrdenados = [...analisis.resultados].sort(
    (a, b) => a.posicion - b.posicion,
  );

  return (
    <div className="resultados-tanda">
      <div className="resultados-tanda__encabezado">
        <h2>Resultado de la tanda</h2>
        <p className="resultados-tanda__ayuda">
          {analisis.aplicados_count} de {analisis.entradas_count} se aplicaron
          automáticamente. Revisá cada uno antes de finalizar la carga.
        </p>
      </div>

      {/* {analisis.advertencias.length > 0 && (
        <div className="resultados-tanda__advertencias">
          <strong>Avisos de la IA</strong>
          <ul>
            {analisis.advertencias.map((advertencia) => (
              <li key={advertencia}>
                {LABEL_ADVERTENCIA[advertencia] ?? advertencia}
              </li>
            ))}
          </ul>
        </div>
      )} */}

      {(analisis.animales_sin_pasaje.length > 0 ||
        analisis.pasajes_sin_asignar.length > 0) && (
        <p className="resultados-tanda__nota">
          {analisis.animales_sin_pasaje.length > 0 &&
            `${analisis.animales_sin_pasaje.length} animal(es) registrados no tuvieron un pasaje detectado. `}
          {analisis.pasajes_sin_asignar.length > 0 &&
            `${analisis.pasajes_sin_asignar.length} pasaje(s) detectados no se pudieron asignar a un animal.`}
        </p>
      )}

      <ol className="resultados-tanda__lista">
        {resultadosOrdenados.map((resultado) => {
          const evaluacion = resultado.evaluacion_id
            ? porEvaluacionId.get(resultado.evaluacion_id)
            : undefined;
          const animal = resultado.animal_id
            ? animalesPorId.get(resultado.animal_id)
            : undefined;
          return (
            <li key={resultado.sequence} className="resultados-tanda__fila">
              <span className="resultados-tanda__posicion">
                #{resultado.posicion}
              </span>
              {resultado.imagen_url ? (
                <img
                  className="resultados-tanda__imagen"
                  src={resultado.imagen_url}
                  alt={`Pasaje ${resultado.sequence}`}
                />
              ) : (
                <span className="resultados-tanda__imagen resultados-tanda__imagen--vacia">
                  Sin imagen
                </span>
              )}
              <span className="resultados-tanda__texto">
                <span className="resultados-tanda__caravana">
                  {animal
                    ? caravanaDe(animal)
                    : resultado.animal_id
                      ? `#${resultado.animal_id}`
                      : "Sin asignar"}
                </span>
                <span className="resultados-tanda__cc">
                  {evaluacion?.valor_cc != null
                    ? `CC ${formatCC(evaluacion.valor_cc)}`
                    : "Sin CC"}
                </span>
                <span
                  className={`resultados-tanda__badge resultados-tanda__badge--${resultado.cc_estado.toLowerCase()}`}>
                  {LABEL_CC_ESTADO[resultado.cc_estado] ?? resultado.cc_estado}
                </span>
                <span className="resultados-tanda__imagen-estado">
                  {LABEL_IMAGEN_ESTADO[resultado.imagen_estado] ??
                    resultado.imagen_estado}
                </span>
                {resultado.motivo && (
                  <span className="resultados-tanda__motivo">
                    {LABEL_MOTIVO[resultado.motivo] ?? resultado.motivo}
                  </span>
                )}
              </span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
