import { createContext, useCallback, useContext, useEffect, useState, ReactNode } from "react";
import { ApiUser, getAuthToken, getStoredUser } from "../services/apiClient";
import { authService } from "../services/authService";

interface AuthContextValue {
  user: ApiUser | null;
  isAuthenticated: boolean;
  isAdmin: boolean;
  loadingAuth: boolean;
  sessionExpiredMsg: string | null;
  clearSessionExpiredMsg: () => void;
  login: (correo: string, password: string) => Promise<ApiUser>;
  register: (nombre: string, correo: string, password: string) => Promise<ApiUser>;
  logout: () => void;
  refreshUser: () => Promise<void>;
  setUserDirect: (user: ApiUser) => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<ApiUser | null>(() => {
    return getAuthToken() ? getStoredUser() : null;
  });
  const [loadingAuth, setLoadingAuth] = useState<boolean>(() => Boolean(getAuthToken()));
  const [sessionExpiredMsg, setSessionExpiredMsg] = useState<string | null>(null);

  const logout = useCallback(() => {
    authService.logout();
    setUser(null);
  }, []);

  const refreshUser = useCallback(async () => {
    const token = getAuthToken();
    if (!token) {
      setUser(null);
      setLoadingAuth(false);
      return;
    }
    try {
      const me = await authService.getMe();
      setUser(me);
    } catch {
      authService.logout();
      setUser(null);
    } finally {
      setLoadingAuth(false);
    }
  }, []);

  useEffect(() => {
    refreshUser();
  }, [refreshUser]);

  useEffect(() => {
    const onExpired = () => {
      setUser(null);
      setSessionExpiredMsg("Tu sesión ha expirado por seguridad. Por favor, inicia sesión nuevamente.");
    };
    window.addEventListener("documind:auth-expired", onExpired);
    return () => window.removeEventListener("documind:auth-expired", onExpired);
  }, []);

  const login = async (correo: string, password: string): Promise<ApiUser> => {
    const res = await authService.login(correo, password);
    setUser(res.user);
    setSessionExpiredMsg(null);
    return res.user;
  };

  const register = async (nombre: string, correo: string, password: string): Promise<ApiUser> => {
    await authService.register(nombre, correo, password, "USUARIO");
    const res = await authService.login(correo, password);
    setUser(res.user);
    setSessionExpiredMsg(null);
    return res.user;
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: Boolean(user && getAuthToken()),
        isAdmin: user?.rol === "ADMINISTRADOR",
        loadingAuth,
        sessionExpiredMsg,
        clearSessionExpiredMsg: () => setSessionExpiredMsg(null),
        login,
        register,
        logout,
        refreshUser,
        setUserDirect: (u) => setUser(u),
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth debe utilizarse dentro de AuthProvider.");
  }
  return ctx;
}
