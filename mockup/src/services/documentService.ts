import { apiRequest, API_BASE, downloadAuthenticatedBlob, uploadWithProgress } from "./apiClient";
import { ApiCategory } from "./categoryService";

export interface ApiDocument {
  id: number;
  titulo: string;
  descripcion?: string | null;
  nombre_archivo: string;
  nombre_original?: string | null;
  nombre_interno?: string | null;
  ruta_archivo: string;
  extension?: string | null;
  tipo_mime?: string | null;
  tipo_archivo: string;
  tamano: number;
  texto_extraido?: string | null;
  usuario_id: number;
  categoria_id?: number | null;
  fecha_subida: string;
  fecha_actualizacion?: string | null;
  categoria?: ApiCategory | null;
  metadatos_ocr?: string | null;
  status?: string;
  processing_error?: string | null;
  is_deleted?: boolean;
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

export const documentService = {
  async list(params?: { categoriaId?: number; q?: string; userId?: number }): Promise<ApiDocument[]> {
    const search = new URLSearchParams();
    if (params?.categoriaId) search.set("categoria_id", String(params.categoriaId));
    if (params?.q?.trim()) search.set("q", params.q.trim());
    if (params?.userId) search.set("user_id", String(params.userId));
    const qs = search.toString();
    return apiRequest<ApiDocument[]>(`/documents${qs ? `?${qs}` : ""}`);
  },

  async get(id: number): Promise<ApiDocument> {
    return apiRequest<ApiDocument>(`/documents/${id}`);
  },

  async upload(
    file: File,
    titulo: string,
    descripcion?: string,
    categoriaId?: number,
    onProgress?: (percent: number) => void
  ): Promise<ApiDocument> {
    const formData = new FormData();
    formData.append("file", file);
    formData.append("titulo", titulo);
    if (descripcion && descripcion.trim()) formData.append("descripcion", descripcion.trim());
    if (categoriaId && categoriaId > 0) formData.append("categoria_id", String(categoriaId));

    return uploadWithProgress<ApiDocument>("/documents", formData, onProgress);
  },

  async update(
    id: number,
    payload: { titulo?: string; descripcion?: string; categoria_id?: number | null }
  ): Promise<ApiDocument> {
    return apiRequest<ApiDocument>(`/documents/${id}`, {
      method: "PUT",
      body: JSON.stringify(payload),
    });
  },

  async delete(id: number): Promise<void> {
    return apiRequest<void>(`/documents/${id}`, {
      method: "DELETE",
    });
  },

  async download(id: number, filename: string): Promise<void> {
    return downloadAuthenticatedBlob(`/documents/${id}/download`, filename);
  },

  getDownloadUrl(id: number): string {
    return `${API_BASE}/documents/${id}/download`;
  },

  async extractText(id: number): Promise<ExtractionResult> {
    return apiRequest<ExtractionResult>(`/documents/${id}/extract`, {
      method: "POST",
    });
  },
};
