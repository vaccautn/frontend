import { Link, useNavigate } from "react-router-dom";
import { Button } from "@chakra-ui/react";
import { IconChevronRight } from "@tabler/icons-react";
import { Indicador, IndicadorCC } from "./Indicador";
import { delta, useCiclo } from "../indicadores";
import { diaDe, formatDiaMes, formatRango, relativoA } from "../fechas";
import { PASOS, estadoPaso, pasoDeMomento, rangoPaso } from "../pasos";
import { useIniciarSesion } from "../useIniciarSesion";

/** Resumen, debajo del Gantt: lo que toca hacer ahora y los indicadores del ciclo. */
export function CicloResumen() {
  const { detalle } = useCiclo();
  const { anterior, indicadores } = detalle;
  const { prenez } = indicadores;

  return (
    <>
      <AhoraEnElCiclo />

      <div className="ciclo__indicadores">
        <Indicador titulo="Vientres en el rodeo" valor={String(detalle.vientres_activos)} pie="Vaquillas y vacas activas" />
        <IndicadorCC titulo="CC pre-parto" actual={indicadores.cc_preparto} anterior={anterior?.cc_preparto} anio={anterior?.anio} />
        <IndicadorCC titulo="CC pre-servicio" actual={indicadores.cc_preservicio} anterior={anterior?.cc_preservicio} anio={anterior?.anio} />
        <Indicador
          titulo="Preñez"
          valor={prenez.porcentaje === null ? "—" : `${prenez.porcentaje}%`}
          pie={
            prenez.porcentaje === null
              ? prenez.pendientes > 0
                ? `${prenez.pendientes} sin diagnóstico`
                : "Sin diagnósticos"
              : `${prenez.prenadas} preñadas${prenez.cabeza ? ` (${prenez.cabeza} de cabeza)` : ""} · ${prenez.vacias} vacías${
                  prenez.pendientes ? ` · ${prenez.pendientes} sin diagnóstico` : ""
                }`
          }
          delta={
            anterior?.prenez.porcentaje != null && prenez.porcentaje !== null
              ? delta(prenez.porcentaje - anterior.prenez.porcentaje, " pts", 1, anterior.anio)
              : undefined
          }
        />
      </div>

    </>
  );
}

type Accion = {
  /** Etapa a la que pertenece: su nombre lleva a la pestaña. */
  etapa: { nombre: string; ruta: string };
  titulo: string;
  detalle: string;
  boton: string;
  /** Ruta a la que lleva el botón; si no, `hacer`. */
  ir?: string;
  hacer?: () => void;
  principal: boolean;
};

/** Llamado a la acción del Resumen: lo que se carga en la etapa en curso,
 * con un botón que lleva directo a hacerlo. Si no hay ninguna en curso, la
 * próxima. */
