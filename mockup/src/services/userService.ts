import { apiRequest, ApiUser, setStoredUser, getStoredUser } from "./apiClient";

export interface UserCreateAdminPayload {
  nombre: string;
  correo: string;
  password: string;
  rol: "ADMINISTRADOR" | "USUARIO";
}

export interface UserUpdatePayload {
  nombre?: string;
  correo?: string;
  password?: string;
  rol?: "ADMINISTRADOR" | "USUARIO";
  activo?: boolean;
}

export const userService = {
  async list(): Promise<ApiUser[]> {
    return apiRequest<ApiUser[]>("/users");
  },

  async create(payload: UserCreateAdminPayload): Promise<ApiUser> {
    return apiRequest<ApiUser>("/users", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },

  async get(id: number): Promise<ApiUser> {
    return apiRequest<ApiUser>(`/users/${id}`);
  },

  async update(id: number, payload: UserUpdatePayload): Promise<ApiUser> {
    const updated = await apiRequest<ApiUser>(`/users/${id}`, {
      method: "PUT",
      body: JSON.stringify(payload),
    });
    const current = getStoredUser();
    if (current && current.id === updated.id) {
      setStoredUser(updated);
    }
    return updated;
  },

  async toggleActive(id: number): Promise<ApiUser> {
    return apiRequest<ApiUser>(`/users/${id}/toggle-active`, {
      method: "PATCH",
    });
  },

  async delete(id: number): Promise<void> {
    return apiRequest<void>(`/users/${id}`, {
      method: "DELETE",
    });
  },
};
