import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import { Button, Dialog, Menu, NativeSelect, Portal } from "@chakra-ui/react";
import { IconDots, IconX } from "@tabler/icons-react";
import { toast } from "react-toastify";
import { CATEGORIA_ANIMAL_LABELS } from "@/features/animales/constants";
import { normalizeBackendDetail } from "@/features/auth";
import { Indicador, IndicadorCC } from "@/features/ciclo/components/Indicador";
import { delta, useCiclo } from "@/features/ciclo/indicadores";
import { diaDe, formatDiaMes } from "@/features/ciclo/fechas";
import { RecomendacionesPanel } from "@/features/recomendaciones/components/RecomendacionesPanel";
import { getRecomendacionesServicio } from "@/features/recomendaciones/services/recomendacionesService";
import type { AptitudVaca } from "@/features/recomendaciones/types";
import { ApiError } from "@/services/httpClient";
import { ESTADO_SERVICIO_LABELS } from "../../constants";
import { useServicioDetalleExtra } from "../../hooks/useServicioDetalleExtra";
import { useServicioResumen } from "../../hooks/useServicioResumen";
import {
  actualizarServicio,
  asociarLoteServicio,
  desasociarLoteServicio,
  eliminarServicio,
} from "../../services/serviciosService";
import type { ParticipanteServicio, ServicioRead } from "../../types";
import { esPrenada, esVacia } from "../../utils/diagnostico";
import { calcularFaseServicio, labelFase } from "../../utils/faseServicio";
import { ServicioTorosTabla } from "../detail/ServicioTorosTabla";
import { ServicioDatosDialog } from "./ServicioDatosDialog";
import { VientresTabla } from "./VientresTabla";

/** Días de CC previos al servicio que se miran, igual que el resto de la app. */
const DIAS_CC = 30;

const plural = (n: number, uno: string, varios: string) => `${n} ${n === 1 ? uno : varios}`;
const porcentaje = (parte: number, total: number) => Math.round((100 * parte) / total);

type Props = {
  servicioId: number;
  onAgregarServicio: () => void;
  onEliminado: () => void;
};

/** Un servicio del ciclo: próximo paso, indicadores, línea con cabeza,
 * cuerpo y cola, medidas pre-servicio, vientres (con el tacto) y toros. */
