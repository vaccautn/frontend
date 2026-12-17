import { useNavigate, useSearchParams } from "react-router-dom";
import { Button } from "@chakra-ui/react";
import { DefinirServicio } from "@/features/servicios/components/ciclo/DefinirServicio";
import { ServicioDelCiclo } from "@/features/servicios/components/ciclo/ServicioDelCiclo";
import { ESTADO_SERVICIO_LABELS } from "@/features/servicios/constants";
import "@/features/servicios/components/servicios.css";
import { anioCorto, useCiclo } from "../indicadores";
import { diaDe, estadoEtapa, formatDiaMes } from "../fechas";

/** Pestaña Servicio y tacto: el servicio del ciclo (y sus reservicios), o
 * el formulario para definirlo. ?servicio=ID elige uno; ?definir=1 abre el
 * formulario. */
export function CicloServicio() {
  const { detalle, base, recargar } = useCiclo();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const vigentes = detalle.servicios.filter((s) => s.servicio.estado !== "CANCELADO").map((s) => s.servicio);
  const pedido = Number(params.get("servicio"));
  const elegido =
    vigentes.find((s) => s.id === pedido) ?? vigentes.find((s) => s.servicio_origen_id === null) ?? vigentes[0];
  const etapa = detalle.etapas.find((e) => e.clave === "SERVICIO");
  const pasada = !!etapa && estadoEtapa(etapa.desde, etapa.hasta, detalle.hoy) === "pasada";

  if (params.get("definir") === "1" && etapa) {
    // Si el inicio planificado ya pasó, arranca hoy y dura lo mismo.
    const inicio = diaDe(detalle.hoy) > diaDe(etapa.desde) ? detalle.hoy : etapa.desde;
    const fin = new Date((diaDe(inicio) + diaDe(etapa.hasta) - diaDe(etapa.desde)) * 86_400_000)
      .toISOString()
      .slice(0, 10);
    return (
      <DefinirServicio
        cicloId={detalle.ciclo.id}
        nombrePorDefecto={`Servicio ${anioCorto(detalle.ciclo.anio)}`}
        inicio={inicio}
        fin={fin}
        onCancelar={() => setParams({}, { replace: true })}
        onDefinido={(id) => {
          recargar();
          setParams({ servicio: String(id) }, { replace: true });
        }}
      />
    );
  }

  if (!elegido) {
    return pasada ? (
      <div className="ciclo-paso ciclo-paso--neutro">
        <div className="ciclo-paso__texto">
          <strong>No se registró servicio en este ciclo</strong>
          <span>El servicio estaba planificado del {etapa && `${formatDiaMes(etapa.desde)} al ${formatDiaMes(etapa.hasta)}`}.</span>
        </div>
      </div>
    ) : (
      <div className="ciclo-paso ciclo-paso--tarea">
        <span className="ciclo-etapa__chip ciclo-etapa__chip--tarea">Sin definir</span>
        <div className="ciclo-paso__texto">
          <strong>Falta definir el servicio</strong>
          <span>
            {etapa && `Planificado para el ${formatDiaMes(etapa.desde)}. `}Elegí qué lotes van: entran los animales que
            estén en ellos cuando arranque.
          </span>
        </div>
        <Button size="md" colorPalette="brand" onClick={() => setParams({ definir: "1" }, { replace: true })}>
          Definir servicio
        </Button>
      </div>
    );
  }

  return (
    <>
      {vigentes.length > 1 && (
        <nav className="servicios-del-ciclo" aria-label="Servicios del ciclo">
          {vigentes.map((s) => (
            <button
              key={s.id}
              type="button"
              aria-current={s.id === elegido.id ? "true" : undefined}
              className={`servicios-del-ciclo__item${s.id === elegido.id ? " servicios-del-ciclo__item--activo" : ""}`}
              onClick={() => setParams({ servicio: String(s.id) }, { replace: true })}>
              {s.nombre || (s.servicio_origen_id ? "Reservicio" : "Servicio")}
              <small>{ESTADO_SERVICIO_LABELS[s.estado]}</small>
            </button>
          ))}
        </nav>
      )}
      <ServicioDelCiclo
        key={elegido.id}
        servicioId={elegido.id}
        tactoInicial={params.get("tacto") === "1"}
        onAgregarServicio={() => setParams({ definir: "1" }, { replace: true })}
        onEliminado={() => navigate(`${base}/servicio`, { replace: true })}
      />
    </>
  );
}
