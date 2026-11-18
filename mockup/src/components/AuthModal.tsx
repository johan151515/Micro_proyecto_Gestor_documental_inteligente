import { useState } from "react";
import { KeyRound, Loader2, LogIn, Shield, UserPlus, X } from "lucide-react";
import { ApiUser, authApi } from "../services/api";

interface AuthModalProps {
  open: boolean;
  onClose: () => void;
  onAuthSuccess: (user: ApiUser) => void;
}

export function AuthModal({ open, onClose, onAuthSuccess }: AuthModalProps) {
  const [isRegister, setIsRegister] = useState(false);
  const [nombre, setNombre] = useState("");
  const [correo, setCorreo] = useState("admin@documind.enterprise");
  const [password, setPassword] = useState("Admin12345!");
  const [rol, setRol] = useState<"ADMINISTRADOR" | "USUARIO">("ADMINISTRADOR");
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setLoading(true);

    try {
      if (isRegister) {
        if (!nombre.trim()) {
          throw new Error("El nombre completo es requerido.");
        }
        await authApi.register(nombre.trim(), correo.trim(), password, rol);
        // Autenticar automáticamente tras registro
        const loginRes = await authApi.login(correo.trim(), password);
        onAuthSuccess(loginRes.user);
      } else {
        const loginRes = await authApi.login(correo.trim(), password);
        onAuthSuccess(loginRes.user);
      }
      onClose();
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : "Error durante la autenticación.");
    } finally {
      setLoading(false);
    }
  };

  const handleQuickFill = (role: "admin" | "user") => {
    setIsRegister(false);
    if (role === "admin") {
      setCorreo("admin@documind.enterprise");
      setPassword("Admin12345!");
    } else {
      setCorreo("auditor@documind.enterprise");
      setPassword("Auditor12345!");
    }
    setErrorMsg(null);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-in fade-in duration-150">
      <div className="w-full max-w-md bg-[#0f172a] border border-white/12 rounded-xl shadow-2xl overflow-hidden flex flex-col">
        {/* Modal Header */}
        <div className="h-14 px-5 border-b border-white/8 flex items-center justify-between shrink-0 bg-[#0b0f19]">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded bg-[#4f46e5]/20 border border-[#4f46e5]/40 flex items-center justify-center text-[#c3c0ff]">
              <KeyRound className="w-3.5 h-3.5" />
            </div>
            <div>
              <h2 className="text-[14px] font-semibold text-[#dae2fd]">
                {isRegister ? "Registrar Nuevo Usuario" : "Acceso a DocuMind Enterprise"}
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar modal"
            className="w-7 h-7 rounded flex items-center justify-center text-[#94a3b8] hover:text-white hover:bg-white/5 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Modal Form */}
        <form onSubmit={handleSubmit} className="p-5 space-y-4 text-[13px]">
          {errorMsg && (
            <div className="p-3 rounded-lg bg-rose-500/15 border border-rose-500/30 text-rose-300 text-[12px]">
              {errorMsg}
            </div>
          )}

          {isRegister && (
            <div>
              <label className="block text-[11px] font-semibold text-[#94a3b8] uppercase tracking-wider mb-1.5">
                Nombre Completo
              </label>
              <input
                type="text"
                required
                value={nombre}
                onChange={(e) => setNombre(e.target.value)}
                placeholder="Ej. Juan Pérez"
                className="w-full h-9 px-3 rounded bg-[#0b0f19] border border-white/12 text-[#dae2fd] placeholder:text-[#64748b] focus:outline-none focus:border-[#4f46e5]"
              />
            </div>
          )}

          <div>
            <label className="block text-[11px] font-semibold text-[#94a3b8] uppercase tracking-wider mb-1.5">
              Correo Electrónico
            </label>
            <input
              type="email"
              required
              value={correo}
              onChange={(e) => setCorreo(e.target.value)}
              placeholder="usuario@documind.enterprise"
              className="w-full h-9 px-3 rounded bg-[#0b0f19] border border-white/12 text-[#dae2fd] placeholder:text-[#64748b] focus:outline-none focus:border-[#4f46e5]"
            />
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-[#94a3b8] uppercase tracking-wider mb-1.5">
              Contraseña
            </label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••••••"
              className="w-full h-9 px-3 rounded bg-[#0b0f19] border border-white/12 text-[#dae2fd] placeholder:text-[#64748b] focus:outline-none focus:border-[#4f46e5]"
            />
          </div>

          {isRegister && (
            <div>
              <label className="block text-[11px] font-semibold text-[#94a3b8] uppercase tracking-wider mb-1.5">
                Rol en el Sistema
              </label>
              <select
                value={rol}
                onChange={(e) => setRol(e.target.value as "ADMINISTRADOR" | "USUARIO")}
                className="w-full h-9 px-3 rounded bg-[#0b0f19] border border-white/12 text-[#dae2fd] focus:outline-none focus:border-[#4f46e5]"
              >
                <option value="USUARIO">USUARIO (Gestión de documentos personales)</option>
                <option value="ADMINISTRADOR">ADMINISTRADOR (Gestión total y categorías)</option>
              </select>
            </div>
          )}

          {/* Quick Credential Preset Pills */}
          {!isRegister && (
            <div className="pt-1">
              <span className="text-[11px] text-[#64748b] block mb-1.5">Credenciales de prueba rápida:</span>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => handleQuickFill("admin")}
                  className="px-2.5 py-1 rounded bg-white/5 hover:bg-white/10 text-[11px] text-[#c3c0ff] border border-white/8 transition-colors"
                >
                  Admin (Elena)
                </button>
                <button
                  type="button"
                  onClick={() => handleQuickFill("user")}
                  className="px-2.5 py-1 rounded bg-white/5 hover:bg-white/10 text-[11px] text-[#94a3b8] hover:text-[#dae2fd] border border-white/8 transition-colors"
                >
                  Usuario Auditor
                </button>
              </div>
            </div>
          )}

          <div className="pt-2">
            <button
              type="submit"
              disabled={loading}
              className="w-full h-9 px-4 rounded bg-[#4f46e5] hover:bg-[#4338ca] text-white text-[13px] font-medium flex items-center justify-center gap-2 transition-colors disabled:opacity-50"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Procesando...</span>
                </>
              ) : isRegister ? (
                <>
                  <UserPlus className="w-4 h-4" />
                  <span>Registrar Cuenta</span>
                </>
              ) : (
                <>
                  <LogIn className="w-4 h-4" />
                  <span>Iniciar Sesión</span>
                </>
              )}
            </button>
          </div>

          <div className="pt-2 text-center text-[12px] text-[#94a3b8]">
            {isRegister ? (
              <span>
                ¿Ya tienes cuenta?{" "}
                <button
                  type="button"
                  onClick={() => {
                    setIsRegister(false);
                    setErrorMsg(null);
                  }}
                  className="text-[#c3c0ff] hover:underline font-medium"
                >
                  Iniciar sesión
                </button>
              </span>
            ) : (
              <span>
                ¿No tienes cuenta?{" "}
                <button
                  type="button"
                  onClick={() => {
                    setIsRegister(true);
                    setErrorMsg(null);
                  }}
                  className="text-[#c3c0ff] hover:underline font-medium"
                >
                  Crear cuenta nueva
                </button>
              </span>
            )}
          </div>
        </form>
      </div>
    </div>
  );
}

