import { Skeleton } from "@chakra-ui/react";

/** Placeholder genérico para una página que todavía no tiene su primer dato
 * (gates de página completa y el fallback de Suspense del router, donde no
 * se conoce el layout real de destino). */
export function EsqueletoPagina() {
  return (
    <div className="esqueleto-pagina" role="status">
      <span className="sr-only">Cargando…</span>
      <Skeleton height="1.5rem" width="40%" mb="4" />
      <Skeleton height="1rem" width="90%" mb="2" />
      <Skeleton height="1rem" width="75%" mb="6" />
      <Skeleton height="120px" borderRadius="var(--radius-md)" mb="3" />
      <Skeleton height="120px" borderRadius="var(--radius-md)" />
    </div>
  );
}
