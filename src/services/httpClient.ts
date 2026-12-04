const API_BASE_URL =
  import.meta.env?.VITE_API_BASE_URL ?? "http://127.0.0.1:8000/api";

type ApiErrorBody = {
  detail?:
    | string
    | { message?: string; sesion_id?: number; code?: string }
    | { msg: string; loc?: (string | number)[] }[];
};

/** Evento que se dispara cuando el backend rechaza un token (401): la sesión
 * venció o es inválida. AuthProvider lo escucha y cierra la sesión. */
export const SESION_VENCIDA_EVENT = "vacca:sesion-vencida";

function avisarSiSesionVencida(
  response: Response,
  accessToken?: string | null,
) {
  // Sin token es un 401 esperable (p. ej. credenciales incorrectas en el
  // login): no es una sesión vencida.
  if (response.status === 401 && accessToken) {
    window.dispatchEvent(new Event(SESION_VENCIDA_EVENT));
  }
}

export class ApiError extends Error {
  status: number;
  detail: string;
  data?: { message?: string; sesion_id?: number; code?: string };

  constructor(status: number, detail: ApiErrorBody["detail"]) {
    const message =
      typeof detail === "string"
        ? detail
        : Array.isArray(detail)
          ? detail
              .map((error) => error.msg.replace(/^Value error, /, ""))
              .join(" · ")
          : (detail?.message ?? "No se pudo completar la operación.");
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.detail = message;
    this.data =
      detail && typeof detail === "object" && !Array.isArray(detail)
        ? detail
        : undefined;
  }
}

export async function postJson<TResponse, TPayload>(
  path: string,
  payload?: TPayload,
  accessToken?: string | null,
): Promise<TResponse> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };

  if (accessToken) {
    headers.Authorization = `Bearer ${accessToken}`;
    const campo = sessionStorage.getItem("vacca.campoActivo");
    if (campo && /^\d+$/.test(campo)) headers["X-Campo-ID"] = campo;
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    method: "POST",
    headers,
    body: payload === undefined ? undefined : JSON.stringify(payload),
  });

  const body = (await response.json().catch(() => ({}))) as ApiErrorBody;

  avisarSiSesionVencida(response, accessToken);
  if (!response.ok) {
    throw new ApiError(
      response.status,
      body.detail ?? "No se pudo completar la operación. Probá nuevamente.",
    );
  }

  return body as TResponse;
}

export async function getJson<TResponse>(
  path: string,
  accessToken?: string | null,
): Promise<TResponse> {
  const headers: Record<string, string> = {};

  if (accessToken) {
    headers.Authorization = `Bearer ${accessToken}`;
    const campo = sessionStorage.getItem("vacca.campoActivo");
    if (campo && /^\d+$/.test(campo)) headers["X-Campo-ID"] = campo;
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    method: "GET",
    headers,
  });

  const body = (await response.json().catch(() => ({}))) as ApiErrorBody;

  avisarSiSesionVencida(response, accessToken);
  if (!response.ok) {
    throw new ApiError(
      response.status,
      body.detail ?? "No se pudo completar la operación. Probá nuevamente.",
    );
  }

  return body as TResponse;
}

export async function patchJson<TResponse, TPayload>(
  path: string,
  payload: TPayload,
  accessToken?: string | null,
): Promise<TResponse> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };

  if (accessToken) {
    headers.Authorization = `Bearer ${accessToken}`;
    const campo = sessionStorage.getItem("vacca.campoActivo");
    if (campo && /^\d+$/.test(campo)) headers["X-Campo-ID"] = campo;
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    method: "PATCH",
    headers,
    body: JSON.stringify(payload),
  });

  const body = (await response.json().catch(() => ({}))) as ApiErrorBody;

  avisarSiSesionVencida(response, accessToken);
  if (!response.ok) {
    throw new ApiError(
      response.status,
      body.detail ?? "No se pudo completar la operación. Probá nuevamente.",
    );
  }

  return body as TResponse;
}

export async function putJson<TResponse, TPayload>(
  path: string,
  payload: TPayload,
  accessToken?: string | null,
): Promise<TResponse> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };

  if (accessToken) {
    headers.Authorization = `Bearer ${accessToken}`;
    const campo = sessionStorage.getItem("vacca.campoActivo");
    if (campo && /^\d+$/.test(campo)) headers["X-Campo-ID"] = campo;
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    method: "PUT",
    headers,
    body: JSON.stringify(payload),
  });

  const body = (await response.json().catch(() => ({}))) as ApiErrorBody;

  avisarSiSesionVencida(response, accessToken);
  if (!response.ok) {
    throw new ApiError(
      response.status,
      body.detail ?? "No se pudo completar la operación. Probá nuevamente.",
    );
  }

  return body as TResponse;
}

export async function deleteRequest(
  path: string,
  accessToken?: string | null,
): Promise<void> {
  const headers: Record<string, string> = {};

  if (accessToken) {
    headers.Authorization = `Bearer ${accessToken}`;
    const campo = sessionStorage.getItem("vacca.campoActivo");
    if (campo && /^\d+$/.test(campo)) headers["X-Campo-ID"] = campo;
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    method: "DELETE",
    headers,
  });

  avisarSiSesionVencida(response, accessToken);
  if (!response.ok) {
    const body = (await response.json().catch(() => ({}))) as ApiErrorBody;
    throw new ApiError(
      response.status,
      body.detail ?? "No se pudo completar la operación. Probá nuevamente.",
    );
  }
}

/** POST con JSON que devuelve un archivo (p. ej. un Excel generado). */
export async function postJsonBlob<TPayload>(
  path: string,
  payload: TPayload,
  accessToken?: string | null,
): Promise<Blob> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };

  if (accessToken) {
    headers.Authorization = `Bearer ${accessToken}`;
    const campo = sessionStorage.getItem("vacca.campoActivo");
    if (campo && /^\d+$/.test(campo)) headers["X-Campo-ID"] = campo;
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    method: "POST",
    headers,
    body: JSON.stringify(payload),
  });

  avisarSiSesionVencida(response, accessToken);
  if (!response.ok) {
    const body = (await response.json().catch(() => ({}))) as ApiErrorBody;
    throw new ApiError(
      response.status,
      body.detail ?? "No se pudo completar la operación. Probá nuevamente.",
    );
  }

  return response.blob();
}

export async function postFormData<TResponse>(
  path: string,
  formData: FormData,
  accessToken?: string | null,
  extraHeaders: Record<string, string> = {},
): Promise<TResponse> {
  const headers: Record<string, string> = {};

  if (accessToken) {
    headers.Authorization = `Bearer ${accessToken}`;
    const campo = sessionStorage.getItem("vacca.campoActivo");
    if (campo && /^\d+$/.test(campo)) headers["X-Campo-ID"] = campo;
  }
  Object.assign(headers, extraHeaders);

  const response = await fetch(`${API_BASE_URL}${path}`, {
    method: "POST",
    headers, // sin Content-Type: el browser arma el boundary del multipart solo
    body: formData,
  });

  const body = (await response.json().catch(() => null)) as ApiErrorBody | null;

  avisarSiSesionVencida(response, accessToken);
  if (!response.ok) {
    throw new ApiError(
      response.status,
      body?.detail ?? "No se pudo completar la operación. Probá nuevamente.",
    );
  }

  return body as TResponse;
}
