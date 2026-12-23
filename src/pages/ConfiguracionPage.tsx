import { useEffect, useState, type FormEvent } from "react";
import { Navigate, useSearchParams } from "react-router-dom";
import { Button, Field, Input, NativeSelect } from "@chakra-ui/react";
import { toast } from "react-toastify";
import { normalizeBackendDetail, updateStoredUser, useAuth } from "@/features/auth";
import { actualizarConfiguracion, getConfiguracion } from "@/features/ciclo/cicloService";
import type { Configuracion, ConfiguracionCiclo } from "@/features/ciclo/types";
import { ApiError } from "@/services/httpClient";
import { ColoresCultivoCard } from "@/features/configuracion/components/ColoresCultivoCard";
import { CamposPage } from "./CamposPage";
import { BotonLector } from "@/features/lector";
import { EsqueletoPagina } from "@/components/ui/EsqueletoPagina";
import "@/features/configuracion/configuracion.css";

const SECCIONES = [
  { id: "ciclo", label: "Ciclo reproductivo" },
  { id: "visualizacion", label: "Visualización" },
  { id: "campos", label: "Campos y colaboradores" },
  { id: "lector", label: "Lector" },
] as const;

type SeccionId = (typeof SECCIONES)[number]["id"];

const MESES = [
  "enero", "febrero", "marzo", "abril", "mayo", "junio",
  "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre",
];

type CampoDias = Exclude<keyof ConfiguracionCiclo, "servicio_inicio_mes" | "servicio_inicio_dia">;

const CAMPOS_DIAS: { campo: CampoDias; label: string; ayuda: string }[] = [
  { campo: "duracion_servicio_dias", label: "Duración del servicio", ayuda: "Días que los toros están con los vientres." },
  { campo: "dias_cc_preservicio", label: "CC pre-servicio", ayuda: "Días antes del inicio del servicio." },
  { campo: "dias_cc_preparto", label: "CC pre-parto", ayuda: "Días antes del inicio de la parición." },
  { campo: "dias_tacto", label: "Tacto y destete", ayuda: "Días después del fin del servicio. Cierra el ciclo." },
];

const CAMPOS_VENTANA: { campo: CampoDias; label: string; ayuda: string }[] = [
  { campo: "ventana_preservicio_dias", label: "Pre-servicio, hasta", ayuda: "Días antes del servicio en que una sesión cuenta como pre-servicio." },
  { campo: "ventana_preparto_dias", label: "Pre-parto, hasta", ayuda: "Más allá de la ventana pre-servicio y hasta estos días antes, cuenta como pre-parto." },
];

/** Configuración: lo del ciclo es del campo (lo comparten sus miembros); la
 * escala, de cada usuario. Campos y colaboradores también viven
 * acá (/campo redirige); cambiar de campo se hace desde el menú de la cuenta. */
export function ConfiguracionPage() {
  const [params, setParams] = useSearchParams();
  const seccion: SeccionId =
    SECCIONES.find((s) => s.id === params.get("seccion"))?.id ?? "ciclo";
  // El historial era una sección de Configuración; ahora tiene su página.
  if (params.get("seccion") === "historial") return <Navigate to="/historial" replace />;

  return (
    <section className="configuracion">
      <div className="section-header">
        <h1>Configuración</h1>
      </div>

      <div className="configuracion__layout">
        <nav className="configuracion__nav" aria-label="Secciones de configuración">
          {SECCIONES.map(({ id, label }) => (
            <button
              key={id}
              type="button"
              aria-current={seccion === id ? "page" : undefined}
              className={`configuracion__tab${seccion === id ? " configuracion__tab--activa" : ""}`}
              onClick={() => setParams({ seccion: id }, { replace: true })}>
              {label}
            </button>
          ))}
        </nav>

        <div className="configuracion__contenido">
          {seccion === "campos" ? (
            <CamposPage />
          ) : seccion === "lector" ? (
            <SeccionLector />
          ) : (
            <SeccionesConDatos seccion={seccion} />
          )}
        </div>
      </div>
    </section>
  );
}

