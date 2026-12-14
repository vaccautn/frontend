import { Button } from "@chakra-ui/react";
import { IconArrowRight } from "@tabler/icons-react";

type Props = {
  onVerDetalle: () => void;
};

export function RodeoPanelFooter({ onVerDetalle }: Props) {
  return (
    <div className="rodeo-panel__footer">
      <Button width="100%" colorPalette="brand" onClick={onVerDetalle}>
        Ver detalle del lote
        <IconArrowRight size={16} />
      </Button>
    </div>
  );
}