export function ServicioDelCiclo({ servicioId, onAgregarServicio, onEliminado }: Props) {
  const navigate = useNavigate();
  const { detalle, recargar } = useCiclo();
  const resumen = useServicioResumen(servicioId);
  const servicio = resumen.servicio;
  const extra = useServicioDetalleExtra(servicioId, servicio?.servicio_origen_id ?? null);
  const [aptitudes, setAptitudes] = useState<AptitudVaca[]>([]);
  const [aptitudesCargando, setAptitudesCargando] = useState(true);
  const [aptitudesError, setAptitudesError] = useState("");
  const [tacto, setTacto] = useState(false);
  const [editandoDatos, setEditandoDatos] = useState(false);
  const [editandoLotes, setEditandoLotes] = useState(false);
  const [eliminando, setEliminando] = useState<"pregunta" | "borrando" | null>(null);
  const [cambiandoEstado, setCambiandoEstado] = useState(false);

  const cargarAptitudes = useCallback(() => {
    setAptitudesError("");
    getRecomendacionesServicio(servicioId, DIAS_CC)
      .then((datos) => setAptitudes(datos.vacas))
      .catch(() => setAptitudesError("No se pudieron cargar las CC pre-servicio."))
      .finally(() => setAptitudesCargando(false));
  }, [servicioId]);

  useEffect(() => {
    const timer = window.setTimeout(cargarAptitudes, 0);
    return () => window.clearTimeout(timer);
  }, [cargarAptitudes, resumen.participantes]);

  const aptitudPorAnimal = useMemo(() => new Map(aptitudes.map((a) => [a.animal.id, a])), [aptitudes]);
  const reservicioPorId = useMemo(() => new Map(extra.reservicios.map((r) => [r.id, r])), [extra.reservicios]);

  if (resumen.status === "loading" || resumen.status === "idle") return <p role="status">Cargando servicio…</p>;
  if (resumen.status === "error" || !servicio) {
    return (
      <p className="status-message error" role="alert">
        {resumen.errorMessage || "No se pudo cargar el servicio."}
      </p>
    );
  }

  const { participantes, toros, lotes } = resumen;
  const planificado = servicio.estado === "PLANIFICADO";
  const vigentes = participantes.filter((p) => p.reservicio_id === null);
  const prenadas = participantes.filter((p) => esPrenada(p.resultado));
  const cabeza = prenadas.filter((p) => p.resultado.tipo_prenez === "CABEZA").length;
  const vacias = participantes.filter((p) => esVacia(p.resultado)).length;
  // Con parto ya no hace falta tacto: el parto prueba la preñez.
  const sinTacto = vigentes.filter((p) => p.resultado.estado === "PENDIENTE" && !p.resultado.resultado_parto).length;
  const vaciasSinReservicio = participantes.filter(
    (p) => p.resultado.estado === "VACIA" && p.reservicio_id === null,
  ).length;
  const diagnosticadas = prenadas.length + vacias;
  const prenez = diagnosticadas ? porcentaje(prenadas.length, diagnosticadas) : null;
  const torosActivos = toros.filter((t) => t.participacion.estado === "EN_SERVICIO").length;
  const repuestos = toros.filter((t) => t.participacion.estado === "REPUESTO").length;
  const vientres = planificado ? resumen.cantidadVacas : participantes.length;
  const lotesVientres = lotes?.vientres ?? [];
  const nombresLotes = lotesVientres.map((l) => l.nombre).join(", ");
  const conRecomendacion = aptitudes.filter((a) => a.recomendaciones.length > 0);
  const aceptadas = conRecomendacion.filter((a) => a.recomendaciones.some((r) => r.estado === "ACEPTADA")).length;
  const sinDecidir = conRecomendacion.filter((a) => a.recomendaciones.some((r) => r.estado === "PENDIENTE")).length;
  const anterior = detalle.anterior;

  const vistaPrevia = planificado
    ? lotesVientres.flatMap((lote) =>
        (resumen.animalesPorLoteId.get(lote.id) ?? [])
          .filter((a) => a.estado === "ACTIVO")
          .map((animal) => ({ animal, lote: lote.nombre })),
      )
    : null;

  const actualizar = (s: ServicioRead) => {
    resumen.setServicio(s);
    recargar();
  };

  const cambiarEstado = async (estado: "CERRADO" | "FINALIZADO") => {
    setCambiandoEstado(true);
    try {
      actualizar(await actualizarServicio(servicio.id, { estado }));
      toast.success(estado === "CERRADO" ? "Servicio cerrado." : "Servicio reabierto.");
    } catch (err) {
      toast.error(err instanceof ApiError ? normalizeBackendDetail(err.detail) : "No se pudo cambiar el estado.");
    } finally {
      setCambiandoEstado(false);
    }
  };

  const eliminar = async () => {
    setEliminando("borrando");
    try {
      await eliminarServicio(servicio.id);
      toast.success("Servicio eliminado.");
      recargar();
      onEliminado();
    } catch (err) {
      toast.error(err instanceof ApiError ? normalizeBackendDetail(err.detail) : "No se pudo eliminar el servicio.");
      setEliminando(null);
    }
  };

  const terminarTacto = (actualizados?: ParticipanteServicio[]) => {
    setTacto(false);
    if (actualizados) {
      resumen.setParticipantes(actualizados);
      recargar();
    }
  };

  const fase = servicio.fecha_fin
    ? calcularFaseServicio(servicio.fecha_inicio, servicio.fecha_fin, fechaLocal(detalle.hoy))
    : null;
  const puedeEliminar = ["PLANIFICADO", "EN_CURSO", "FINALIZADO"].includes(servicio.estado);
  const puedeReservicio =
    servicio.estado === "FINALIZADO" && servicio.servicio_origen_id === null && vaciasSinReservicio > 0;
  const resumenPrenez =
    prenez === null ? "" : `Preñez ${prenez}%${prenadas.length ? `, ${porcentaje(cabeza, prenadas.length)}% cabeza` : ""}.`;

  // Próximo paso: lo que toca hacer con el servicio en su estado.
  let paso: { chip: string; tono: "tarea" | "ok" | "neutro"; titulo: string; detalle: string; acciones: ReactNode };
  if (planificado) {
    paso = lotesVientres.length
      ? {
          chip: "Planificado",
          tono: "ok",
          titulo: `Arranca el ${formatDiaMes(servicio.fecha_inicio)} con ${nombresLotes}`,
          detalle: "Entran los animales que estén en esos lotes ese día.",
          acciones: (
            <Button size="sm" variant="outline" bg="var(--panel)" onClick={() => setEditandoLotes(true)}>
              Editar lotes
            </Button>
          ),
        }
      : {
          chip: "Falta",
          tono: "tarea",
          titulo: "Falta elegir los lotes de vientres",
          detalle: `Arranca el ${formatDiaMes(servicio.fecha_inicio)}. Entran los animales que estén en los lotes ese día.`,
          acciones: (
            <Button size="sm" colorPalette="brand" onClick={() => setEditandoLotes(true)}>
              Elegir lotes
            </Button>
          ),
        };
  } else if (servicio.estado === "EN_CURSO") {
    paso = {
      chip: "En curso",
      tono: "ok",
      titulo: fase ? `Día ${fase.diaActual} de ${fase.totalDias} · fase ${labelFase(fase.fase).toLowerCase()}` : "En curso",
      detalle: `Termina el ${servicio.fecha_fin ? formatDiaMes(servicio.fecha_fin) : "—"}. El tacto queda planificado para el ${formatDiaMes(detalle.ciclo.fecha_tacto)}.`,
      acciones: (
        <Button size="sm" variant="outline" bg="var(--panel)" asChild>
          <a href="#toros">Ver toros</a>
        </Button>
      ),
    };
  } else if (servicio.estado === "FINALIZADO" && sinTacto > 0) {
    paso = {
      chip: "Falta tacto",
      tono: "tarea",
      titulo: `${plural(sinTacto, "vaca", "vacas")} sin tacto`,
      detalle: `El tacto estaba planificado para el ${formatDiaMes(detalle.ciclo.fecha_tacto)}.`,
      acciones: !tacto && (
        <Button size="sm" colorPalette="brand" onClick={() => setTacto(true)}>
          Cargar tacto
        </Button>
      ),
    };
  } else if (servicio.estado === "FINALIZADO") {
    paso = {
      chip: puedeReservicio ? "Reservicio" : "Listo",
      tono: puedeReservicio ? "tarea" : "ok",
      titulo: puedeReservicio ? `${plural(vaciasSinReservicio, "vacía", "vacías")} sin reservicio` : "Todo diagnosticado",
      detalle: resumenPrenez,
      acciones: (
        <>
          {!tacto && (
            <Button size="sm" variant="ghost" onClick={() => setTacto(true)}>
              Corregir tacto
            </Button>
          )}
          {puedeReservicio && (
            <Button size="sm" colorPalette="brand" onClick={() => navigate(`/servicios/${servicio.id}/reservicio`)}>
              Iniciar reservicio
            </Button>
          )}
          <Button
            size="sm"
            colorPalette={puedeReservicio ? undefined : "brand"}
            variant={puedeReservicio ? "outline" : "solid"}
            bg={puedeReservicio ? "var(--panel)" : undefined}
            loading={cambiandoEstado}
            onClick={() => cambiarEstado("CERRADO")}>
            Cerrar servicio
          </Button>
        </>
      ),
    };
  } else {
    paso = {
      chip: ESTADO_SERVICIO_LABELS[servicio.estado] ?? servicio.estado,
      tono: "neutro",
      titulo: "Servicio cerrado",
      detalle: resumenPrenez,
      acciones: servicio.estado === "CERRADO" && (
        <Button size="sm" variant="outline" bg="var(--panel)" loading={cambiandoEstado} onClick={() => cambiarEstado("FINALIZADO")}>
          Reabrir
        </Button>
      ),
    };
  }

  return (
    <>
      <div className="ciclo-barra">
        <p className="ciclo-barra__texto">
          <strong>{servicio.nombre || `Servicio #${servicio.id}`}</strong>
          {extra.origen && ` · reservicio de ${extra.origen.nombre || `#${extra.origen.id}`}`} ·{" "}
          {formatDiaMes(servicio.fecha_inicio)} – {servicio.fecha_fin ? formatDiaMes(servicio.fecha_fin) : "—"}
          {servicio.observaciones && ` · ${servicio.observaciones}`}
        </p>
        <Menu.Root>
          <Menu.Trigger asChild>
            <Button size="sm" variant="outline" bg="var(--panel)">
              <IconDots size={16} stroke={2} />
              Servicio
            </Button>
          </Menu.Trigger>
          <Portal>
            <Menu.Positioner>
              <Menu.Content>
                <Menu.Item value="datos" onSelect={() => setEditandoDatos(true)}>
                  Editar datos y estado
                </Menu.Item>
                <Menu.Item value="lotes" onSelect={() => setEditandoLotes(true)}>
                  Editar lotes
                </Menu.Item>
                <Menu.Item value="otro" onSelect={onAgregarServicio}>
                  Agregar otro servicio al ciclo
                </Menu.Item>
                {puedeEliminar && (
                  <Menu.Item value="eliminar" color="fg.error" onSelect={() => setEliminando("pregunta")}>
                    Eliminar servicio
                  </Menu.Item>
                )}
              </Menu.Content>
            </Menu.Positioner>
          </Portal>
        </Menu.Root>
      </div>

      <div className={`ciclo-paso ciclo-paso--${paso.tono}`}>
        <span className={`ciclo-etapa__chip ${paso.tono === "tarea" ? "ciclo-etapa__chip--tarea" : paso.tono === "ok" ? "ciclo-etapa__chip--actual" : "ciclo-etapa__chip--pasada"}`}>
          {paso.chip}
        </span>
        <div className="ciclo-paso__texto">
          <strong>{paso.titulo}</strong>
          {paso.detalle && <span>{paso.detalle}</span>}
        </div>
        <div className="ciclo-barra__acciones">{paso.acciones}</div>
      </div>

      {editandoLotes && (
        <EditarLotes
          servicio={servicio}
          asociados={[...lotesVientres, ...(lotes?.toros ?? [])]}
          disponibles={extra.todosLosLotes}
          onCambio={() => {
            resumen.refetch();
            recargar();
          }}
          onListo={() => setEditandoLotes(false)}
        />
      )}

      <div className="ciclo__indicadores">
        <Indicador
          titulo="Vientres en servicio"
          valor={String(vientres)}
          pie={nombresLotes || "Sin lotes de vientres"}
        />
        <Indicador
          titulo="Toros"
          valor={String(torosActivos)}
          pie={`${torosActivos ? `1 cada ${plural(Math.round(vientres / torosActivos), "vientre", "vientres")}` : "Sin toros en servicio"}${
            repuestos ? ` · ${repuestos} de repuesto` : ""
          }`}
        />
        <IndicadorCC
          titulo="CC pre-servicio"
          actual={detalle.indicadores.cc_preservicio}
          anterior={anterior?.cc_preservicio}
          anio={anterior?.anio}
        />
        {prenez !== null ? (
          <Indicador
            titulo="Preñez"
            valor={`${prenez}%`}
            pie={`${plural(prenadas.length, "preñada", "preñadas")} (${cabeza} cabeza) · ${plural(vacias, "vacía", "vacías")}${sinTacto ? ` · ${sinTacto} sin tacto` : ""}`}
            delta={
              anterior?.prenez.porcentaje != null
                ? delta(prenez - anterior.prenez.porcentaje, " pts", 0, anterior.anio)
                : undefined
            }
          />
        ) : (
          <Indicador
            titulo="Medidas aplicadas"
            valor={String(aceptadas)}
            pie={
              conRecomendacion.length
                ? `de ${conRecomendacion.length} recomendadas${sinDecidir ? ` · ${sinDecidir} sin decidir` : ""}`
                : "Ninguna vaca con medida recomendada"
            }
          />
        )}
      </div>

      {servicio.fecha_fin && <LineaServicio servicio={servicio} hoy={detalle.hoy} />}

      {(planificado || servicio.estado === "EN_CURSO") && sinDecidir > 0 && (
        <RecomendacionesPanel
          titulo="Medidas pre-servicio"
          vacas={aptitudes}
          loading={aptitudesCargando}
          error={aptitudesError}
          onDecidido={cargarAptitudes}
        />
      )}

      <VientresTabla
        servicio={servicio}
        participantes={participantes}
        vistaPrevia={vistaPrevia}
        aptitudes={aptitudPorAnimal}
        reservicios={reservicioPorId}
        tacto={tacto}
        onTactoTerminado={terminarTacto}
      />

      <div id="toros">
        <ServicioTorosTabla
          servicioId={servicio.id}
          estado={servicio.estado}
          toros={toros}
          loading={false}
          onChanged={resumen.setToros}
        />
      </div>

      {editandoDatos && (
        <ServicioDatosDialog
          servicio={servicio}
          onCerrar={() => setEditandoDatos(false)}
          onGuardado={(s) => {
            setEditandoDatos(false);
            actualizar(s);
          }}
        />
      )}

      <Dialog.Root open={eliminando !== null} onOpenChange={(d) => !d.open && setEliminando(null)}>
        <Portal>
          <Dialog.Backdrop />
          <Dialog.Positioner>
            <Dialog.Content>
              <Dialog.Header>
                <Dialog.Title>Eliminar servicio</Dialog.Title>
              </Dialog.Header>
              <Dialog.Body>
                Se eliminará "{servicio.nombre || `#${servicio.id}`}". Queda registrado como cancelado y no se puede
                deshacer.
              </Dialog.Body>
              <Dialog.Footer>
                <Button variant="ghost" onClick={() => setEliminando(null)} disabled={eliminando === "borrando"}>
                  Cancelar
                </Button>
                <Button colorPalette="red" onClick={eliminar} loading={eliminando === "borrando"}>
                  Eliminar
                </Button>
              </Dialog.Footer>
            </Dialog.Content>
          </Dialog.Positioner>
        </Portal>
      </Dialog.Root>
    </>
  );
}

/** "2026-12-16" del servidor como Date local, para calcularFaseServicio. */
function fechaLocal(iso: string) {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d);
}

