import { useEffect, useState } from "react";
import { localNaiveNow } from "@/utils/localDateTime";
import { getAvisoServicio } from "./cicloService";
import type { AvisoServicio } from "./types";

const CLAVE_OCULTO = "vacca.avisoServicio.oculto";

/** Aviso para definir el servicio del ciclo actual. Se vuelve a consultar en
 * cada cambio de pantalla, así desaparece apenas se crea el servicio. */
export function useAvisoServicio(pathname: string) {
  const [aviso, setAviso] = useState<AvisoServicio | null>(null);
  const [oculto, setOculto] = useState(() => localStorage.getItem(CLAVE_OCULTO));

  useEffect(() => {
    let cancelado = false;
    getAvisoServicio()
      .then((data) => !cancelado && setAviso(data))
      .catch(() => !cancelado && setAviso(null));
    return () => {
      cancelado = true;
    };
  }, [pathname]);

  // La advertencia se puede ocultar hasta el día siguiente; la urgente no.
  const marca = aviso ? `${aviso.ciclo_id}:${localNaiveNow().slice(0, 10)}` : "";
  const ocultar = () => {
    localStorage.setItem(CLAVE_OCULTO, marca);
    setOculto(marca);
  };
  const visibleEnBanda =
    aviso?.nivel === "URGENTE" || (aviso?.nivel === "ADVERTENCIA" && oculto !== marca);

  return { aviso, visibleEnBanda, ocultar };
}
