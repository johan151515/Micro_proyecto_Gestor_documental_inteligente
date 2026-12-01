import {
  apiRequest,
  ApiUser,
  setAuthToken,
  setStoredUser,
} from "./apiClient";

export interface LoginResponse {
  access_token: string;
  token_type: string;
  user: ApiUser;
}

export const authService = {
  async register(
    nombre: string,
    correo: string,
    password: string,
    rol: "USUARIO" | "ADMINISTRADOR" = "USUARIO"
  ): Promise<ApiUser> {
    return apiRequest<ApiUser>("/auth/register", {
      method: "POST",
      body: JSON.stringify({ nombre, correo, password, rol }),
      skipAuthRedirect: true,
    });
  },

  async login(correo: string, password: string): Promise<LoginResponse> {
    const res = await apiRequest<LoginResponse>("/auth/login", {
      method: "POST",
      body: JSON.stringify({ correo, password }),
      skipAuthRedirect: true,
    });
    setAuthToken(res.access_token);
    setStoredUser(res.user);
    return res;
  },

  async getMe(): Promise<ApiUser> {
    const user = await apiRequest<ApiUser>("/auth/me");
    setStoredUser(user);
    return user;
  },

  logout() {
    setAuthToken(null);
    setStoredUser(null);
  },
};
