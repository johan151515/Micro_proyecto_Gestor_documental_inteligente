/**
 * Cliente API centralizado para DocuMind Enterprise Backend (FastAPI).
 * Gestiona autenticación JWT, peticiones HTTP y manejo de errores.
 */

const API_BASE = "/api";

export interface ApiUser {
  id: number;
  nombre: string;
  correo: string;
  rol: "ADMINISTRADOR" | "USUARIO";
  activo: boolean;
  fecha_creacion: string;
}

export interface ApiCategory {
  id: number;
  nombre: string;
  descripcion?: string | null;
  fecha_creacion: string;
  documentos_count?: number;
}

export interface ApiDocument {
  id: number;
  titulo: string;
  descripcion?: string | null;
  nombre_archivo: string;
  ruta_archivo: string;
  tipo_archivo: string;
  tamano: number;
  texto_extraido?: string | null;
  usuario_id: number;
  categoria_id?: number | null;
  fecha_subida: string;
  categoria?: ApiCategory | null;
  metadatos_ocr?: string | null;
}

export interface ApiSummary {
  id: number;
  documento_id: number;
  resumen: string;
  modelo_ia: string;
  estado: string;
  fecha_generacion: string;
}

export interface ExtractionResult {
  documento_id: number;
  titulo: string;
  paginas_procesadas: number;
  texto_extraido: string;
  caracteres: number;
  requiere_ocr: boolean;
  mensaje: string;
}

// Funciones auxiliares de token JWT
export function getAuthToken(): string | null {
  return localStorage.getItem("documind_token");
}

export function setAuthToken(token: string | null) {
  if (token) {
    localStorage.setItem("documind_token", token);
  } else {
    localStorage.removeItem("documind_token");
  }
}

export function getStoredUser(): ApiUser | null {
  const raw = localStorage.getItem("documind_user");
  try {
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function setStoredUser(user: ApiUser | null) {
  if (user) {
    localStorage.setItem("documind_user", JSON.stringify(user));
  } else {
    localStorage.removeItem("documind_user");
  }
}

async function request<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {
  const headers = new Headers(options.headers || {});

  const token = getAuthToken();
  if (token && !headers.has("Authorization")) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  if (!(options.body instanceof FormData) && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  const response = await fetch(`${API_BASE}${endpoint}`, {
    ...options,
    headers,
  });

  if (response.status === 204) {
    return {} as T;
  }

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    const errorDetail =
      data.detail ||
      (typeof data.error === "string" ? data.error : null) ||
      `Error HTTP ${response.status}: ${response.statusText}`;
    throw new Error(errorDetail);
  }

  return data as T;
}

// -------------------------------------------------------------------
// Módulos de la API
// -------------------------------------------------------------------

export const authApi = {
  async register(nombre: string, correo: string, password: string, rol = "USUARIO"): Promise<ApiUser> {
    return request<ApiUser>("/auth/register", {
      method: "POST",
      body: JSON.stringify({ nombre, correo, password, rol }),
    });
  },

  async login(correo: string, password: string): Promise<{ access_token: string; user: ApiUser }> {
    const res = await request<{ access_token: string; user: ApiUser }>("/auth/login", {
      method: "POST",
      body: JSON.stringify({ correo, password }),
    });
    setAuthToken(res.access_token);
    setStoredUser(res.user);
    return res;
  },

  async getMe(): Promise<ApiUser> {
    const user = await request<ApiUser>("/auth/me");
    setStoredUser(user);
    return user;
  },

  logout() {
    setAuthToken(null);
    setStoredUser(null);
  },
};

export const categoriesApi = {
  async list(): Promise<ApiCategory[]> {
    return request<ApiCategory[]>("/categories");
  },

  async get(id: number): Promise<ApiCategory> {
    return request<ApiCategory>(`/categories/${id}`);
  },

  async create(nombre: string, descripcion?: string): Promise<ApiCategory> {
    return request<ApiCategory>("/categories", {
      method: "POST",
      body: JSON.stringify({ nombre, descripcion }),
    });
  },

  async update(id: number, nombre?: string, descripcion?: string): Promise<ApiCategory> {
    return request<ApiCategory>(`/categories/${id}`, {
      method: "PUT",
      body: JSON.stringify({ nombre, descripcion }),
    });
  },

  async delete(id: number): Promise<void> {
    return request<void>(`/categories/${id}`, {
      method: "DELETE",
    });
  },
};

export const documentsApi = {
  async list(categoriaId?: number): Promise<ApiDocument[]> {
    const q = categoriaId ? `?categoria_id=${categoriaId}` : "";
    return request<ApiDocument[]>(`/documents${q}`);
  },

  async get(id: number): Promise<ApiDocument> {
    return request<ApiDocument>(`/documents/${id}`);
  },

  async upload(file: File, titulo: string, descripcion?: string, categoriaId?: number): Promise<ApiDocument> {
    const formData = new FormData();
    formData.append("file", file);
    formData.append("titulo", titulo);
    if (descripcion) formData.append("descripcion", descripcion);
    if (categoriaId) formData.append("categoria_id", String(categoriaId));

    return request<ApiDocument>("/documents", {
      method: "POST",
      body: formData,
    });
  },

  async update(id: number, titulo?: string, descripcion?: string, categoriaId?: number): Promise<ApiDocument> {
    return request<ApiDocument>(`/documents/${id}`, {
      method: "PUT",
      body: JSON.stringify({ titulo, descripcion, categoria_id: categoriaId }),
    });
  },

  async delete(id: number): Promise<void> {
    return request<void>(`/documents/${id}`, {
      method: "DELETE",
    });
  },

  getDownloadUrl(id: number): string {
    return `${API_BASE}/documents/${id}/download`;
  },

  async extractText(id: number): Promise<ExtractionResult> {
    return request<ExtractionResult>(`/documents/${id}/extract`, {
      method: "POST",
    });
  },
};

export const aiApi = {
  async summarize(documentId: number, customPrompt?: string): Promise<ApiSummary> {
    return request<ApiSummary>(`/ai/documents/${documentId}/summarize`, {
      method: "POST",
      body: JSON.stringify({ documento_id: documentId, prompt_personalizado: customPrompt }),
    });
  },

  async getSummaries(documentId: number): Promise<ApiSummary[]> {
    return request<ApiSummary[]>(`/ai/documents/${documentId}/summaries`);
  },

  async ask(documentId: number, pregunta: string): Promise<{ respuesta: string }> {
    return request<{ respuesta: string }>(`/ai/documents/${documentId}/ask`, {
      method: "POST",
      body: JSON.stringify({ documento_id: documentId, pregunta }),
    });
  },

  async synthesize(documentIds: number[], mode = "executive", customPrompt?: string) {
    return request<{
      headline: string;
      executiveBrief: string;
      keyFindings: string[];
      actionItems: string[];
      generatedAt: string;
      documentIds: number[];
    }>("/ai/synthesize", {
      method: "POST",
      body: JSON.stringify({ document_ids: documentIds, mode, custom_prompt: customPrompt }),
    });
  },
};