/** El servicio de punta a punta, dividido en cabeza, cuerpo y cola, con la marca de hoy. */
function LineaServicio({ servicio, hoy }: { servicio: ServicioRead; hoy: string }) {
  const fin = servicio.fecha_fin as string;
  const fase = calcularFaseServicio(servicio.fecha_inicio, fin, fechaLocal(hoy));
  if (!fase) return null;
  const total = fase.totalDias;
  const tramos = [
    { nombre: "Cabeza", dias: fase.finCabeza },
    { nombre: "Cuerpo", dias: fase.finCuerpo - fase.finCabeza },
    { nombre: "Cola", dias: total - fase.finCuerpo },
  ];
  const desdeInicio = diaDe(hoy) - diaDe(servicio.fecha_inicio);
  const hoyDentro = desdeInicio >= 0 && desdeInicio <= total;
  return (
    <section className="linea-servicio" aria-label="Fases del servicio">
      <div className="linea-servicio__pista">
        {tramos.map((t) => (
          <span key={t.nombre} className="linea-servicio__tramo" style={{ flexGrow: t.dias }}>
            {t.nombre} · {t.dias} días
          </span>
        ))}
        {hoyDentro && (
          <span className="linea-servicio__hoy" style={{ left: `${(desdeInicio / total) * 100}%` }}>
            <span>hoy</span>
          </span>
        )}
      </div>
      <div className="linea-servicio__fechas">
        <span>{formatDiaMes(servicio.fecha_inicio)}</span>
        <span>cabeza hasta el {formatDiaMes(fase.fechaFinCabeza)}</span>
        <span>{formatDiaMes(fin)}</span>
      </div>
    </section>
  );
}

