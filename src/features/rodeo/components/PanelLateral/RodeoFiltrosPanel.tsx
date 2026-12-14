import { AnimalesFiltros } from "@/features/animales/components/AnimalesFiltros";
import { AgregarAnimalMenu } from "@/features/animales/components/AgregarAnimalMenu";
import type { CategoriaAnimal } from "@/features/animales/types";

type Props = {
  caravanaInput: string;
  categoriaLote: CategoriaAnimal | null;
  onCaravanaChange: (value: string) => void;
  onCategoriaLoteChange: (value: CategoriaAnimal | null) => void;
  onAgregarAnimal: () => void;
  onImportarAnimales: () => void;
};

const CAMPOS_VISIBLES_PANEL = ["caravana", "categoria"] as const;

export function RodeoFiltrosPanel({
  onAgregarAnimal,
  onImportarAnimales,
  ...filtros
}: Props) {
  return (
    <div className="rodeo-panel__filtros">
      <AnimalesFiltros
        {...filtros}
        camposVisibles={[...CAMPOS_VISIBLES_PANEL]}
      />
      <AgregarAnimalMenu
        placement="bottom-end"
        onAgregar={onAgregarAnimal}
        onImportar={onImportarAnimales}
      />
    </div>
  );
}
