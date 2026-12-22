import type { CategoriaAnimal } from "@/features/animales/types";

export type LoteOption = {
  id: number;
  nombre: string;
  categorias: CategoriaAnimal[];
  activo: boolean;
};
