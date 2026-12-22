import { createContext, useContext, useEffect } from "react";

export type BreadcrumbItem = { label: string; to?: string };

export type BreadcrumbContextValue = {
  items: BreadcrumbItem[];
  setItems: (items: BreadcrumbItem[]) => void;
};

export const BreadcrumbContext = createContext<BreadcrumbContextValue | null>(null);

function useBreadcrumbContext() {
  const ctx = useContext(BreadcrumbContext);
  if (!ctx) throw new Error("Falta envolver la app en <BreadcrumbProvider>.");
  return ctx;
}

/** Lee los items actuales — los consume `Breadcrumb` (el componente visual). */
export function useBreadcrumbItems() {
  return useBreadcrumbContext().items;
}

/** Una página fija sus items de breadcrumb (p. ej. `[{label: "Potreros", to:
 * "/potreros"}, {label: lote.nombre}]`, el último sin `to` porque es la página
 * actual). Se limpian solos al desmontar, para no dejar breadcrumbs de una
 * página vieja pisando la siguiente. */
export function useBreadcrumb(items: BreadcrumbItem[]) {
  const { setItems } = useBreadcrumbContext();
  const key = JSON.stringify(items);
  useEffect(() => {
    setItems(items);
    return () => setItems([]);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- se compara por `key` serializado, no por referencia de `items`
  }, [key, setItems]);
}
