import { Skeleton } from "@chakra-ui/react";
import { Indicador } from "./Indicador";
import { useCicloActual } from "../hooks/useCicloActual";
import { nombreCiclo } from "../types";
import "../ciclo.css";

type Props = {
  totalAnimales: number;
  totalLotes: number;
  loadingLotes: boolean;
};

/** Eficiencia de preñez y vacas evaluadas del último ciclo CERRADO (no el
 * actual, que recién empieza su servicio y todavía no tiene diagnóstico de
 * preñez) — por eso usa `detalle.anterior`, no `detalle.indicadores` — más el
 * total de animales y potreros del rodeo actual, que no depende del ciclo. */
export function CicloIndicadoresInicio({ totalAnimales, totalLotes, loadingLotes }: Props) {
  const { detalle, error } = useCicloActual();

  const rodeo = (
    <Indicador
      titulo="Rodeo"
      valor={loadingLotes ? "…" : `${totalAnimales}`}
      pie={
        loadingLotes ? (
          <>
            <span className="sr-only">Cargando…</span>
            <Skeleton as="span" height="1em" width="3rem" display="inline-block" />
          </>
        ) : (
          `Distribuidos en ${totalLotes} ${totalLotes === 1 ? "potrero" : "potreros"}`
        )
      }
    />
  );

  if (error || !detalle) {
    return <div className="ciclo__indicadores_inicio">{rodeo}</div>;
  }
  const { anterior } = detalle;
  if (!anterior) {
    return <div className="ciclo__indicadores_inicio">{rodeo}</div>;
  }

  const { prenez, cc_preservicio } = anterior;
  const total = prenez.prenadas + prenez.vacias + prenez.pendientes;
  const subtitulo = `Último ciclo: ${nombreCiclo(anterior.anio)}`;

  if (total === 0) {
    return (
      <div className="ciclo__indicadores_inicio">
        <Indicador titulo="Eficiencia de preñez" valor="—" pie={`Sin datos · ${subtitulo}`} />
        <Indicador titulo="Vacas evaluadas (CC)" valor="—" pie={`Sin datos · ${subtitulo}`} />
        {rodeo}
      </div>
    );
  }

  const pctPrenez = Math.round((prenez.prenadas / total) * 1000) / 10;
  const pctEvaluadas = Math.round((cc_preservicio.evaluaciones / total) * 100);

  return (
    <div className="ciclo__indicadores_inicio">
      <Indicador
        titulo="Eficiencia de preñez"
        valor={`${pctPrenez}%`}
        pie={`${prenez.prenadas} de ${total} vacas preñadas · ${subtitulo}`}
      />
      <Indicador
        titulo="Vacas evaluadas (CC)"
        valor={`${pctEvaluadas}%`}
        pie={`${cc_preservicio.evaluaciones} de ${total} vacas con condición corporal · ${subtitulo}`}
      />
      {rodeo}
    </div>
  );
}
