import { RecordatoriosDestete } from "@/features/animales/components/RecordatoriosDestete";
import { CicloResumenInicio } from "@/features/ciclo/components/CicloResumenInicio";
import { CicloIndicadoresInicio } from "@/features/ciclo/components/CicloIndicadoresInicio";
import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Box } from "@chakra-ui/react";
import { getStoredUser } from "@/features/auth";
import { useMapaLotes } from "@/features/mapa/hooks/useMapaLotes";
import { useRecomendaciones } from "@/features/mapa/hooks/useRecomendaciones";
import { useAnimalesDashboard } from "@/features/animales/hooks/useAnimalesDashboard";
import { DashboardHistograma } from "@/features/animales/components/dashboard/DashboardHistograma";
import { DashboardCategorias } from "@/features/animales/components/dashboard/DashboardCategorias";
import { RodeoLoteSelector } from "@/features/rodeo/components/DashboardCompleto/RodeoLoteSelector";
import { RodeoMinimapa } from "@/features/rodeo/components/DashboardCompleto/RodeoMinimapa";
import { AccionesRecomendadas } from "@/features/dashboard/components/AccionesRecomendadas";
import "@/features/rodeo/rodeo.css";
import "./inicio.css";

/** Inicio: dónde está el ciclo reproductivo, las acciones recomendadas con
 * el minimapa del campo, y las estadísticas generales del rodeo. */
export function InicioPage() {
  const user = getStoredUser();
  const navigate = useNavigate();

  const { features, loading: loadingLotes } = useMapaLotes();
  const {
    movimientos,
    loading: cargandoMovimientos,
    refetch: refetchMovimientos,
  } = useRecomendaciones();

  // Cada tarjeta tiene su propio filtro de lote: elegir uno en "Distribución
  // de CC" no tiene que mover el de "Distribución por categoría", y
  // viceversa. El minimapa sigue atado al de CC (ya lo acompañaba antes).
  const [loteIdHistograma, setLoteIdHistograma] = useState<number | null>(null);
  const [loteIdCategorias, setLoteIdCategorias] = useState<number | null>(null);
  const lotes = useMemo(() => features.map((f) => f.properties), [features]);
  const totalAnimales = lotes.reduce(
    (suma, l) => suma + l.cantidad_animales,
    0,
  );

  // Suma la cuenta de animales por categoría que cada lote ya trae de
  // /lotes/mapa — sin pedir nada nuevo al backend. Si hay un lote elegido en
  // esta tarjeta, se filtra a ese solo.
  const lotesParaCategorias = useMemo(
    () =>
      loteIdCategorias === null
        ? lotes
        : lotes.filter((l) => l.id === loteIdCategorias),
    [lotes, loteIdCategorias],
  );
  const distribucionCategorias = useMemo(() => {
    const totales = new Map<string, number>();
    for (const l of lotesParaCategorias) {
      for (const [categoria, cantidad] of Object.entries(
        l.animales_por_categoria,
      )) {
        totales.set(categoria, (totales.get(categoria) ?? 0) + cantidad);
      }
    }
    return [...totales.entries()].map(([categoria, cantidad]) => ({
      categoria,
      cantidad,
    }));
  }, [lotesParaCategorias]);
  const totalAnimalesCategorias = lotesParaCategorias.reduce(
    (suma, l) => suma + l.cantidad_animales,
    0,
  );

  const { data: dashboard, loading: loadingDashboard } =
    useAnimalesDashboard(loteIdHistograma);

  // El histograma agrega evaluaciones de cualquier mes; el semáforo se
  // resuelve con el mes de la evaluación más reciente.
  const evolucion = dashboard?.evolucion ?? [];
  const fechaReferencia =
    evolucion.length > 0
      ? `${evolucion[evolucion.length - 1].periodo}-01`
      : new Date().toISOString();

  const hoy = new Date().toLocaleDateString("es-AR", {
    weekday: "long",
    day: "numeric",
    month: "long",
  });

  return (
    <section className="inicio">
      <header className="inicio__header">
        <span className="inicio__fecha">{hoy}</span>
        <h1>{user ? `Hola, ${user.nombre}` : "Inicio"}</h1>
      </header>

      <RecordatoriosDestete />

      <div className="inicio__ciclo-acciones">
        <div className="col-left-dashboard">
          <CicloIndicadoresInicio
            totalAnimales={totalAnimales}
            totalLotes={lotes.length}
            loadingLotes={loadingLotes}
          />
          <CicloResumenInicio />
          <section className="inicio__seccion">
            <div className="inicio__rodeo">
              <Box className="rodeo-dashboard-full__card">
                <DashboardHistograma
                  histograma={dashboard?.histograma ?? []}
                  loading={loadingDashboard}
                  fecha={fechaReferencia}
                  accesorio={
                    <RodeoLoteSelector
                      lotes={lotes}
                      loteSeleccionadoId={loteIdHistograma}
                      totalAnimales={totalAnimales}
                      onSelect={setLoteIdHistograma}
                    />
                  }
                />
              </Box>
              <Box className="rodeo-dashboard-full__card">
                <DashboardCategorias
                  distribucion={distribucionCategorias}
                  total={totalAnimalesCategorias}
                  loading={loadingLotes}
                  accesorio={
                    <RodeoLoteSelector
                      lotes={lotes}
                      loteSeleccionadoId={loteIdCategorias}
                      totalAnimales={totalAnimales}
                      onSelect={setLoteIdCategorias}
                    />
                  }
                />
              </Box>
            </div>
          </section>
        </div>
        <div className="inicio__acciones-col">
          <RodeoMinimapa
            features={features}
            loteSeleccionadoId={loteIdHistograma}
            onLoteClick={setLoteIdHistograma}
            onAbrirMapa={() => navigate("/mapa")}
          />
          <AccionesRecomendadas
            movimientos={movimientos}
            loadingMovimientos={cargandoMovimientos}
            onRefrescarMovimientos={refetchMovimientos}
          />
        </div>
      </div>
    </section>
  );
}
