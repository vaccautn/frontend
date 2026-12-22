import { useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { IconChevronRight } from "@tabler/icons-react";
import { BreadcrumbContext, useBreadcrumbItems, type BreadcrumbItem } from "./breadcrumbContexto";
import "./breadcrumb.css";

export function BreadcrumbProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<BreadcrumbItem[]>([]);
  return (
    <BreadcrumbContext.Provider value={{ items, setItems }}>{children}</BreadcrumbContext.Provider>
  );
}

/** Ubicación actual dentro de una jerarquía (p. ej. Potreros > Potrero de
 * vacas > caravana), a la derecha del selector de campo. No renderiza nada
 * si la página actual no fijó ningún item. */
export function Breadcrumb() {
  const items = useBreadcrumbItems();
  if (items.length === 0) return null;

  return (
    <nav className="breadcrumb" aria-label="Ubicación actual">
      {items.map((item, index) => {
        const esUltimo = index === items.length - 1;
        return (
          <span key={`${item.label}-${index}`} className="breadcrumb__item">
            {item.to && !esUltimo ? (
              <Link to={item.to} className="breadcrumb__link">
                {item.label}
              </Link>
            ) : (
              <span className="breadcrumb__actual" aria-current={esUltimo ? "page" : undefined}>
                {item.label}
              </span>
            )}
            {!esUltimo && (
              <IconChevronRight size={14} stroke={1.75} className="breadcrumb__separador" />
            )}
          </span>
        );
      })}
    </nav>
  );
}
