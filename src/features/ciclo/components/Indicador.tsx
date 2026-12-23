import type { ReactNode } from "react";
import { formatCC } from "@/features/configuracion/escalaCC";
import { deltaCC, type Delta } from "../indicadores";
import type { CCMomento } from "../types";

export function Indicador({
  titulo,
  valor,
  pie,
  delta,
}: {
  titulo: string;
  valor: string;
  pie: ReactNode;
  delta?: Delta;
}) {
  return (
    <div className="ciclo-indicador">
      <span className="ciclo-indicador__titulo">{titulo}</span>
      <strong className="ciclo-indicador__valor">{valor}</strong>
      <span className="ciclo-indicador__pie">{pie}</span>
      {delta && (
        <span className={`ciclo-indicador__delta ciclo-indicador__delta--${delta.tono}`}>
          {delta.texto}
        </span>
      )}
    </div>
  );
}

export function IndicadorCC({
  titulo,
  actual,
  anterior,
  anio,
}: {
  titulo: string;
  actual: CCMomento;
  anterior?: CCMomento;
  anio?: number;
}) {
  return (
    <Indicador
      titulo={titulo}
      valor={formatCC(actual.promedio, 1)}
      pie={
        actual.evaluaciones
          ? `Promedio de ${actual.evaluaciones} ${actual.evaluaciones === 1 ? "evaluación" : "evaluaciones"}`
          : "Sin evaluaciones"
      }
      delta={deltaCC(actual.promedio, anterior?.promedio, anio)}
    />
  );
}
