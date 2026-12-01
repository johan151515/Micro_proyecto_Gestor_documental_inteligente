/**
 * Cliente HTTP centralizado para comunicación con FastAPI (vía proxy Apache /api o VITE_API_URL).
 */

export const API_BASE = (import.meta.env.VITE_API_URL || "/api").replace(/\/+$/, "");

const TOKEN_STORAGE_KEY = "documind_token";
const USER_STORAGE_KEY = "documind_user";

export class ApiError extends Error {
  status: number;
  isNetworkError: boolean;

  constructor(message: string, status = 0, isNetworkError = false) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.isNetworkError = isNetworkError;
  }
}

export interface ApiUser {
  id: number;
  nombre: string;
  correo: string;
  rol: "ADMINISTRADOR" | "USUARIO";
  activo: boolean;
  fecha_creacion: string;
  fecha_actualizacion?: string | null;
}

export function getAuthToken(): string | null {
  return localStorage.getItem(TOKEN_STORAGE_KEY);
}

export function setAuthToken(token: string | null) {
  if (token) {
    localStorage.setItem(TOKEN_STORAGE_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
  }
}

export function getStoredUser(): ApiUser | null {
  const raw = localStorage.getItem(USER_STORAGE_KEY);
  try {
    return raw ? (JSON.parse(raw) as ApiUser) : null;
  } catch {
    return null;
  }
}

export function setStoredUser(user: ApiUser | null) {
  if (user) {
    localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(user));
  } else {
    localStorage.removeItem(USER_STORAGE_KEY);
  }
}

function parseErrorDetail(data: unknown, status: number, statusText: string): string {
  if (data && typeof data === "object") {
    const obj = data as Record<string, unknown>;
    if (typeof obj.detail === "string") return obj.detail;
    if (Array.isArray(obj.detail) && obj.detail.length > 0) {
      const first = obj.detail[0] as Record<string, unknown>;
      if (first && typeof first.msg === "string") return first.msg;
    }
    if (typeof obj.error === "string") return obj.error;
  }
  if (status === 401) return "Sesión expirada o credenciales inválidas. Inicia sesión nuevamente.";
  if (status === 403) return "No tienes permisos suficientes para realizar esta acción.";
  if (status === 404) return "El recurso solicitado no existe o fue eliminado.";
  if (status >= 500) return "Error interno en el servidor backend. Verifica que FastAPI y PostgreSQL estén activos.";
  return `Error HTTP ${status}: ${statusText}`;
}

export async function apiRequest<T>(
  endpoint: string,
  options: RequestInit & { skipAuthRedirect?: boolean } = {}
): Promise<T> {
  const { skipAuthRedirect, ...fetchOptions } = options;
  const headers = new Headers(fetchOptions.headers || {});

  const token = getAuthToken();
  if (token && !headers.has("Authorization")) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  if (!(fetchOptions.body instanceof FormData) && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  let response: Response;
  try {
    response = await fetch(`${API_BASE}${endpoint}`, {
      ...fetchOptions,
      headers,
    });
  } catch {
    throw new ApiError(
      "No se pudo conectar con el servidor backend. Verifica que Apache y FastAPI estén en ejecución.",
      0,
      true
    );
  }

  if (response.status === 204) {
    return {} as T;
  }

  const data = await response.json().catch(() => null);

  if (!response.ok) {
    if (response.status === 401 && !skipAuthRedirect && getAuthToken()) {
      setAuthToken(null);
      setStoredUser(null);
      window.dispatchEvent(new CustomEvent("documind:auth-expired"));
    }
    throw new ApiError(parseErrorDetail(data, response.status, response.statusText), response.status);
  }

  return (data ?? {}) as T;
}

export function uploadWithProgress<T>(
  endpoint: string,
  formData: FormData,
  onProgress?: (percent: number) => void
): Promise<T> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", `${API_BASE}${endpoint}`, true);

    const token = getAuthToken();
    if (token) {
      xhr.setRequestHeader("Authorization", `Bearer ${token}`);
    }

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable && onProgress) {
        const percent = Math.round((event.loaded / event.total) * 100);
        onProgress(percent);
      }
    };

    xhr.onload = () => {
      let data: unknown = null;
      try {
        data = xhr.responseText ? JSON.parse(xhr.responseText) : null;
      } catch {
        data = null;
      }

      if (xhr.status >= 200 && xhr.status < 300) {
        resolve((data ?? {}) as T);
      } else {
        if (xhr.status === 401 && getAuthToken()) {
          setAuthToken(null);
          setStoredUser(null);
          window.dispatchEvent(new CustomEvent("documind:auth-expired"));
        }
        reject(new ApiError(parseErrorDetail(data, xhr.status, xhr.statusText), xhr.status));
      }
    };

    xhr.onerror = () => {
      reject(
        new ApiError(
          "Error de red al subir el archivo. Verifica tu conexión con FastAPI.",
          0,
          true
        )
      );
    };

    xhr.send(formData);
  });
}

export async function downloadAuthenticatedBlob(endpoint: string, fallbackFilename: string): Promise<void> {
  const headers = new Headers();
  const token = getAuthToken();
  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  let response: Response;
  try {
    response = await fetch(`${API_BASE}${endpoint}`, { method: "GET", headers });
  } catch {
    throw new ApiError("Error de conexión al intentar descargar el archivo.", 0, true);
  }

  if (!response.ok) {
    if (response.status === 401 && getAuthToken()) {
      setAuthToken(null);
      setStoredUser(null);
      window.dispatchEvent(new CustomEvent("documind:auth-expired"));
    }
    const errData = await response.json().catch(() => null);
    throw new ApiError(parseErrorDetail(errData, response.status, response.statusText), response.status);
  }

  const blob = await response.blob();
  const contentDisposition = response.headers.get("Content-Disposition") || "";
  const match = contentDisposition.match(/filename="?([^"]+)"?/i);
  const fileName = match?.[1] || fallbackFilename;

  const url = URL.createObjectURL(blob);
  const anchor = window.document.createElement("a");
  anchor.href = url;
  anchor.download = fileName;
  window.document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
