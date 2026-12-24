import { type CSSProperties } from "react";
import { Link, useNavigate } from "react-router-dom";
import { IconButton, Skeleton } from "@chakra-ui/react";
import { IconPencil, IconPlant2, IconPolygon } from "@tabler/icons-react";
import { CATEGORIA_ANIMAL_LABELS } from "@/features/animales/constants";
import { NIVEL_CC_HEX, nivelDistribucionCC } from "@/features/animales/utils/ccColor";
import { formatFecha } from "@/features/animales/utils/formatDate";
import { CULTIVO_LABELS } from "@/features/lotes/constants";
import { formatCC } from "@/features/configuracion/escalaCC";
import { usePotreroDetalleContexto } from "@/features/lotes/contexto";
import type { EstadoLote } from "@/features/mapa/types";
import { colorPorEstadoLote } from "@/features/mapa/utils/estadoLoteColor";
import { PotreroMovimientos } from "./PotreroMovimientos";
import { RodeoMinimapa } from "./RodeoMinimapa";
import "./potrero-detalle.css";

const COLORES_CATEGORIA = ["#2f5d46", "#9dbfae", "#c9a45c", "#6f8f7f", "#d8c7a0", "#4a9163"];

const TEXTO_ESTADO: Record<EstadoLote, string> = {
  ROJO: "Necesita aliviar carga",
  AMARILLO: "Carga al límite",
  VERDE: "No necesita aliviar carga",
  SIN_DATOS: "Sin datos de condición corporal",
};

function formatearNumero(valor: number | null, decimales: number): string {
  return valor === null
    ? "—"
    : valor.toLocaleString("es-AR", { maximumFractionDigits: decimales });
}

/** Tab "Información" del detalle de un potrero: tarjetas con sus animales,
 * superficie, cultivo y condición corporal junto al mapa, y debajo los
 * movimientos de hacienda. */
