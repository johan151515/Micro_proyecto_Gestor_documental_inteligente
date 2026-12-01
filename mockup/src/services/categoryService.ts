import { apiRequest } from "./apiClient";

export interface ApiCategory {
  id: number;
  nombre: string;
  descripcion?: string | null;
  usuario_id?: number | null;
  fecha_creacion: string;
  fecha_actualizacion?: string | null;
  documentos_count?: number;
}

export const categoryService = {
  async list(): Promise<ApiCategory[]> {
    return apiRequest<ApiCategory[]>("/categories");
  },

  async get(id: number): Promise<ApiCategory> {
    return apiRequest<ApiCategory>(`/categories/${id}`);
  },

  async create(nombre: string, descripcion?: string): Promise<ApiCategory> {
    return apiRequest<ApiCategory>("/categories", {
      method: "POST",
      body: JSON.stringify({ nombre, descripcion: descripcion || null }),
    });
  },

  async update(id: number, nombre?: string, descripcion?: string): Promise<ApiCategory> {
    return apiRequest<ApiCategory>(`/categories/${id}`, {
      method: "PUT",
      body: JSON.stringify({ nombre, descripcion }),
    });
  },

  async delete(id: number): Promise<void> {
    return apiRequest<void>(`/categories/${id}`, {
      method: "DELETE",
    });
  },
};