function SeccionLector() {
  return (
    <section className="gestion-page">
      <div className="section-header">
        <h1>Lector</h1>
      </div>
      <p className="gestion-page__intro">
        Conectá el lector de caravanas VaccaWho para buscar animales y cargar evaluaciones leyendo el tag. La
        conexión sigue activa mientras navegás por la aplicación. Funciona en Chrome o Edge de escritorio.
      </p>
      <div>
        <BotonLector />
      </div>
    </section>
  );
}

function SeccionesConDatos({ seccion }: { seccion: "ciclo" | "visualizacion" }) {
  const [config, setConfig] = useState<Configuracion | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    getConfiguracion()
      .then(setConfig)
      .catch(() => setError("No se pudo cargar la configuración."));
  }, []);

  if (error) return <p className="status-message error">{error}</p>;
  if (!config) return <EsqueletoPagina />;
  return seccion === "ciclo" ? (
    <FormCiclo config={config} onGuardado={setConfig} />
  ) : (
    <div className="configuracion__secciones">
      <SeccionEscala config={config} onGuardado={setConfig} />
      <ColoresCultivoCard />
    </div>
  );
}

function mensajeError(err: unknown, porDefecto: string) {
  return err instanceof ApiError ? (normalizeBackendDetail(err.detail) ?? porDefecto) : porDefecto;
}

function SeccionEscala({ config, onGuardado }: { config: Configuracion; onGuardado: (c: Configuracion) => void }) {
  const { refreshSession } = useAuth();
  const [guardando, setGuardando] = useState(false);

  const elegir = async (escala: 5 | 9) => {
    if (escala === config.escala_cc || guardando) return;
    setGuardando(true);
    try {
      const nueva = await actualizarConfiguracion({ escala_cc: escala });
      updateStoredUser({ escala_cc: nueva.escala_cc });
      refreshSession();
      onGuardado(nueva);
      toast.success(`La CC se muestra de 1 a ${escala}.`);
    } catch (err) {
      toast.error(mensajeError(err, "No se pudo cambiar la escala."));
    } finally {
      setGuardando(false);
    }
  };

  return (
    <div className="configuracion__tarjeta">
      <h2>Escala de condición corporal</h2>
      <p className="configuracion__ayuda">
        Cómo ves la CC en toda la app. Es tuya: cada miembro del campo elige la suya.
        Los datos se guardan siempre en la escala de 1 a 5, así que cambiarla no modifica nada cargado.
      </p>
      <div className="configuracion__segmentos" role="radiogroup" aria-label="Escala de CC">
        {([5, 9] as const).map((escala) => (
          <button
            key={escala}
            type="button"
            role="radio"
            aria-checked={config.escala_cc === escala}
            disabled={guardando}
            className={`configuracion__segmento${config.escala_cc === escala ? " configuracion__segmento--activo" : ""}`}
            onClick={() => elegir(escala)}>
            1 a {escala}
          </button>
        ))}
      </div>
      <p className="configuracion__nota">
        {config.escala_cc === 9
          ? "En 1 a 9 se cargan los valores impares (1, 3, 5, 7 y 9), que son los que tienen equivalente exacto en 1 a 5. Los promedios se convierten con la misma cuenta: un 3,4 se ve como 5,8."
          : "Equivalencias con 1 a 9: 1 → 1, 2 → 3, 3 → 5, 4 → 7 y 5 → 9."}
      </p>
    </div>
  );
}

