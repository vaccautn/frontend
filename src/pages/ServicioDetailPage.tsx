import { useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { getServicio } from "@/features/servicios/services/serviciosService";
import { EsqueletoPagina } from "@/components/ui/EsqueletoPagina";

/** El servicio vive en la pestaña "Servicio y tacto" de su ciclo. Esta ruta
 * queda para los links existentes: lleva al ciclo del servicio con ese
 * servicio elegido. */
export function ServicioDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  useEffect(() => {
    let activo = true;
    getServicio(Number(id))
      .then((servicio) => {
        if (!activo) return;
        const ciclo = servicio.ciclo_id ? `/ciclo/${servicio.ciclo_id}` : "/ciclo";
        navigate(`${ciclo}/servicio?servicio=${servicio.id}`, { replace: true });
      })
      .catch(() => activo && navigate("/ciclo/servicio", { replace: true }));
    return () => {
      activo = false;
    };
  }, [id, navigate]);

  return <EsqueletoPagina />;
}
