import { useEffect, useMemo, useRef, useState } from "react";
import { Button, NativeSelect, Skeleton } from "@chakra-ui/react";
import {
  IconAlertTriangle,
  IconArrowsSplit,
  IconCircleCheck,
  IconClockPause,
  IconLeaf,
  IconPlant2,
  IconVaccine,
} from "@tabler/icons-react";
import { toast } from "react-toastify";
import { normalizeBackendDetail } from "@/features/auth";
import { ApiError } from "@/services/httpClient";
import { formatFecha } from "@/features/animales/utils/formatDate";
import { nivelCC } from "@/features/animales/utils/ccColor";
import { formatCC } from "@/features/configuracion/escalaCC";
import { decidirRecomendaciones } from "../services/recomendacionesService";
import type { AptitudVaca, RecomendacionRead, TipoRecomendacion } from "../types";
import { MEDIDAS, TIPO_RECOMENDACION_LABELS } from "../constants";
import "@/features/ciclo/ciclo.css";
import "./recomendaciones.css";

const ICONOS_MEDIDA: Record<TipoRecomendacion, typeof IconVaccine> = {
  DESTETE_PRECOZ: IconArrowsSplit,
  DESTETE_TEMPORARIO: IconClockPause,
  TRATAMIENTO_HORMONAL: IconVaccine,
  SUPLEMENTACION: IconLeaf,
  SUPLEMENTACION_Y_SEPARACION: IconPlant2,
};

const caravanaDe = (vaca: AptitudVaca) => vaca.animal.caravana ?? `#${vaca.animal.id}`;
const plural = (n: number, uno: string, varios: string) => `${n} ${n === 1 ? uno : varios}`;

type Pendiente = { vaca: AptitudVaca; recs: RecomendacionRead[] };

type Props = {
  vacas: AptitudVaca[];
  loading: boolean;
  error: string;
  onDecidido: () => void;
  titulo?: string;
};

/** Recomendaciones sin decidir, agrupadas por medida. Todas empiezan
 * marcadas: se desmarcan las que no se van a aplicar y se aceptan las
 * marcadas de una vez. Las desmarcadas quedan sin decidir. */