export function RodeoPotreroInfo() {
  const navigate = useNavigate();
  const {
    loteId,
    lote,
    features,
    editarPotrero,
    dashboard,
    loadingDashboard,
  } = usePotreroDetalleContexto();
  // Garantizado: `lote` salió de buscar este mismo loteId en `features`.
  const loteFeature = features.find((f) => f.properties.id === loteId)!;

  const categorias = Object.entries(lote.animales_por_categoria)
    .filter(([, cantidad]) => cantidad > 0)
    .sort((a, b) => b[1] - a[1])
    .map(([categoria, cantidad], i) => ({
      categoria,
      cantidad,
      color: COLORES_CATEGORIA[i % COLORES_CATEGORIA.length],
    }));
  const totalCategorias = categorias.reduce((suma, c) => suma + c.cantidad, 0);

  const criticos = (dashboard?.alertas_manejo ?? dashboard?.alertas ?? []).length;
  const histograma = dashboard?.histograma ?? [];
  const maximo = Math.max(1, ...histograma.map((bin) => bin.cantidad));

  return (
    <div className="rodeo-potrero-info">
      <div className="potrero-resumen">
        <div className="potrero-resumen__tarjetas">
          <section className="potrero-resumen__tarjeta potrero-resumen__ancha">
            <div className="potrero-resumen__encabezado">
              <h2>Animales en el potrero</h2>
            </div>
            <div className="potrero-resumen__valor">
              <strong className="potrero-resumen__grande">{lote.cantidad_animales}</strong>
              <Link className="potrero-resumen__link" to={`/potreros/${loteId}/animales`}>
                Ver animales
              </Link>
            </div>
            {categorias.length > 0 && (
              <>
                <div className="potrero-resumen__proporcion" aria-hidden="true">
                  {categorias.map(({ categoria, cantidad, color }) => (
                    <span key={categoria} style={{ flex: cantidad, background: color }} />
                  ))}
                </div>
                <ul className="potrero-resumen__categorias">
                  {categorias.map(({ categoria, cantidad, color }) => (
                    <li key={categoria}>
                      <span className="potrero-resumen__color" style={{ background: color }} />
                      <span>
                        {(CATEGORIA_ANIMAL_LABELS as Record<string, string>)[categoria] ?? categoria}
                      </span>
                      <b>{cantidad}</b>
                      <span>{Math.round((cantidad / totalCategorias) * 100)}%</span>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </section>

          <section className="potrero-resumen__tarjeta">
            <div className="potrero-resumen__encabezado">
              <h2>Superficie y carga</h2>
              <IconButton
                size="2xs"
                variant="ghost"
                aria-label="Editar forma del potrero"
                title="Editar forma"
                onClick={editarPotrero}>
                <IconPolygon size={14} stroke={1.75} />
              </IconButton>
            </div>
            <p>
              <strong>{formatearNumero(lote.superficie_ha, 1)}</strong> ha
            </p>
            <p>
              <strong>{formatearNumero(lote.carga_animales_ha, 2)}</strong> cab/ha
            </p>
            <p
              className="potrero-resumen__estado"
              style={{ "--estado-color": colorPorEstadoLote(lote.estado) } as CSSProperties}>
              {TEXTO_ESTADO[lote.estado]}
            </p>
          </section>

          <section className="potrero-resumen__tarjeta">
            <div className="potrero-resumen__encabezado">
              <h2>Cultivo</h2>
              <IconButton
                size="2xs"
                variant="ghost"
                aria-label="Editar cultivo"
                title="Editar cultivo"
                onClick={editarPotrero}>
                <IconPencil size={14} stroke={1.75} />
              </IconButton>
            </div>
            {lote.cultivo ? (
              <>
                <p className="potrero-resumen__cultivo">
                  <IconPlant2 size={18} stroke={1.75} aria-hidden="true" />
                  <strong>
                    {CULTIVO_LABELS[lote.cultivo.tipo_cultivo] ?? lote.cultivo.tipo_cultivo}
                  </strong>
                </p>
                <p>
                  {lote.cultivo.fecha_siembra
                    ? `Siembra: ${formatFecha(lote.cultivo.fecha_siembra)}`
                    : "Sin fecha de siembra"}
                </p>
              </>
            ) : (
              <p>Sin cultivo cargado</p>
            )}
            {!lote.cultivo?.fecha_siembra && (
              <button
                type="button"
                className="potrero-resumen__link"
                onClick={editarPotrero}>
                {lote.cultivo ? "Agregar fecha" : "Agregar cultivo"}
              </button>
            )}
          </section>

          <section
            className="potrero-resumen__tarjeta potrero-resumen__ancha"
            aria-busy={loadingDashboard}>
            <div className="potrero-resumen__encabezado">
              <h2>Condición corporal</h2>
              {dashboard && (
                <span>
                  {dashboard.total_animales_evaluados} de {dashboard.total_animales_activos} evaluados
                </span>
              )}
            </div>
            {loadingDashboard && !dashboard ? (
              <Skeleton height="76px" borderRadius="var(--radius-md)" />
            ) : !dashboard ? (
              <p role="alert">No se pudo cargar la condición corporal.</p>
            ) : (
              <div className="potrero-resumen__cc">
                <p className="potrero-resumen__metrica">
                  <strong className="potrero-resumen__grande">{formatCC(lote.cc_promedio, 1)}</strong>
                  CC promedio
                </p>
                <ol className="potrero-resumen__barras">
                  {histograma.map(({ valor_cc, cantidad }) => {
                    const texto = `${cantidad} ${cantidad === 1 ? "animal" : "animales"}`;
                    return (
                      <li key={valor_cc} title={texto} aria-label={`CC ${formatCC(valor_cc)}: ${texto}`}>
                        <span
                          className="potrero-resumen__barra"
                          style={{
                            height: `${Math.max(3, (cantidad / maximo) * 52)}px`,
                            background: cantidad
                              ? NIVEL_CC_HEX[nivelDistribucionCC(valor_cc)]
                              : undefined,
                          }}
                        />
                        <span aria-hidden="true">{formatCC(valor_cc)}</span>
                      </li>
                    );
                  })}
                </ol>
                <p className="potrero-resumen__metrica">
                  <strong
                    className="potrero-resumen__grande"
                    style={{ color: criticos > 0 ? "var(--rojo-alerta)" : undefined }}>
                    {criticos}
                  </strong>
                  {criticos === 1 ? "Crítico" : "Críticos"}
                </p>
              </div>
            )}
          </section>
        </div>

        <div className="potrero-resumen__mapa">
          <RodeoMinimapa
            features={[loteFeature]}
            loteSeleccionadoId={loteId}
            onLoteClick={() => {}}
            onAbrirMapa={() => navigate("/mapa")}
            controlesCompletos
          />
        </div>
      </div>

      <PotreroMovimientos key={loteId} loteId={loteId} />
    </div>
  );
}
