/** Reparte intervalos cerrados [inicio, fin] en carriles sin que se pisen:
 * entre dos del mismo carril queda más de `separacion` (en las mismas unidades). */
export function enCarriles<T extends { inicio: number; fin: number }>(items: T[], separacion = 0) {
  const finDeCarril: number[] = [];
  return [...items]
    .sort((a, b) => a.inicio - b.inicio)
    .map((item) => {
      let carril = finDeCarril.findIndex((fin) => fin + separacion < item.inicio);
      if (carril === -1) carril = finDeCarril.push(item.fin) - 1;
      else finDeCarril[carril] = item.fin;
      return { ...item, carril };
    });
}
