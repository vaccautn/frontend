import { StrictMode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderConApp } from "@/test/render";
import { ApiError } from "@/services/httpClient";
import { AuthContext } from "@/features/auth/store/useAuth";
import VerificarEmailPage from "@/pages/VerificarEmailPage";
import RegisterPage from "@/pages/RegisterPage";
import LoginPage from "@/pages/LoginPage";

const servicio = vi.hoisted(() => ({
  verifyEmail: vi.fn(),
  resendVerification: vi.fn(),
  registerProducer: vi.fn(),
  loginProducer: vi.fn(),
  logoutProducer: vi.fn(),
}));

vi.mock("@/features/auth/services/authService", () => servicio);

const REENVIO_OK = {
  message: "Si el correo y la contraseña corresponden a un registro sin confirmar, te enviamos un correo nuevo. Revisá tu casilla.",
};

function errorApi(status: number, code: string, message: string) {
  return new ApiError(status, { code, message });
}

beforeEach(() => {
  vi.clearAllMocks();
  servicio.resendVerification.mockResolvedValue(REENVIO_OK);
});

describe("VerificarEmailPage", () => {
  const abrir = (ruta = "/verificar-email?token=abc123") =>
    renderConApp(
      <StrictMode>
        <VerificarEmailPage />
      </StrictMode>,
      { ruta },
    );

  it("verifica el token una sola vez aunque React ejecute el efecto dos veces", async () => {
    servicio.verifyEmail.mockResolvedValue({ message: "ok" });

    abrir();

    expect(await screen.findByRole("heading", { name: "Tu correo fue verificado" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Ir a iniciar sesión" })).toBeInTheDocument();
    expect(servicio.verifyEmail).toHaveBeenCalledTimes(1);
    expect(servicio.verifyEmail).toHaveBeenCalledWith("abc123");
  });

  it("con un link vencido pide correo y contraseña para reenviar", async () => {
    servicio.verifyEmail.mockRejectedValue(
      errorApi(410, "LINK_VENCIDO", "El link venció. Pedí un correo nuevo para confirmar tu cuenta."),
    );
    const user = userEvent.setup();
    abrir();

    expect(await screen.findByRole("heading", { name: "El link venció" })).toBeInTheDocument();
    await user.type(screen.getByLabelText("Correo electrónico"), "juan@example.com");
    await user.type(screen.getByLabelText("Contraseña"), "Password123");
    await user.click(screen.getByRole("button", { name: "Reenviar correo" }));

    expect(servicio.resendVerification).toHaveBeenCalledWith({
      email: "juan@example.com",
      password: "Password123",
    });
    expect(await screen.findByText(REENVIO_OK.message)).toBeInTheDocument();
  });

  it("con un link usado muestra el mensaje del backend", async () => {
    servicio.verifyEmail.mockRejectedValue(
      errorApi(400, "LINK_INVALIDO", "Este link no es válido o ya se usó."),
    );
    abrir();

    expect(await screen.findByRole("heading", { name: "Este link no sirve" })).toBeInTheDocument();
    expect(screen.getByText("Este link no es válido o ya se usó.")).toBeInTheDocument();
  });

  it("si el correo ya tiene cuenta lleva a iniciar sesión", async () => {
    servicio.verifyEmail.mockRejectedValue(
      errorApi(409, "CUENTA_EXISTENTE", "Ese correo ya tiene una cuenta en VACCA. Iniciá sesión."),
    );
    abrir();

    expect(await screen.findByRole("heading", { name: "Ya tenés una cuenta" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Ir a iniciar sesión" })).toBeInTheDocument();
  });

  it("sin token no llama al backend", async () => {
    abrir("/verificar-email");

    expect(screen.getByRole("heading", { name: "Este link no sirve" })).toBeInTheDocument();
    expect(servicio.verifyEmail).not.toHaveBeenCalled();
  });

  it("ante un error de conexión permite reintentar", async () => {
    servicio.verifyEmail.mockRejectedValueOnce(new TypeError("Failed to fetch"));
    servicio.verifyEmail.mockResolvedValueOnce({ message: "ok" });
    const user = userEvent.setup();
    abrir();

    await user.click(await screen.findByRole("button", { name: "Probar de nuevo" }));

    expect(await screen.findByRole("heading", { name: "Tu correo fue verificado" })).toBeInTheDocument();
    expect(servicio.verifyEmail).toHaveBeenCalledTimes(2);
  });
});

describe("RegisterPage", () => {
  async function registrarse(correoEnviado: boolean) {
    servicio.registerProducer.mockResolvedValue({
      message: "x",
      email: "juan@example.com",
      correo_enviado: correoEnviado,
    });
    const user = userEvent.setup();
    renderConApp(<RegisterPage />, { ruta: "/register" });
    await user.type(screen.getByLabelText("Nombre"), "Juan");
    await user.type(screen.getByLabelText("Apellido"), "Perez");
    await user.type(screen.getByLabelText("Correo electrónico"), "juan@example.com");
    await user.type(screen.getByLabelText("Contraseña"), "Password123");
    await user.type(screen.getByLabelText("Confirmación de contraseña"), "Password123");
    await user.click(screen.getByRole("button", { name: "Crear cuenta" }));
    return user;
  }

  it("después de registrarse muestra Revisá tu correo y reenvía sin pedir la contraseña", async () => {
    const user = await registrarse(true);

    expect(await screen.findByRole("heading", { name: "Revisá tu correo" })).toBeInTheDocument();
    expect(screen.getByText("juan@example.com")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Reenviar correo" }));

    expect(servicio.resendVerification).toHaveBeenCalledWith({
      email: "juan@example.com",
      password: "Password123",
    });
  });

  it("si el correo no salió lo avisa", async () => {
    await registrarse(false);

    expect(await screen.findByText("No pudimos enviar el correo. Probá reenviarlo en unos minutos.")).toBeInTheDocument();
  });

  it("muestra el límite de reenvíos que informa el backend", async () => {
    servicio.resendVerification.mockRejectedValue(
      errorApi(
        429,
        "LIMITE_REENVIOS",
        "Alcanzaste el límite de reenvíos. Volvé a registrarte para recibir un correo nuevo.",
      ),
    );
    const user = await registrarse(true);

    await user.click(await screen.findByRole("button", { name: "Reenviar correo" }));

    expect(
      await screen.findByText("Alcanzaste el límite de reenvíos. Volvé a registrarte para recibir un correo nuevo."),
    ).toBeInTheDocument();
  });
});

describe("LoginPage", () => {
  it("con el correo sin confirmar muestra el aviso y reenvía con las credenciales ingresadas", async () => {
    const mensaje = "Todavía no confirmaste tu correo. Buscá el correo de VACCA en tu casilla.";
    servicio.loginProducer.mockRejectedValue(errorApi(403, "EMAIL_NO_VERIFICADO", mensaje));
    const user = userEvent.setup();
    renderConApp(
      <AuthContext.Provider
        value={{ user: null, isAuthenticated: false, refreshSession: vi.fn(), logout: vi.fn() }}
      >
        <LoginPage />
      </AuthContext.Provider>,
      { ruta: "/login" },
    );

    await user.type(screen.getByLabelText("Correo electrónico"), "juan@example.com");
    await user.type(screen.getByLabelText("Contraseña"), "Password123");
    await user.click(screen.getByRole("button", { name: "Continuar" }));

    expect(await screen.findByText(mensaje)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Reenviar correo" }));
    await waitFor(() =>
      expect(servicio.resendVerification).toHaveBeenCalledWith({
        email: "juan@example.com",
        password: "Password123",
      }),
    );
  });
});
