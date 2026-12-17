import { Navigate } from "react-router-dom";
import { useCiclo } from "../indicadores";
import { pasoDeSesiones } from "../pasos";

/** /ciclo/sesiones era una pestaña; ahora lleva al paso de CC que toca. */
export function RedirectSesionesDelCiclo() {
  const { detalle, base } = useCiclo();
  return <Navigate to={base + pasoDeSesiones(detalle).ruta} replace />;
}
