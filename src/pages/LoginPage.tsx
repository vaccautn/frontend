import { useMemo, useState } from "react";
import type { ChangeEvent, FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { Alert, Button } from "@chakra-ui/react";
import { useAuth } from "@/features/auth";
import {
  consumirAvisoSesionVencida,
  initialLoginValues,
  loginProducer,
  normalizeBackendDetail,
  ReenviarVerificacion,
  saveSession,
  validateLoginForm,
  type LoginFieldErrors,
  type LoginValues,
} from "../features/auth";
import AuthTextField from "../features/auth/components/AuthTextField";
import { IconArrowUpRight } from "@tabler/icons-react";
import { VaccaIsotipo } from "@/components/ui/VaccaIsotipo";
import { ApiError } from "../services/httpClient";

function LoginPage() {
  const { refreshSession } = useAuth();
  const navigate = useNavigate();
  const [values, setValues] = useState<LoginValues>(initialLoginValues);
  const [errors, setErrors] = useState<LoginFieldErrors>({});
  const [formError, setFormError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  // Credenciales de un registro que todavía no confirmó el correo: con ellas se
  // reenvía el correo sin volver a pedirlas. Solo en memoria.
  const [sinVerificar, setSinVerificar] = useState<{
    email: string;
    password: string;
    message: string;
  } | null>(null);

  const sesionVencida = useMemo(() => consumirAvisoSesionVencida(), []);

  const updateField =
    (field: keyof LoginValues) => (event: ChangeEvent<HTMLInputElement>) => {
      setValues((current) => ({ ...current, [field]: event.target.value }));
      setErrors((current) => ({ ...current, [field]: undefined }));
      setFormError("");
      setSinVerificar(null);
    };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (isSubmitting) {
      return;
    }

    const nextErrors = validateLoginForm(values);
    setErrors(nextErrors);
    setFormError("");
    setSinVerificar(null);

    if (Object.keys(nextErrors).length > 0) {
      return;
    }

    setIsSubmitting(true);

    try {
      const response = await loginProducer({
        email: values.email.trim(),
        password: values.password,
      });

      saveSession(response.access_token, response.token_type, response.user);
      refreshSession();
      navigate("/inicio");
    } catch (error) {
      if (error instanceof ApiError && error.data?.code === "EMAIL_NO_VERIFICADO") {
        setSinVerificar({
          email: values.email.trim(),
          password: values.password,
          message: error.detail,
        });
      } else if (error instanceof ApiError) {
        setFormError(normalizeBackendDetail(error.detail));
      } else {
        setFormError("No se pudo iniciar sesión. Probá nuevamente.");
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <main className="auth-shell">
      <a href="/landing" className="auth-landing">
        <span className="auth-landing__icono" aria-hidden="true">
          <VaccaIsotipo size={22} variante="mono" />
        </span>
        <span className="auth-landing__texto">
          <span className="auth-landing__eyebrow">El proyecto</span>
          <span className="auth-landing__titulo">Conocé VACCA</span>
        </span>
        <IconArrowUpRight className="auth-landing__flecha" size={18} stroke={2} />
        <span className="auth-landing__preview" aria-hidden="true">
          <img src="/landing/inicio.jpg" alt="" loading="lazy" />
          <span className="auth-landing__preview-texto">
            Rodeo, sesiones de condición corporal y servicios en un solo lugar.
          </span>
        </span>
      </a>
      <div className="auth-columna">
        <div className="auth-brand">
          <VaccaIsotipo size={64} />
          <span className="auth-brand__texto">
            <span className="vacca-wordmark">vacca</span>
            <span className="auth-brand__lema">Gestión bovina</span>
          </span>
        </div>
      <section className="auth-panel" aria-labelledby="login-title">
        <div className="panel-heading panel-heading--centrado">
          {/*<p className="eyebrow">Acceso de productores</p>*/}
          <h1 id="login-title">Iniciar sesión</h1>
          {/*<p className="muted">
            Entrá con el correo electrónico y la contraseña de tu cuenta.
          </p>*/}
        </div>

        {sesionVencida && !formError && !sinVerificar ? (
          <Alert.Root status="info" colorPalette="brand" className="auth-alert">
            <Alert.Indicator />
            <Alert.Content>
              <Alert.Description>
                Tu sesión venció. Volvé a ingresar para continuar.
              </Alert.Description>
            </Alert.Content>
          </Alert.Root>
        ) : null}

        {formError ? (
          <Alert.Root
            status="error"
            colorPalette="danger"
            className="auth-alert"
          >
            <Alert.Indicator />
            <Alert.Content>
              <Alert.Description>{formError}</Alert.Description>
            </Alert.Content>
          </Alert.Root>
        ) : null}

        {sinVerificar ? (
          <div className="auth-form">
            <Alert.Root
              status="warning"
              colorPalette="warning"
              className="auth-alert"
            >
              <Alert.Indicator />
              <Alert.Content>
                <Alert.Description>{sinVerificar.message}</Alert.Description>
              </Alert.Content>
            </Alert.Root>
            <ReenviarVerificacion
              email={sinVerificar.email}
              password={sinVerificar.password}
            />
          </div>
        ) : null}

        <form className="auth-form" onSubmit={handleSubmit} noValidate>
          <AuthTextField
            id="login-email"
            label="Correo electrónico"
            name="email"
            type="email"
            autoComplete="email"
            value={values.email}
            onChange={updateField("email")}
            error={errors.email}
          />

          <AuthTextField
            id="login-password"
            label="Contraseña"
            name="password"
            type="password"
            autoComplete="current-password"
            value={values.password}
            onChange={updateField("password")}
            error={errors.password}
          />

          <Button
            type="submit"
            colorPalette="brand"
            size="lg"
            className="auth-submit"
            loading={isSubmitting}
            loadingText="Ingresando..."
          >
            Continuar
          </Button>
        </form>

        <p className="auth-footer">
          ¿Todavía no tenés cuenta? <a href="/register">Creá una acá</a>
        </p>
      </section>
      </div>
    </main>
  );
}

export default LoginPage;
