import "./layout.css";
import { useLayoutEffect, useRef, useState } from "react";
import { Outlet, useLocation } from "react-router-dom";
import { Sidebar } from "./SideBar";
import { BottomNav } from "./BottomNav";
import { BuscadorAnimalesProvider } from "@/features/animales/components/BuscadorAnimales";
import { useAvisoServicio } from "@/features/ciclo/useAvisoServicio";
import { LectorProvider } from "@/features/lector";
import { CampoActivoProvider, CampoActual } from "@/features/campo/CampoActivo";
import { ToastContainer, type IconProps } from "react-toastify";
import {
  IconAlertTriangle,
  IconCheck,
  IconInfoSmall,
  IconX,
} from "@tabler/icons-react";

const ICONOS_TOAST = {
  success: IconCheck,
  error: IconX,
  warning: IconAlertTriangle,
  info: IconInfoSmall,
};

/** Ícono de los toasts: círculo del color del tipo (verde éxito, rojo
 * error de la paleta) con el glifo en blanco. */
function ToastIcono({ type }: IconProps) {
  if (type === "default") return null;
  const Icono = ICONOS_TOAST[type];
  return (
    <span className={`toast-icono toast-icono--${type}`}>
      <Icono size={type === "info" ? 22 : 15} stroke={2.75} />
    </span>
  );
}

export default function AppLayout() {
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const { pathname } = useLocation();
  const { aviso, visibleEnBanda, ocultar } = useAvisoServicio(pathname);
  // Hay que definir el servicio pronto: se marca "Ciclo reproductivo" en el menú.
  const cicloConAviso =
    aviso?.nivel === "ADVERTENCIA" || aviso?.nivel === "URGENTE";
  const contentRef = useRef<HTMLElement>(null);
  const contentInnerRef = useRef<HTMLDivElement>(null);
  // Las pestañas del ciclo son una sola pantalla: al cambiar de pestaña el
  // scroll no se restaura, solo cambia el contenido del panel.
  const scrollKey = pathname.replace(/^(\/ciclo(?:\/\d+)?)\/.*$/, "$1");
  useLayoutEffect(() => {
    const main = contentRef.current;
    if (!main) return;
    const key = `vacca.scroll.${scrollKey}`;
    const saved = Number(sessionStorage.getItem(key)) || 0;
    let restaurando = true;
    let ultimaPosicion = saved;
    const restore = () => {
      if (restaurando) main.scrollTop = saved;
    };
    restore();
    const observer = new ResizeObserver(restore);
    if (contentInnerRef.current) observer.observe(contentInnerRef.current);
    const userInteraction = () => {
      restaurando = false;
      observer.disconnect();
    };
    const guardarScroll = () => {
      if (!restaurando || main.scrollTop >= saved) {
        ultimaPosicion = main.scrollTop;
        sessionStorage.setItem(key, String(ultimaPosicion));
      }
    };
    main.addEventListener("scroll", guardarScroll, { passive: true });
    main.addEventListener("pointerdown", userInteraction, { passive: true });
    main.addEventListener("wheel", userInteraction, { passive: true });
    main.addEventListener("touchstart", userInteraction, { passive: true });
    return () => {
      sessionStorage.setItem(key, String(ultimaPosicion));
      observer.disconnect();
      main.removeEventListener("wheel", userInteraction);
      main.removeEventListener("touchstart", userInteraction);
      main.removeEventListener("pointerdown", userInteraction);
      main.removeEventListener("scroll", guardarScroll);
    };
  }, [scrollKey]);
  // Full-bleed para las pestañas de Rodeo (animales y mapa) y su drawer hijo
  // "nuevo" — NO para /rodeo/importar ni /rodeo/:id (detalle de animal), que son
  // páginas hermanas con layout normal.
  const isFullBleed =
    pathname === "/rodeo" ||
    pathname === "/rodeo/mapa" ||
    pathname.startsWith("/rodeo/nuevo");
  // Configuración maneja su propio scroll interno: la nav de secciones queda
  // fija y solo el panel de contenido (a la derecha) scrollea.
  const isFitContent = pathname.startsWith("/configuracion");

  return (
    <CampoActivoProvider>
      <LectorProvider>
        <BuscadorAnimalesProvider>
          <div className="app-shell">
            <Sidebar
              aviso={aviso}
              mostrarAviso={visibleEnBanda}
              onCerrarAviso={ocultar}
              isOpen={isSidebarOpen}
              onToggle={() => setIsSidebarOpen((open) => !open)}
            />
            <div className="app-shell__main">
              <div className="app-shell__card">
                <header className="app-shell__topbar">
                  <CampoActual />
                </header>
                <main
                  ref={contentRef}
                  className={`app-shell__content${isFullBleed ? " app-shell__content--full" : ""}`}
                >
                  <div
                    ref={contentInnerRef}
                    className={`app-shell__content-inner${isFullBleed ? " app-shell__content-inner--full" : isFitContent ? " app-shell__content-inner--fit" : ""}`}
                  >
                    <Outlet />
                  </div>
                </main>
              </div>
              <BottomNav cicloConAviso={cicloConAviso} />
            </div>
            <ToastContainer
              position="bottom-right"
              autoClose={3000}
              icon={ToastIcono}
            />
          </div>
        </BuscadorAnimalesProvider>
      </LectorProvider>
    </CampoActivoProvider>
  );
}
