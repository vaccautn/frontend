import { useEffect, useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import { getCiclos } from "@/features/ciclo/cicloService";
import { diaDe } from "@/features/ciclo/fechas";
import { SesionDetalle } from "@/features/sesiones/components/SesionDetalle";
import { getSesion } from "@/features/sesiones/services/sesionesService";
import { EsqueletoPagina } from "@/components/ui/EsqueletoPagina";

/** /sesiones/:id: la sesión vive dentro de su ciclo, así que lleva ahí
 * (/ciclo/:ciclo/sesiones/:id). Si no cae en ningún ciclo, se muestra sola. */
export function SesionDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { hash } = useLocation();
  const navigate = useNavigate();
  const [sinCiclo, setSinCiclo] = useState(false);

  useEffect(() => {
    let activo = true;
    Promise.all([getSesion(Number(id)), getCiclos()])
      .then(([sesion, ciclos]) => {
        if (!activo) return;
        const dia = diaDe(sesion.fecha_inicio);
        const delCiclo = ciclos.find((c) => diaDe(c.fecha_inicio) <= dia && dia <= diaDe(c.fecha_tacto));
        if (delCiclo) navigate(`/ciclo/${delCiclo.id}/sesiones/${id}${hash}`, { replace: true });
        else setSinCiclo(true);
      })
      .catch(() => activo && setSinCiclo(true)); // SesionDetalle muestra el error.
    return () => {
      activo = false;
    };
  }, [id, hash, navigate]);

  if (!sinCiclo) return <EsqueletoPagina />;
  return <SesionDetalle sesionId={Number(id)} onEliminada={() => navigate("/ciclo")} />;
}
