import type { ReactNode } from "react";
import { IconButton } from "@chakra-ui/react";
import {
  IconLayoutSidebarRightCollapse,
  IconLayoutSidebarRightExpand,
  IconX,
} from "@tabler/icons-react";

type Props = {
  breadcrumb: ReactNode;
  colapsado: boolean;
  onToggle: () => void;
  onClose: () => void;
};

export function RodeoPanelHeader({
  breadcrumb,
  colapsado,
  onToggle,
  onClose,
}: Props) {
  const toggleLabel = colapsado ? "Abrir panel" : "Cerrar panel";
  return (
    <div className="rodeo-panel__header">
      <div className="rodeo-panel__colapsable" inert={colapsado}>
        {breadcrumb}
      </div>
      <div className="rodeo-panel__header-botones">
        <IconButton
          variant="ghost"
          size="md"
          className="rodeo-panel__header-boton"
          onClick={onToggle}
          aria-label={toggleLabel}
          title={toggleLabel}>
          {colapsado ? (
            <IconLayoutSidebarRightExpand size={20} stroke={1.75} />
          ) : (
            <IconLayoutSidebarRightCollapse size={20} stroke={1.75} />
          )}
        </IconButton>
        <IconButton
          variant="ghost"
          size="md"
          className="rodeo-panel__header-boton rodeo-panel__cerrar"
          onClick={onClose}
          aria-label="Volver al dashboard"
          title="Volver al dashboard">
          <IconX size={20} stroke={1.75} />
        </IconButton>
      </div>
    </div>
  );
}
