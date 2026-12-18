import { useNavigate } from "react-router-dom";
import { Button, Menu, Portal } from "@chakra-ui/react";
import {
  IconChevronDown,
  IconFileSpreadsheet,
  IconSquareRoundedPlus,
  IconTable,
} from "@tabler/icons-react";
import "./agregar-animal-menu.css";

type Props = {
  onAgregar: () => void;
  onImportar: () => void;
};

/** "Agregar animal" como botón aparte, y "Cargar en tabla" / "Importar
 * archivo" agrupados en un botón "Importar datos" con su propio menú. */
export function AgregarAnimalBotones({ onAgregar, onImportar }: Props) {
  const navigate = useNavigate();
  return (
    <div className="agregar-animal__botones">
      <Menu.Root positioning={{ placement: "bottom-start", gutter: 10 }}>
        <Menu.Trigger asChild>
          <Button variant="outline" borderRadius="full">
            <IconFileSpreadsheet size={18} stroke={1.75} />
            Importar datos
            <IconChevronDown size={16} stroke={1.75} />
          </Button>
        </Menu.Trigger>
        <Portal>
          <Menu.Positioner>
            <Menu.Content className="agregar-animal__menu">
              <Menu.Item
                value="tabla"
                onSelect={() => navigate("/rodeo/carga-tabla")}>
                <span className="agregar-animal__icono">
                  <IconTable size={18} stroke={1.75} />
                </span>
                <span className="agregar-animal__texto">
                  <strong>Cargar en tabla</strong>
                  <span>Varios animales en una tanda</span>
                </span>
              </Menu.Item>
              <Menu.Item value="importar" onSelect={onImportar}>
                <span className="agregar-animal__icono">
                  <IconFileSpreadsheet size={18} stroke={1.75} />
                </span>
                <span className="agregar-animal__texto">
                  <strong>Importar desde archivo</strong>
                  <span>Subí una planilla CSV o Excel</span>
                </span>
              </Menu.Item>
            </Menu.Content>
          </Menu.Positioner>
        </Portal>
      </Menu.Root>
      <Button colorPalette="brand" onClick={onAgregar}>
        <IconSquareRoundedPlus size={18} stroke={1.75} />
        Agregar animal
      </Button>
    </div>
  );
}