function AhoraEnElCiclo() {
  const { detalle, base } = useCiclo();
  const navigate = useNavigate();
  const { iniciar, iniciando, dialogo } = useIniciarSesion();
  const { hoy, sesiones, servicios } = detalle;
  const enCarga = sesiones.find((s) => s.estado === "ABIERTA");
  const enCurso = PASOS.filter((p) => estadoPaso(p, detalle) === "actual");
  const acciones: Accion[] = [];
  // Una sesión en carga va primero, sea del momento que sea.
  if (enCarga) {
    acciones.push({
      etapa: pasoDeMomento(enCarga.momento) ?? { nombre: "Sesión de CC", ruta: "" },
      titulo: `Sesión del ${formatDiaMes(enCarga.fecha_inicio)} en carga`,
      detalle: `${enCarga.evaluaciones} ${enCarga.evaluaciones === 1 ? "evaluación confirmada" : "evaluaciones confirmadas"}.`,
      boton: "Continuar carga",
      ir: `/sesiones/${enCarga.id}/cargar`,
      principal: true,
    });
  }

  for (const paso of enCurso) {
    const rango = rangoPaso(paso, detalle)!;
    if (paso.momento) {
      if (!enCarga) {
        const hechas = sesiones.filter((s) => s.momento === paso.momento && s.estado !== "ABIERTA").length;
        acciones.push({
          etapa: paso,
          titulo: `Cargar la ${paso.nombre}`,
          detalle: hechas ? `${hechas} ${hechas === 1 ? "sesión cerrada" : "sesiones cerradas"} en este ciclo.` : "Todavía no hay sesiones de este momento.",
          boton: "Iniciar sesión",
          hacer: iniciar,
          principal: true,
        });
      }
    } else if (paso.etapas.includes("PARICION")) {
      acciones.push({
        etapa: paso,
        titulo: "Cargar los partos",
        detalle: `Parición estimada ${formatRango(rango.desde, rango.hasta)}.`,
        boton: "Registrar parto",
        ir: `${base}${paso.ruta}?registrar=1`,
        principal: true,
      });
    } else {
      const vigentes = servicios.filter((s) => s.servicio.estado !== "CANCELADO");
      const servicio = detalle.etapas.find((e) => e.clave === "SERVICIO");
      const tactoPendiente = vigentes.find(
        (s) => s.pendientes > 0 && (s.servicio.estado === "FINALIZADO" || (servicio && diaDe(hoy) > diaDe(servicio.hasta))),
      );
      if (!vigentes.length) {
        acciones.push({
          etapa: paso,
          titulo: "Falta definir el servicio",
          detalle: "Elegí qué lotes van: entran los animales que estén en ellos cuando arranque.",
          boton: "Definir servicio",
          ir: `${base}${paso.ruta}?definir=1`,
          principal: true,
        });
      } else if (tactoPendiente) {
        acciones.push({
          etapa: paso,
          titulo: "Cargar el tacto",
          detalle: `${tactoPendiente.pendientes} ${tactoPendiente.pendientes === 1 ? "vaca" : "vacas"} sin diagnóstico en ${tactoPendiente.servicio.nombre || "el servicio"}.`,
          boton: "Cargar tacto",
          ir: `${base}${paso.ruta}?servicio=${tactoPendiente.servicio.id}&tacto=1`,
          principal: true,
        });
      } else {
        const tacto = detalle.etapas.find((e) => e.clave === "TACTO");
        const enServicio = vigentes.filter((s) => s.servicio.estado === "EN_CURSO");
        acciones.push({
          etapa: paso,
          titulo: enServicio.length
            ? `${enServicio.length === 1 ? "Servicio en curso" : `${enServicio.length} servicios en curso`}`
            : "Servicio sin tacto pendiente",
          detalle: tacto ? `El tacto queda planificado para el ${formatDiaMes(tacto.desde)} (${relativoA(tacto.desde, hoy)}).` : "",
          boton: "Ver servicio",
          ir: `${base}${paso.ruta}`,
          principal: false,
        });
      }
    }
  }

  if (!acciones.length) {
    const proximo = PASOS.find((p) => estadoPaso(p, detalle) === "proxima");
    if (!proximo) return null;
    const rango = rangoPaso(proximo, detalle)!;
    acciones.push({
      etapa: proximo,
      titulo: `Sigue ${proximo.nombre}`,
      detalle: `Arranca el ${formatDiaMes(rango.desde)} (${relativoA(rango.desde, hoy)}).`,
      boton: "Ver etapa",
      ir: `${base}${proximo.ruta}`,
      principal: false,
    });
  }

  return (
    <section className="ciclo-ahora" aria-labelledby="ciclo-ahora">
      <h2 id="ciclo-ahora" className="ciclo__eyebrow">
        {enCurso.length ? "Ahora en el ciclo" : "Lo que viene"}
      </h2>
      {acciones.map((accion) => (
        <div key={accion.etapa.ruta + accion.titulo} className="ciclo-ahora__fila">
          <Link to={base + accion.etapa.ruta} className="ciclo-ahora__etapa">
            {enCurso.length > 0 && <span className="ciclo-tabs__punto" aria-hidden />}
            {accion.etapa.nombre}
            <IconChevronRight size={14} stroke={2.25} aria-hidden />
          </Link>
          <div className="ciclo-paso__texto">
            <strong>{accion.titulo}</strong>
            {accion.detalle && <span>{accion.detalle}</span>}
          </div>
          <Button
            size="md"
            colorPalette={accion.principal ? "brand" : undefined}
            variant={accion.principal ? "solid" : "outline"}
            bg={accion.principal ? undefined : "var(--panel)"}
            loading={!accion.ir && iniciando}
            onClick={() => (accion.ir ? navigate(accion.ir) : accion.hacer?.())}>
            {accion.boton}
          </Button>
        </div>
      ))}
      {dialogo}
    </section>
  );
}
