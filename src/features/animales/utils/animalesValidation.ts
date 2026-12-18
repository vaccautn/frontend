import {
  errorCaravana,
  errorEid,
  normalizarCaravana,
} from "@/features/animales/utils/caravana";

export type RodeoNuevoValues = {
  caravana: string;
  eid: string;
  raza: string;
  categoria: string;
  fecha_nacimiento: string;
  lote_id: string;
};

export const initialRodeoNuevoValues: RodeoNuevoValues = {
  caravana: "",
  eid: "",
  raza: "",
  categoria: "",
  fecha_nacimiento: "",
  lote_id: "",
};

export type RodeoNuevoFieldErrors = Partial<
  Record<keyof RodeoNuevoValues, string>
>;

export function validateRodeoNuevoForm(
  values: RodeoNuevoValues,
): RodeoNuevoFieldErrors {
  const errors: RodeoNuevoFieldErrors = {};

  const caravana = validarCaravana(values.caravana);
  if (caravana) {
    errors.caravana = caravana;
  }

  const eid = errorEid(values.eid);
  if (eid) {
    errors.eid = eid;
  }

  if (!values.lote_id) {
    errors.lote_id = "Debes elegir un lote.";
  }

  return errors;
}

export type RodeoEditarValues = {
  caravana: string;
  eid: string;
  raza: string;
  categoria: string;
  fecha_nacimiento: string;
  estado: string;
  observacion: string;
  lote_id: string; // string para el input, se convierte a number | null al enviar
};

export const initialRodeoEditarValues: RodeoEditarValues = {
  caravana: "",
  eid: "",
  raza: "",
  categoria: "",
  fecha_nacimiento: "",
  estado: "",
  observacion: "",
  lote_id: "",
};

export type RodeoEditarFieldErrors = Partial<
  Record<keyof RodeoEditarValues, string>
>;

/** `caravanaOriginal`: la que tiene el animal. Si no cambia, no se valida su formato:
 * así se pueden seguir editando los animales cargados con el formato anterior. */
export function validateRodeoEditarForm(
  values: RodeoEditarValues,
  caravanaOriginal: string | null = null,
): RodeoEditarFieldErrors {
  const errors: RodeoEditarFieldErrors = {};
  const caravana = validarCaravana(values.caravana, caravanaOriginal);
  if (caravana) {
    errors.caravana = caravana;
  }

  const eid = errorEid(values.eid);
  if (eid) {
    errors.eid = eid;
  }

  if (!values.categoria) {
    errors.categoria = "La categoría es obligatoria.";
  }

  if (values.fecha_nacimiento) {
    const hoy = new Date();
    hoy.setHours(0, 0, 0, 0);
    const fechaNac = new Date(values.fecha_nacimiento);
    if (fechaNac > hoy) {
      errors.fecha_nacimiento = "La fecha de nacimiento no puede ser futura.";
    }
  }

  if (!values.estado) {
    errors.estado = "El estado es obligatorio.";
  }

  if (!values.lote_id) {
    errors.lote_id = "Debes elegir un lote.";
  }

  return errors;
}

export function validarCaravana(
  valor: string,
  caravanaOriginal: string | null = null,
): string | null {
  if (!valor.trim()) return "El ID de caravana es obligatorio.";
  const caravana = normalizarCaravana(valor);
  if (caravanaOriginal !== null && caravana === caravanaOriginal) return null;
  return errorCaravana(caravana);
}
