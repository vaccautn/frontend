import { CULTIVOS_LEYENDA, colorPorCultivo, labelPorCultivo } from "../utils/cultivoColor";

export function LeyendaCultivos() {
  return (
    <ul className="mapa-leyenda">
      {CULTIVOS_LEYENDA.map((cultivo) => (
        <li key={cultivo ?? "SIN_CULTIVO"} className="mapa-leyenda__item">
          <span
            className="mapa-leyenda__color"
            style={{ backgroundColor: colorPorCultivo(cultivo) }}
          />
          {labelPorCultivo(cultivo)}
        </li>
      ))}
    </ul>
  );
}
