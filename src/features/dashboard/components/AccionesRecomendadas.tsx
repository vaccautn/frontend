import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import { Button, IconButton, Skeleton, Text } from "@chakra-ui/react";
import { IconArrowRight, IconRefresh } from "@tabler/icons-react";
import { toast } from "react-toastify";
import { normalizeBackendDetail } from "@/features/auth";
import { ApiError } from "@/services/httpClient";
import { getAvisoServicio } from "@/features/ciclo/cicloService";
import type { AvisoServicio as Aviso } from "@/features/ciclo/types";
import { AvisoServicio } from "@/features/ciclo/components/AvisoServicio";
import { getSesionesConResumen } from "@/features/sesiones/services/sesionesService";
import {
  decidirRecomendaciones,
  getRecomendacionesSesion,
} from "@/features/recomendaciones/services/recomendacionesService";
import { MEDIDAS } from "@/features/recomendaciones/constants";
import type { Movimiento } from "@/features/mapa/types";
import "../dashboard.css";

type GrupoAnimales = { tipo: string; label: string; ids: number[] };

type Categoria = "SERVICIO" | "ANIMALES" | "PASTURA";

type AccionItem = {
  id: string;
  categoria: Categoria;
  contenido: ReactNode;
};

type Props = {
  movimientos: Movimiento[];
  loadingMovimientos: boolean;
  onRefrescarMovimientos: () => void;
};

const TABS: { valor: "TODAS" | Categoria; label: string }[] = [
  { valor: "TODAS", label: "Todas" },
  { valor: "ANIMALES", label: "Animales" },
  { valor: "PASTURA", label: "Pastura" },
];

/** Feed único de Inicio: junta el aviso de servicio sin definir, las
 * recomendaciones de manejo de animales pendientes de la última sesión
 * cerrada, y los movimientos de pastura sugeridos por CC — tres fuentes que
 * ya existen por separado en la app. "Descartar" persiste de verdad en
 * animales (PATCH /recomendaciones/, decisión final); en pastura es solo
 * un descarte de esta sesión del navegador, porque esa recomendación no
 * tiene id ni se guarda en ningún lado — puede volver a aparecer si se
 * recarga la página. */
