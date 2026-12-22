import { lazy } from "react";

export const RegisterPage = lazy(() => import("@/pages/RegisterPage"));
export const VerificarEmailPage = lazy(() => import("@/pages/VerificarEmailPage"));
export const InicioPage = lazy(() =>
  import("@/pages/InicioPage").then((module) => ({
    default: module.InicioPage,
  })),
);
export const RodeoPage = lazy(() =>
  import("@/pages/RodeoPage").then((module) => ({ default: module.RodeoPage })),
);
export const RodeoMapa = lazy(() =>
  import("@/pages/RodeoMapa").then((module) => ({ default: module.RodeoMapa })),
);
export const RodeoPotreroDetalle = lazy(() =>
  import("@/pages/RodeoPotreroDetalle").then((module) => ({
    default: module.RodeoPotreroDetalle,
  })),
);
export const RodeoPotreroInfo = lazy(() =>
  import("@/features/rodeo/components/DashboardCompleto/RodeoPotreroInfo").then((module) => ({
    default: module.RodeoPotreroInfo,
  })),
);
export const RodeoPotreroAnimales = lazy(() =>
  import("@/features/rodeo/components/DashboardCompleto/RodeoPotreroAnimales").then((module) => ({
    default: module.RodeoPotreroAnimales,
  })),
);
export const RodeoMapaPage = lazy(() =>
  import("@/pages/RodeoMapaPage").then((module) => ({
    default: module.RodeoMapaPage,
  })),
);
export const RodeoMapaAnimales = lazy(() =>
  import("@/pages/RodeoMapaAnimales").then((module) => ({
    default: module.RodeoMapaAnimales,
  })),
);
export const RodeoMapaCultivos = lazy(() =>
  import("@/pages/RodeoMapaCultivos").then((module) => ({
    default: module.RodeoMapaCultivos,
  })),
);
export const AnimalDetailPage = lazy(() =>
  import("@/pages/AnimalDetailPage").then((module) => ({
    default: module.AnimalDetailPage,
  })),
);
export const CargarEvaluacionesPage = lazy(() =>
  import("@/pages/CargarEvaluacionPage").then((module) => ({
    default: module.CargarEvaluacionesPage,
  })),
);
export const SesionDetailPage = lazy(() =>
  import("@/pages/SesionDetailPage").then((module) => ({
    default: module.SesionDetailPage,
  })),
);
export const ServicioDetailPage = lazy(() =>
  import("@/pages/ServicioDetailPage").then((module) => ({
    default: module.ServicioDetailPage,
  })),
);
export const CrearReservicioPage = lazy(() =>
  import("@/pages/CrearReservicioPage").then((module) => ({
    default: module.CrearReservicioPage,
  })),
);
export const ImportarAnimalesPage = lazy(() =>
  import("@/pages/ImportarAnimalesPage").then((module) => ({
    default: module.ImportarAnimalesPage,
  })),
);
export const LandingPage = lazy(() =>
  import("@/pages/LandingPage").then((module) => ({
    default: module.LandingPage,
  })),
);
export const ActividadPage = lazy(() =>
  import("@/pages/ActividadPage").then((module) => ({
    default: module.ActividadPage,
  })),
);
export const CargaTablaPage = lazy(() =>
  import("@/pages/CargaTablaPage").then((module) => ({
    default: module.CargaTablaPage,
  })),
);
export const LoginPage = lazy(() => import("@/pages/LoginPage"));
export const CicloPage = lazy(() =>
  import("@/pages/CicloPage").then((module) => ({ default: module.CicloPage })),
);
export const ConfiguracionPage = lazy(() =>
  import("@/pages/ConfiguracionPage").then((module) => ({
    default: module.ConfiguracionPage,
  })),
);
export const CicloResumen = lazy(() =>
  import("@/features/ciclo/components/CicloResumen").then((module) => ({
    default: module.CicloResumen,
  })),
);
export const CicloSesion = lazy(() =>
  import("@/features/ciclo/components/CicloSesion").then((module) => ({
    default: module.CicloSesion,
  })),
);

export const CicloSesiones = lazy(() =>
  import("@/features/ciclo/components/CicloSesiones").then((module) => ({
    default: module.CicloSesiones,
  })),
);
export const CicloParicion = lazy(() =>
  import("@/features/ciclo/components/CicloParicion").then((module) => ({
    default: module.CicloParicion,
  })),
);

export const CicloServicio = lazy(() =>
  import("@/features/ciclo/components/CicloServicio").then((module) => ({
    default: module.CicloServicio,
  })),
);
