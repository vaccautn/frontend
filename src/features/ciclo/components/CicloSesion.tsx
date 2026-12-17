import { useNavigate, useParams } from "react-router-dom";
import { SesionDetalle } from "@/features/sesiones/components/SesionDetalle";
import { useCiclo } from "../indicadores";
import { pasoDeMomento } from "../pasos";

/** Detalle de una sesión dentro del ciclo: cuelga del paso de su momento, que
 * las migas de arriba muestran. */
export function CicloSesion() {
  const { detalle, base, recargar } = useCiclo();
  const { sesionId } = useParams();
  const navigate = useNavigate();
  const paso = pasoDeMomento(detalle.sesiones.find((s) => s.id === Number(sesionId))?.momento);

  return (
    <SesionDetalle
      key={sesionId}
      sesionId={Number(sesionId)}
      ciclo={{ ...detalle.ciclo, anterior: detalle.anterior }}
      onCambio={recargar}
      onEliminada={() => {
        recargar();
        navigate(base + (paso?.ruta ?? ""));
      }}
    />
  );
}
