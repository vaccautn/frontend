import { Button, Menu, Portal } from "@chakra-ui/react";
import {
  IconChevronDown,
  IconFileSpreadsheet,
  IconTable,
} from "@tabler/icons-react";
import "./agregar-animal-menu.css";

type Props = {
  onCargaManual: () => void;
  onImportar: () => void;
};

/** Botón "Importar datos" con un menú para elegir entre cargar en tabla o
 * importar desde un archivo. */
export function AgregarAnimalBotones({ onCargaManual, onImportar }: Props) {
  return (
    <div className="agregar-animal__botones">
      <Menu.Root positioning={{ placement: "bottom-start", gutter: 10 }}>
        <Menu.Trigger asChild>
          <Button variant="outline" borderRadius="full">
            <IconFileSpreadsheet size={18} stroke={1.75} />
            Agregar animales
            <IconChevronDown size={16} stroke={1.75} />
          </Button>
        </Menu.Trigger>
        <Portal>
          <Menu.Positioner>
            <Menu.Content className="agregar-animal__menu">
              <Menu.Item value="tabla" onSelect={onCargaManual}>
                <span className="agregar-animal__icono">
                  <IconTable size={18} stroke={1.75} />
                </span>
                <span className="agregar-animal__texto">
                  <strong>Carga manual</strong>
                  <span>Varios animales en una tanda</span>
                </span>
              </Menu.Item>
              <Menu.Item value="importar" onSelect={onImportar}>
                <span className="agregar-animal__icono">
                  <IconFileSpreadsheet size={18} stroke={1.75} />
                </span>
                <span className="agregar-animal__texto">
                  <strong>Importar datos</strong>
                  <span>Subí una planilla CSV o Excel</span>
                </span>
              </Menu.Item>
            </Menu.Content>
          </Menu.Positioner>
        </Portal>
      </Menu.Root>
    </div>
  );
}