export function RecomendacionesPanel({ vacas, loading, error, onDecidido, titulo = "Recomendaciones" }: Props) {
  // Medida elegida por vaca cuando tiene más de una posible.
  const [medida, setMedida] = useState<Record<number, TipoRecomendacion>>({});
  const [desmarcadas, setDesmarcadas] = useState<Set<number>>(new Set());
  const [decidiendo, setDecidiendo] = useState(false);

  const { pendientes, decididas } = useMemo(() => {
    const pend: Pendiente[] = [];
    const yaDecididas: { rec: RecomendacionRead; vaca: AptitudVaca }[] = [];
    for (const vaca of vacas) {
      const recs = vaca.recomendaciones.filter((r) => r.estado === "PENDIENTE");
      if (recs.length > 0) pend.push({ vaca, recs });
      for (const rec of vaca.recomendaciones) {
        if (rec.estado !== "PENDIENTE") yaDecididas.push({ rec, vaca });
      }
    }
    yaDecididas.sort((a, b) => (b.rec.fecha_decision ?? "").localeCompare(a.rec.fecha_decision ?? ""));
    return { pendientes: pend, decididas: yaDecididas };
  }, [vacas]);

  const elegida = ({ vaca, recs }: Pendiente) => medida[vaca.animal.id] ?? recs[0].tipo;
  const grupos = MEDIDAS.map(({ tipo, label }) => ({
    tipo,
    label,
    vacas: pendientes.filter((p) => elegida(p) === tipo),
  })).filter((g) => g.vacas.length > 0);

  const marcadas = pendientes.filter((p) => !desmarcadas.has(p.vaca.animal.id));
  const precoces = marcadas.filter((p) => elegida(p) === "DESTETE_PRECOZ").length;

  const alternar = (ids: number[], marcar: boolean) =>
    setDesmarcadas((actual) => {
      const siguiente = new Set(actual);
      for (const id of ids) {
        if (marcar) siguiente.delete(id);
        else siguiente.add(id);
      }
      return siguiente;
    });

  const aceptar = async () => {
    if (marcadas.length === 0 || decidiendo) return;
    const ids = marcadas.map((p) => (p.recs.find((r) => r.tipo === elegida(p)) ?? p.recs[0]).id);
    setDecidiendo(true);
    try {
      await decidirRecomendaciones({ ids, estado: "ACEPTADA" });
      toast.success(`${plural(ids.length, "medida aceptada", "medidas aceptadas")}.`);
      setMedida({});
      setDesmarcadas(new Set());
      onDecidido();
    } catch (err) {
      toast.error(
        err instanceof ApiError
          ? (normalizeBackendDetail(err.detail) ?? "No se pudieron guardar las decisiones.")
          : "No se pudieron guardar las decisiones.",
      );
    } finally {
      setDecidiendo(false);
    }
  };

  return (
    <section className="recomendaciones" id="recomendaciones" aria-labelledby="recomendaciones-titulo">
      <div className="recomendaciones__titulo">
        <h2 id="recomendaciones-titulo">{titulo}</h2>
        {!loading && !error && pendientes.length > 0 && (
          <span>{plural(pendientes.length, "vaca sin decidir", "vacas sin decidir")} · desmarcá las que no se aplican</span>
        )}
      </div>

      {loading && (
        <div className="recomendaciones__grupos" role="status" aria-busy="true">
          <span className="sr-only">Cargando…</span>
          {[0, 1].map((i) => (
            <Skeleton key={i} height="180px" borderRadius="var(--radius-lg)" />
          ))}
        </div>
      )}
      {!loading && error && (
        <p className="status-message error" role="alert">
          {error}
        </p>
      )}

      {!loading && !error && pendientes.length === 0 && decididas.length === 0 && (
        <p className="recomendaciones__vacio">
          <IconCircleCheck size={18} stroke={1.75} />
          {vacas.length === 0
            ? "Todavía no hay vacas evaluadas para analizar."
            : "Ninguna vaca evaluada necesita una medida de manejo."}
        </p>
      )}

      {!loading && !error && grupos.length > 0 && (
        <>
          <div className="recomendaciones__grupos">
            {grupos.map((grupo) => {
              const Icono = ICONOS_MEDIDA[grupo.tipo];
              const ids = grupo.vacas.map((p) => p.vaca.animal.id);
              const marcadasGrupo = ids.filter((id) => !desmarcadas.has(id)).length;
              return (
                <section key={grupo.tipo} className="rec-grupo">
                  <header className="rec-grupo__header">
                    <label>
                      <CasillaTodas
                        marcadas={marcadasGrupo}
                        total={ids.length}
                        onChange={(marcar) => alternar(ids, marcar)}
                        etiqueta={`Todas las de ${grupo.label.toLowerCase()}`}
                      />
                      <Icono size={18} stroke={1.75} aria-hidden />
                      <strong>{grupo.label}</strong>
                    </label>
                    <span>
                      {marcadasGrupo} de {plural(ids.length, "vaca", "vacas")}
                    </span>
                  </header>
                  <ul className="rec-grupo__vacas">
                    {grupo.vacas.map((p) => {
                      const id = p.vaca.animal.id;
                      const nivel = p.vaca.evaluacion
                        ? nivelCC(p.vaca.evaluacion.valor_cc, p.vaca.evaluacion.fecha)
                        : "normal";
                      return (
                        <li key={id} className={desmarcadas.has(id) ? "rec-vaca rec-vaca--desmarcada" : "rec-vaca"}>
                          <label className="rec-vaca__casilla">
                            <input
                              type="checkbox"
                              checked={!desmarcadas.has(id)}
                              onChange={(e) => alternar([id], e.target.checked)}
                            />
                            <strong>{caravanaDe(p.vaca)}</strong>
                          </label>
                          <span className={`cc-punto cc-punto--${nivel}`}>CC {formatCC(p.vaca.evaluacion?.valor_cc)}</span>
                          <span className="rec-vaca__lote">{p.vaca.lote?.nombre ?? "Sin lote"}</span>
                          {p.recs.length > 1 && (
                            <NativeSelect.Root size="xs" width="auto">
                              <NativeSelect.Field
                                aria-label={`Medida para ${caravanaDe(p.vaca)}`}
                                bg="var(--panel)"
                                value={elegida(p)}
                                onChange={(e) =>
                                  setMedida((actual) => ({ ...actual, [id]: e.target.value as TipoRecomendacion }))
                                }>
                                {p.recs.map((r) => (
                                  <option key={r.tipo} value={r.tipo}>
                                    {TIPO_RECOMENDACION_LABELS[r.tipo]}
                                  </option>
                                ))}
                              </NativeSelect.Field>
                              <NativeSelect.Indicator />
                            </NativeSelect.Root>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                </section>
              );
            })}
          </div>

          <div className="recomendaciones__acciones">
            <span className="recomendaciones__resumen">
              {marcadas.length < pendientes.length &&
                `${plural(pendientes.length - marcadas.length, "queda", "quedan")} sin decidir. `}
              {precoces > 0 && (
                <>
                  <IconAlertTriangle size={14} stroke={1.75} />{" "}
                  {precoces === 1 ? "1 vaca con destete precoz pasa" : `${precoces} vacas con destete precoz pasan`} a
                  "Vaca seca".
                </>
              )}
            </span>
            <Button colorPalette="brand" loading={decidiendo} disabled={marcadas.length === 0} onClick={aceptar}>
              {marcadas.length === pendientes.length && pendientes.length > 1
                ? `Aceptar las ${marcadas.length}`
                : `Aceptar ${plural(marcadas.length, "medida", "medidas")}`}
            </Button>
          </div>
        </>
      )}

      {!loading && !error && decididas.length > 0 && (
        <details className="recomendaciones__decididas" open={pendientes.length === 0}>
          <summary>
            <IconCircleCheck size={18} stroke={1.75} />
            Decididas · {resumenDecididas(decididas.map(({ rec }) => rec))}
          </summary>
          <ul>
            {decididas.map(({ rec, vaca }) => {
              const Icono = ICONOS_MEDIDA[rec.tipo];
              return (
                <li key={rec.id}>
                  <strong>{caravanaDe(vaca)}</strong>
                  <span>CC {formatCC(rec.valor_cc)}</span>
                  <span className="recomendaciones__medida">
                    <Icono size={14} stroke={1.75} aria-hidden />
                    {TIPO_RECOMENDACION_LABELS[rec.tipo]}
                  </span>
                  <span className={`recomendaciones__estado recomendaciones__estado--${rec.estado}`}>
                    {rec.estado === "ACEPTADA" ? "Aceptada" : "Rechazada"}
                  </span>
                </li>
              );
            })}
          </ul>
        </details>
      )}
    </section>
  );
}

/** Casilla "todas": marcada, desmarcada o a medias. */
function CasillaTodas({
  marcadas,
  total,
  onChange,
  etiqueta,
}: {
  marcadas: number;
  total: number;
  onChange: (marcar: boolean) => void;
  etiqueta: string;
}) {
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (ref.current) ref.current.indeterminate = marcadas > 0 && marcadas < total;
  }, [marcadas, total]);
  return (
    <input
      ref={ref}
      type="checkbox"
      aria-label={etiqueta}
      checked={marcadas === total}
      onChange={() => onChange(marcadas < total)}
    />
  );
}

/** "3 aceptadas el 27/10/2026", "2 aceptadas · 1 rechazada", etc. La fecha
 * solo se muestra si todas se decidieron el mismo día. */
function resumenDecididas(recs: RecomendacionRead[]): string {
  const aceptadas = recs.filter((r) => r.estado === "ACEPTADA").length;
  const rechazadas = recs.length - aceptadas;
  const partes = [
    aceptadas > 0 && `${aceptadas} aceptada${aceptadas === 1 ? "" : "s"}`,
    rechazadas > 0 && `${rechazadas} rechazada${rechazadas === 1 ? "" : "s"}`,
  ].filter(Boolean);
  const dias = new Set(recs.map((r) => r.fecha_decision?.slice(0, 10)).filter(Boolean));
  const fecha = dias.size === 1 ? ` el ${formatFecha([...dias][0] as string)}` : "";
  return partes.join(" · ") + fecha;
}
