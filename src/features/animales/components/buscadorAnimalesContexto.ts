import { createContext, useContext } from "react";

export type BuscadorAnimalesContexto = { abrir: () => void };

export const Contexto = createContext<BuscadorAnimalesContexto | null>(null);

/** Abre el modal del buscador; los disparadores viven en el sidebar (desktop)
 * y la barra inferior (mobile), así que ninguno monta el modal por su cuenta. */
export function useBuscadorAnimales(): BuscadorAnimalesContexto {
  const contexto = useContext(Contexto);
  if (!contexto) {
    throw new Error(
      "useBuscadorAnimales debe usarse dentro de BuscadorAnimalesProvider",
    );
  }
  return contexto;
}
