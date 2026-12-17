import { useNavigate, useParams } from "react-router-dom";
import { SesionDetalle } from "@/features/sesiones/components/SesionDetalle";
import { useCiclo } from "../indicadores";
import { pasoDeMomento } from "../pasos";

/** Detalle de una sesión dentro del ciclo: arriba sigue el ciclo y queda
 * marcado el paso de su momento. */
export function CicloSesion() {
  const { detalle, base, recargar } = useCiclo();
  const { sesionId } = useParams();
  const navigate = useNavigate();
  const paso = pasoDeMomento(detalle.sesiones.find((s) => s.id === Number(sesionId))?.momento);
  const volver = paso
    ? { to: base + paso.ruta, label: `Volver a ${paso.nombre}` }
    : { to: base, label: "Volver al resumen" };

  return (
    <SesionDetalle
      key={sesionId}
      sesionId={Number(sesionId)}
      ciclo={{ ...detalle.ciclo, anterior: detalle.anterior }}
      volver={volver}
      onCambio={recargar}
      onEliminada={() => {
        recargar();
        navigate(volver.to);
      }}
    />
  );
}

