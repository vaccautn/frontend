import { Button } from "@chakra-ui/react";
import { useState } from "react";
import { formatCC, VALORES_CC } from "@/features/configuracion/escalaCC";
import "./ccRapida.css";

/** Un botón por valor de CC: se elige uno y se confirma antes de guardar. */
export function CCRapida({
  caravana,
  etiqueta = "CC",
  deshabilitada = false,
  onElegir,
}: {
  caravana: string;
  etiqueta?: string;
  deshabilitada?: boolean;
  onElegir: (valor: number) => void;
}) {
  const [elegida, setElegida] = useState<number | null>(null);

  return (
    <div
      className="cc-rapida"
      role="group"
      aria-label={`Nueva CC de ${caravana}`}
    >
      <div className="cc-rapida__fila">
        <span className="cc-rapida__label">{etiqueta}</span>
        {VALORES_CC.map((valor) => (
          <button
            key={valor}
            type="button"
            className="cc-rapida__valor"
            aria-pressed={elegida === valor}
            disabled={deshabilitada}
            onClick={() => setElegida(elegida === valor ? null : valor)}
          >
            {formatCC(valor)}
          </button>
        ))}
      </div>
      {elegida !== null && (
        <span className="cc-rapida__confirmar">
          <Button
            size="sm"
            colorPalette="brand"
            disabled={deshabilitada}
            onClick={() => {
              onElegir(elegida);
              setElegida(null);
            }}
          >
            Guardar CC {formatCC(elegida)}
          </Button>
          <Button size="sm" variant="ghost" onClick={() => setElegida(null)}>
            Cancelar
          </Button>
        </span>
      )}
    </div>
  );
}
