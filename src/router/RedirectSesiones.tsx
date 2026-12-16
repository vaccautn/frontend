import { Navigate, useSearchParams } from "react-router-dom";

/** /sesiones pasó a ser una pestaña del ciclo; /sesiones?sesion=ID, el detalle. */
export function RedirectSesiones() {
  const [searchParams] = useSearchParams();
  const id = searchParams.get("sesion");
  return <Navigate to={id ? `/sesiones/${id}` : "/ciclo/sesiones"} replace />;
}
