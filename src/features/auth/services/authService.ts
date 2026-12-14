import { postJson } from "../../../services/httpClient";
import type {
  LoginPayload,
  LoginResponse,
  LogoutResponse,
  MessageResponse,
  RegisterProducerPayload,
  RegisterProducerResponse,
  ResendVerificationPayload,
  VerifyEmailPayload,
} from "../types/authTypes";

export function registerProducer(
  payload: RegisterProducerPayload,
): Promise<RegisterProducerResponse> {
  return postJson<RegisterProducerResponse, RegisterProducerPayload>(
    "/auth/register",
    payload,
  );
}

export function verifyEmail(token: string): Promise<MessageResponse> {
  return postJson<MessageResponse, VerifyEmailPayload>("/auth/verificar-email", {
    token,
  });
}

export function resendVerification(
  payload: ResendVerificationPayload,
): Promise<MessageResponse> {
  return postJson<MessageResponse, ResendVerificationPayload>(
    "/auth/reenviar-verificacion",
    payload,
  );
}

export function loginProducer(payload: LoginPayload): Promise<LoginResponse> {
  return postJson<LoginResponse, LoginPayload>("/auth/login", payload);
}

export function logoutProducer(token?: string | null): Promise<LogoutResponse> {
  return postJson<LogoutResponse, undefined>("/auth/logout", undefined, token);
}