function FormCiclo({ config, onGuardado }: { config: Configuracion; onGuardado: (c: Configuracion) => void }) {
  const [valores, setValores] = useState<ConfiguracionCiclo>(config.ciclo);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState("");
  const cambio = JSON.stringify(valores) !== JSON.stringify(config.ciclo);

  const setValor = (campo: keyof ConfiguracionCiclo, valor: string) => {
    setValores((actual) => ({ ...actual, [campo]: Number(valor) }));
    setError("");
  };

  const guardar = async (event: FormEvent) => {
    event.preventDefault();
    setGuardando(true);
    try {
      const nueva = await actualizarConfiguracion({ ciclo: valores });
      onGuardado(nueva);
      setValores(nueva.ciclo);
      toast.success("Configuración guardada. El ciclo en curso se replanificó.");
    } catch (err) {
      setError(mensajeError(err, "No se pudo guardar la configuración."));
    } finally {
      setGuardando(false);
    }
  };

  const campoDias = ({ campo, label, ayuda }: { campo: CampoDias; label: string; ayuda: string }) => {
    const [min, max] = config.limites[campo] ?? [1, 365];
    const valor = valores[campo];
    const fuera = valor < min || valor > max;
    return (
      <Field.Root key={campo} invalid={fuera}>
        <Field.Label>{label}</Field.Label>
        <div className="configuracion__dias">
          <Input
            type="number"
            inputMode="numeric"
            min={min}
            max={max}
            value={String(valor)}
            onChange={(e) => setValor(campo, e.target.value)}
          />
          <span>días</span>
        </div>
        <Field.HelperText>
          {ayuda} Entre {min} y {max}.
        </Field.HelperText>
      </Field.Root>
    );
  };

  return (
    <form className="configuracion__tarjeta" onSubmit={guardar} noValidate>
      <h2>Fechas y duraciones del ciclo</h2>
      <p className="configuracion__ayuda">
        Son del campo: las comparten todos sus miembros. Cada ciclo arranca solo cuando termina el anterior y
        se planifica con estos valores. Un cambio replanifica el ciclo en curso; los ciclos terminados conservan sus fechas.
      </p>

      {error && (
        <p className="status-message error" role="alert">
          {error}
        </p>
      )}

      <fieldset className="configuracion__grupo">
        <legend>Inicio del servicio</legend>
        <div className="configuracion__fecha">
          <Field.Root>
            <Field.Label>Día</Field.Label>
            <Input
              type="number"
              min={1}
              max={31}
              value={String(valores.servicio_inicio_dia)}
              onChange={(e) => setValor("servicio_inicio_dia", e.target.value)}
            />
          </Field.Root>
          <Field.Root>
            <Field.Label>Mes</Field.Label>
            <NativeSelect.Root>
              <NativeSelect.Field
                value={String(valores.servicio_inicio_mes)}
                onChange={(e) => setValor("servicio_inicio_mes", e.target.value)}>
                {MESES.map((mes, i) => (
                  <option key={mes} value={i + 1}>
                    {mes}
                  </option>
                ))}
              </NativeSelect.Field>
              <NativeSelect.Indicator />
            </NativeSelect.Root>
          </Field.Root>
        </div>
        <p className="configuracion__nota">
          La parición se calcula sola: 283 días de gestación desde el servicio anterior.
        </p>
      </fieldset>

      <fieldset className="configuracion__grupo">
        <legend>Etapas</legend>
        <div className="configuracion__campos">{CAMPOS_DIAS.map(campoDias)}</div>
      </fieldset>

      <fieldset className="configuracion__grupo">
        <legend>Momento sugerido para las sesiones nuevas</legend>
        <div className="configuracion__campos">{CAMPOS_VENTANA.map(campoDias)}</div>
        <p className="configuracion__nota">
          Antes de eso, o durante y después del servicio, la sesión queda como "otro momento". Siempre se puede
          cambiar a mano en el detalle de la sesión.
        </p>
      </fieldset>

      <div className="configuracion__acciones">
        <Button type="button" variant="ghost" disabled={!cambio || guardando} onClick={() => setValores(config.ciclo)}>
          Descartar
        </Button>
        <Button type="submit" colorPalette="brand" loading={guardando} disabled={!cambio}>
          Guardar
        </Button>
      </div>
    </form>
  );
}