/** Lotes del servicio: se quitan con la cruz y se suman con el selector. */
function EditarLotes({
  servicio,
  asociados,
  disponibles,
  onCambio,
  onListo,
}: {
  servicio: ServicioRead;
  asociados: { id: number; nombre: string; categoria: string }[];
  disponibles: { id: number; nombre: string; categoria: string; activo: boolean }[];
  onCambio: () => void;
  onListo: () => void;
}) {
  const [agregar, setAgregar] = useState("");
  const [ocupado, setOcupado] = useState(false);
  const asociadosIds = new Set(asociados.map((l) => l.id));
  const libres = disponibles.filter((l) => l.activo && !asociadosIds.has(l.id));

  const ejecutar = async (accion: () => Promise<unknown>, ok: string, falla: string) => {
    setOcupado(true);
    try {
      await accion();
      toast.success(ok);
      onCambio();
    } catch (err) {
      toast.error(err instanceof ApiError ? normalizeBackendDetail(err.detail) : falla);
    } finally {
      setOcupado(false);
    }
  };

  return (
    <div className="editar-lotes">
      <ul>
        {asociados.map((lote) => (
          <li key={lote.id}>
            {lote.nombre}
            <small>{CATEGORIA_ANIMAL_LABELS[lote.categoria] ?? lote.categoria}</small>
            <button
              type="button"
              aria-label={`Quitar ${lote.nombre} del servicio`}
              disabled={ocupado}
              onClick={() =>
                ejecutar(
                  () => desasociarLoteServicio(servicio.id, lote.id),
                  "Lote quitado del servicio.",
                  "No se pudo quitar el lote.",
                )
              }>
              <IconX size={14} stroke={2} />
            </button>
          </li>
        ))}
        {asociados.length === 0 && <li className="editar-lotes__vacio">Sin lotes</li>}
      </ul>
      <div className="ciclo-barra__acciones">
        <NativeSelect.Root size="sm" width="240px">
          <NativeSelect.Field bg="var(--panel)" value={agregar} onChange={(e) => setAgregar(e.target.value)}>
            <option value="">{libres.length ? "Sumar un lote…" : "No hay más lotes"}</option>
            {libres.map((lote) => (
              <option key={lote.id} value={lote.id}>
                {lote.nombre} · {CATEGORIA_ANIMAL_LABELS[lote.categoria] ?? lote.categoria}
              </option>
            ))}
          </NativeSelect.Field>
          <NativeSelect.Indicator />
        </NativeSelect.Root>
        <Button
          size="sm"
          colorPalette="brand"
          disabled={!agregar}
          loading={ocupado}
          onClick={() =>
            ejecutar(
              () => asociarLoteServicio(servicio.id, Number(agregar)).then(() => setAgregar("")),
              "Lote sumado al servicio.",
              "No se pudo sumar el lote.",
            )
          }>
          Sumar
        </Button>
        <Button size="sm" variant="ghost" onClick={onListo}>
          Listo
        </Button>
      </div>
    </div>
  );
}
