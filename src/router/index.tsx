import { RegisterPage, InicioPage, RodeoPage, RodeoMapa, RodeoPotreroDetalle, RodeoPotreroInfo, RodeoPotreroAnimales, RodeoMapaPage, RodeoMapaAnimales, RodeoMapaCultivos, AnimalDetailPage, CargarEvaluacionesPage, SesionDetailPage, ServicioDetailPage, CrearReservicioPage, ImportarAnimalesPage, LandingPage, CargaTablaPage, LoginPage, CicloPage, CicloResumen, CicloSesiones, CicloSesion, CicloParicion, CicloServicio, ConfiguracionPage, VerificarEmailPage, ActividadPage } from "./LazyPages";
import { Suspense } from "react";
import { Outlet } from "react-router-dom";
import { ErrorPage } from "@/pages/ErrorPage";
import { EsqueletoPagina } from "@/components/ui/EsqueletoPagina";
import { createBrowserRouter, Navigate } from "react-router-dom";
import { ProtectedRoute } from "./ProtectedRoute";
import { PublicRoute } from "./PublicRoute";
import AppLayout from "@/components/layout/AppLayout";

import { RedirectAnimalDetail } from "./RedirectAnimalDetail";
import { RedirectSesiones } from "./RedirectSesiones";
import { RedirectSesionesDelCiclo } from "@/features/ciclo/components/RedirectSesionesDelCiclo";

// Todo vive dentro de un ciclo: el resumen y un paso por etapa, en el orden
// del año. Las sesiones de CC se abren dentro del ciclo.
const cicloHijos = [
  { index: true, element: <CicloResumen /> },
  { path: "preparto", element: <CicloSesiones momento="PRE_PARTO" /> },
  { path: "paricion", element: <CicloParicion /> },
  { path: "preservicio", element: <CicloSesiones momento="PRE_SERVICIO" /> },
  { path: "servicio", element: <CicloServicio /> },
  { path: "sesiones", element: <RedirectSesionesDelCiclo /> },
  { path: "sesiones/:sesionId", element: <CicloSesion /> },
];

export const router = createBrowserRouter([
  {
    element: (
      <Suspense fallback={<EsqueletoPagina />}>
        <Outlet />
      </Suspense>
    ),
    errorElement: <ErrorPage />,
    children: [
      // Landing publica: accesible con o sin sesion
      { path: "/landing", element: <LandingPage /> },
      // Link del correo de confirmación: funciona con o sin sesión abierta
      { path: "/verificar-email", element: <VerificarEmailPage /> },

      // Si ya estas logeado la ruta publica te lleva directo al dashboard
      {
        element: <PublicRoute />,
        children: [
          { path: "/login", element: <LoginPage /> },
          { path: "/register", element: <RegisterPage /> },
        ],
      },
      // Si no estas logeado la ruta privada te lleva directo al login
      {
        element: <ProtectedRoute />,
        children: [
          {
            element: <AppLayout />,
            children: [
              { path: "/inicio", element: <InicioPage /> },
              { path: "/historial", element: <Navigate to="/potreros/historial" replace /> },
              { path: "/actividad", element: <Navigate to="/potreros/historial" replace /> },
              { path: "/ciclo", element: <CicloPage />, children: cicloHijos },
              { path: "/ciclo/:id", element: <CicloPage />, children: cicloHijos },
              { path: "/configuracion", element: <ConfiguracionPage /> },
              { path: "/campo", element: <Navigate to="/configuracion?seccion=campos" replace /> },
              { path: "/potreros/carga-tabla", element: <CargaTablaPage /> },
              {
                path: "/potreros",
                element: <RodeoPage />,
                children: [
                  { index: true, element: <RodeoMapa /> },
                  { path: "historial", element: <ActividadPage /> },
                ],
              },
              {
                path: "/potreros/:loteId",
                element: <RodeoPotreroDetalle />,
                children: [
                  { index: true, element: <RodeoPotreroInfo /> },
                  { path: "animales", element: <RodeoPotreroAnimales /> },
                ],
              },
              { path: "/potreros/:loteId/carga-manual", element: <CargaTablaPage /> },
              { path: "/potreros/:loteId/importar", element: <ImportarAnimalesPage /> },
              {
                path: "/mapa",
                element: <RodeoMapaPage />,
                children: [
                  { index: true, element: <RodeoMapaAnimales /> },
                  { path: "cultivos", element: <RodeoMapaCultivos /> },
                ],
              },
              { path: "/animal/:id", element: <AnimalDetailPage /> },
              { path: "/animales", element: <Navigate to="/potreros" replace /> },
              {
                path: "/animales/nuevo",
                element: <Navigate to="/potreros" replace />,
              },
              { path: "/animales/:id", element: <RedirectAnimalDetail /> },
              { path: "/sesiones", element: <RedirectSesiones /> },
              { path: "/sesiones/:id", element: <SesionDetailPage /> },
              {
                path: "/sesiones/:id/cargar",
                element: <CargarEvaluacionesPage />,
              },

              { path: "/servicios", element: <Navigate to="/ciclo/servicio" replace /> },
              {
                path: "/servicios/nuevo",
                element: <Navigate to="/ciclo/servicio?definir=1" replace />,
              },
              { path: "/servicios/:id", element: <ServicioDetailPage /> },
              {
                path: "/servicios/:id/reservicio",
                element: <CrearReservicioPage />,
              },
            ],
          },
        ],
      },

      { path: "/", element: <Navigate to="/inicio" replace /> },
      // 404 -> Deberia haber una pag de 404 en vez de inicio
      { path: "*", element: <ErrorPage notFound /> },
    ],
  },
]);