export function AccionesRecomendadas({
  movimientos,
  loadingMovimientos,
  onRefrescarMovimientos,
}: Props) {
  const navigate = useNavigate();
  const [tab, setTab] = useState<"TODAS" | Categoria>("TODAS");

  const [aviso, setAviso] = useState<Aviso | null>(null);
  const [cargandoAviso, setCargandoAviso] = useState(true);

  const [sesionId, setSesionId] = useState<number | null>(null);
  const [grupos, setGrupos] = useState<GrupoAnimales[]>([]);
  const [cargandoAnimales, setCargandoAnimales] = useState(true);
  const [descartandoTipo, setDescartandoTipo] = useState<string | null>(null);
  const [revisionAnimales, setRevisionAnimales] = useState(0);

  const [pasturaDescartada, setPasturaDescartada] = useState<Set<string>>(new Set());

  useEffect(() => {
    getAvisoServicio()
      .then(setAviso)
      .catch(() => setAviso(null))
      .finally(() => setCargandoAviso(false));
  }, []);

  useEffect(() => {
    let cancelado = false;
    getSesionesConResumen({ estado: "CERRADA", limit: 1 })
      .then(({ items }) => {
        const sesion = items[0] ?? null;
        if (cancelado) return;
        setSesionId(sesion?.id ?? null);
        if (!sesion) {
          setGrupos([]);
          return Promise.resolve();
        }
        return getRecomendacionesSesion(sesion.id).then((vacas) => {
          if (cancelado) return;
          const porTipo = new Map<string, number[]>();
          for (const vaca of vacas) {
            for (const rec of vaca.recomendaciones) {
              if (rec.estado !== "PENDIENTE") continue;
              const ids = porTipo.get(rec.tipo) ?? [];
              ids.push(rec.id);
              porTipo.set(rec.tipo, ids);
            }
          }
          setGrupos(
            MEDIDAS.filter(({ tipo }) => (porTipo.get(tipo)?.length ?? 0) > 0).map(
              ({ tipo, label }) => ({ tipo, label, ids: porTipo.get(tipo)! }),
            ),
          );
        });
      })
      .catch(() => {
        if (!cancelado) setGrupos([]);
      })
      .finally(() => {
        if (!cancelado) setCargandoAnimales(false);
      });
    return () => {
      cancelado = true;
    };
  }, [revisionAnimales]);

  const descartarGrupo = useCallback(async (grupo: GrupoAnimales) => {
    setDescartandoTipo(grupo.tipo);
    try {
      await decidirRecomendaciones({ ids: grupo.ids, estado: "RECHAZADA" });
      setRevisionAnimales((r) => r + 1);
    } catch (err) {
      toast.error(
        err instanceof ApiError
          ? normalizeBackendDetail(err.detail)
          : "No se pudo descartar la recomendación. Probá nuevamente.",
      );
    } finally {
      setDescartandoTipo(null);
    }
  }, []);

  const movimientosVisibles = useMemo(
    () =>
      movimientos.filter(
        (m) => !pasturaDescartada.has(`${m.origen_lote_id}-${m.destino_lote_id}`),
      ),
    [movimientos, pasturaDescartada],
  );

  const items = useMemo<AccionItem[]>(() => {
    const lista: AccionItem[] = [];

    if (aviso) {
      lista.push({
        id: "servicio",
        categoria: "SERVICIO",
        contenido: (
          <div key="servicio" className="acciones-recomendadas__item">
            <span className="acciones-recomendadas__categoria acciones-recomendadas__categoria--urgente">
              Urgente · Ciclo reproductivo
            </span>
            <AvisoServicio aviso={aviso} variante="tarjeta" />
          </div>
        ),
      });
    }

    for (const grupo of grupos) {
      const n = grupo.ids.length;
      lista.push({
        id: `animal-${grupo.tipo}`,
        categoria: "ANIMALES",
        contenido: (
          <div key={grupo.tipo} className="acciones-recomendadas__item">
            <span className="acciones-recomendadas__categoria">Animales</span>
            <strong>
              {grupo.label} en {n} {n === 1 ? "vaca" : "vacas"}
            </strong>
            <div className="acciones-recomendadas__acciones">
              <Button
                size="sm"
                colorPalette="brand"
                onClick={() => sesionId && navigate(`/sesiones/${sesionId}`)}>
                Ver las {n} {n === 1 ? "vaca" : "vacas"}
              </Button>
              <Button
                size="sm"
                variant="ghost"
                loading={descartandoTipo === grupo.tipo}
                onClick={() => descartarGrupo(grupo)}>
                Descartar
              </Button>
            </div>
          </div>
        ),
      });
    }

    for (const m of movimientosVisibles) {
      const clave = `${m.origen_lote_id}-${m.destino_lote_id}`;
      lista.push({
        id: `pastura-${clave}`,
        categoria: "PASTURA",
        contenido: (
          <div key={clave} className="acciones-recomendadas__item">
            <span className="acciones-recomendadas__categoria">Pastura</span>
            <strong>
              {m.origen_nombre} → {m.destino_nombre}
            </strong>
            <span className="acciones-recomendadas__motivo">{m.motivo}</span>
            <div className="acciones-recomendadas__acciones">
              <Button
                size="sm"
                colorPalette="brand"
                onClick={() => navigate(`/potreros/${m.origen_lote_id}`)}>
                Mover animales
              </Button>
              <Button
                size="sm"
                variant="ghost"
                onClick={() =>
                  setPasturaDescartada((actual) => new Set(actual).add(clave))
                }>
                Descartar
              </Button>
            </div>
          </div>
        ),
      });
    }

    return lista;
  }, [
    aviso,
    grupos,
    movimientosVisibles,
    sesionId,
    descartandoTipo,
    descartarGrupo,
    navigate,
  ]);

  const itemsVisibles = tab === "TODAS" ? items : items.filter((i) => i.categoria === tab);
  const cargando = cargandoAviso || cargandoAnimales || loadingMovimientos;

  return (
    <div className="rodeo-dashboard-full__card acciones-recomendadas">
      <div className="rodeo-dashboard-full__card-titulo">
        <Text as="h2" fontSize="1.15rem" fontWeight="700" color="var(--text-h)">
          Acciones recomendadas
          {items.length > 0 && (
            <span className="acciones-recomendadas__badge">{items.length}</span>
          )}
        </Text>
        <IconButton
          size="2xs"
          variant="ghost"
          aria-label="Recalcular movimientos de pastura"
          title="Recalcular movimientos de pastura"
          onClick={onRefrescarMovimientos}
          loading={loadingMovimientos}>
          <IconRefresh size={14} stroke={1.75} />
        </IconButton>
      </div>

      <div className="acciones-recomendadas__tabs">
        {TABS.map(({ valor, label }) => (
          <button
            key={valor}
            type="button"
            className={`acciones-recomendadas__tab${tab === valor ? " acciones-recomendadas__tab--activo" : ""}`}
            onClick={() => setTab(valor)}>
            {label}
          </button>
        ))}
      </div>

      {cargando && items.length === 0 ? (
        <div className="acciones-recomendadas__lista" role="status" aria-busy="true">
          <span className="sr-only">Cargando…</span>
          {[0, 1, 2].map((i) => (
            <div key={i} className="acciones-recomendadas__item">
              <Skeleton height="0.75rem" width="30%" mb="2" />
              <Skeleton height="1rem" width="70%" />
            </div>
          ))}
        </div>
      ) : itemsVisibles.length === 0 ? (
        <p className="inicio__vacio">No hay acciones pendientes por ahora.</p>
      ) : (
        <div className="acciones-recomendadas__lista">
          {itemsVisibles.map((item) => (
            <div key={item.id}>{item.contenido}</div>
          ))}
        </div>
      )}

      <button
        type="button"
        className="acciones-recomendadas__historial"
        onClick={() => navigate("/potreros/historial")}>
        Ver historial de acciones
        <IconArrowRight size={14} stroke={1.75} />
      </button>
    </div>
  );
}
