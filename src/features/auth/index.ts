export {
  loginProducer,
  logoutProducer,
  registerProducer,
  resendVerification,
  verifyEmail,
} from "./services/authService";

export {
  clearSession,
  consumirAvisoSesionVencida,
  getAccessToken,
  getStoredUser,
  saveSession,
  updateStoredUser,
} from "./store/authSession";

export { AuthProvider } from "./store/AuthContext";
export { useAuth } from "./store/useAuth";

export type { AuthUser, VerificationErrorCode } from "./types/authTypes";

export { default as ReenviarVerificacion } from "./components/ReenviarVerificacion";

export { normalizeBackendDetail } from "./utils/authMessages";

export {
  getRegisterBackendFieldError,
  initialLoginValues,
  initialRegisterValues,
  validateLoginForm,
  validateRegisterForm,
} from "./utils/authValidation";

export type {
  LoginFieldErrors,
  LoginValues,
  RegisterFieldErrors,
  RegisterValues,
} from "./utils/authValidation";
