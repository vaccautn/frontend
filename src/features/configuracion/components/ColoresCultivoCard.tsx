import { useEffect, useState } from "react";
import { Button, ColorPicker, Portal, parseColor } from "@chakra-ui/react";
import { toast } from "react-toastify";
import { CULTIVOS } from "@/features/lotes/constants";
import { getColoresCultivo, setColoresCultivo } from "@/features/lotes/services/cultivoLoteService";
import { colorPorCultivo } from "@/features/mapa/utils/cultivoColor";

/** Color de cada tipo de cultivo en el mapa y en la lista de /mapa/cultivos
 * — una preferencia personal (como la escala de CC), con la paleta fija de
 * cultivoColor.ts como default mientras no se personalice ninguna. */
export function ColoresCultivoCard() {
  const [colores, setColores] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [guardando, setGuardando] = useState(false);

  useEffect(() => {
    getColoresCultivo()
      .then(setColores)
      .catch(() => toast.error("No se pudieron cargar los colores de cultivo."))
      .finally(() => setLoading(false));
  }, []);

  const guardar = async () => {
    setGuardando(true);
    try {
      const guardados = await setColoresCultivo(colores);
      setColores(guardados);
      toast.success("Colores de cultivo actualizados.");
    } catch {
      toast.error("No se pudieron guardar los colores.");
    } finally {
      setGuardando(false);
    }
  };

  if (loading) return null;

  return (
    <div className="configuracion__tarjeta">
      <h2>Colores de cultivo</h2>
      <p className="configuracion__ayuda">
        El color con el que se ve cada cultivo en el mapa y en la lista de la tab Cultivos. Es tuyo: cada
        miembro del campo puede elegir el suyo.
      </p>
      <div className="configuracion__colores-cultivo">
        {CULTIVOS.map(({ value, label }) => (
          <ColorPicker.Root
            key={value}
            className="configuracion__color-cultivo"
            value={parseColor(colores[value] ?? colorPorCultivo(value))}
            onValueChange={(details) =>
              setColores((actual) => ({ ...actual, [value]: details.value.toString("hex") }))
            }>
            <ColorPicker.HiddenInput />
            <ColorPicker.Label>{label}</ColorPicker.Label>
            <ColorPicker.Control>
              <ColorPicker.Trigger>
                <ColorPicker.ValueSwatch />
              </ColorPicker.Trigger>
            </ColorPicker.Control>
            <Portal>
              <ColorPicker.Positioner>
                <ColorPicker.Content>
                  <ColorPicker.Area>
                    <ColorPicker.AreaBackground />
                    <ColorPicker.AreaThumb />
                  </ColorPicker.Area>
                  <ColorPicker.ChannelSlider channel="hue">
                    <ColorPicker.ChannelSliderTrack />
                    <ColorPicker.ChannelSliderThumb />
                  </ColorPicker.ChannelSlider>
                  <ColorPicker.EyeDropperTrigger />
                </ColorPicker.Content>
              </ColorPicker.Positioner>
            </Portal>
          </ColorPicker.Root>
        ))}
      </div>
      <div className="configuracion__acciones">
        <Button colorPalette="brand" loading={guardando} loadingText="Guardando..." onClick={guardar}>
          Guardar colores
        </Button>
      </div>
    </div>
  );
}
