import { useEffect, useState, type ComponentProps } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { getCiclo, getCiclos } from "@/features/ciclo/cicloService";
import { diaDe } from "@/features/ciclo/fechas";
import { SesionDetalle } from "@/features/sesiones/components/SesionDetalle";
import { getSesion } from "@/features/sesiones/services/sesionesService";
import "@/features/sesiones/components/sesiones.css";

type CicloDeSesion = ComponentProps<typeof SesionDetalle>["ciclo"];

/** Detalle de una sesión, colgado de su ciclo (migas y comparación con el
 * mismo momento del ciclo anterior). */
export function SesionDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [ciclo, setCiclo] = useState<CicloDeSesion>();

  useEffect(() => {
    let activo = true;
    Promise.all([getSesion(Number(id)), getCiclos()])
      .then(([sesion, ciclos]) => {
        const dia = diaDe(sesion.fecha_inicio);
        const delCiclo = ciclos.find((c) => diaDe(c.fecha_inicio) <= dia && dia <= diaDe(c.fecha_tacto));
        return delCiclo ? getCiclo(delCiclo.id) : null;
      })
      .then((detalle) => activo && detalle && setCiclo({ ...detalle.ciclo, anterior: detalle.anterior }))
      .catch(() => undefined); // Sin ciclo la sesión se ve igual, sin migas.
    return () => {
      activo = false;
    };
  }, [id]);

  return (
    <SesionDetalle
      sesionId={Number(id)}
      ciclo={ciclo}
      onEliminada={() => navigate(ciclo ? `/ciclo/${ciclo.id}/sesiones` : "/ciclo/sesiones")}
    />
  );
}
