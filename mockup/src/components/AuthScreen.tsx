import { useState } from "react";
import { AlertCircle, CheckCircle2, Eye, EyeOff, KeyRound, Loader2, LogIn, ShieldCheck, UserPlus } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { validateEmail, validateName, validatePassword } from "../utils/validators";

export function AuthScreen() {
  const { login, register, sessionExpiredMsg, clearSessionExpiredMsg } = useAuth();
  const [mode, setMode] = useState<"login" | "register">("login");

  const [nombre, setNombre] = useState("");
  const [correo, setCorreo] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const switchMode = (nextMode: "login" | "register") => {
    setMode(nextMode);
    setErrorMsg(null);
    setSuccessMsg(null);
    clearSessionExpiredMsg();
  };

  const handleQuickFill = (role: "admin" | "user") => {
    setMode("login");
    setErrorMsg(null);
    clearSessionExpiredMsg();
    if (role === "admin") {
      setCorreo("admin@documind.enterprise");
      setPassword("Admin12345!");
    } else {
      setCorreo("auditor@documind.enterprise");
      setPassword("Auditor12345!");
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading) return;
    setErrorMsg(null);
    setSuccessMsg(null);
    clearSessionExpiredMsg();

    const emailCheck = validateEmail(correo);
    if (!emailCheck.valid) {
      setErrorMsg(emailCheck.error || "Correo inválido.");
      return;
    }

    if (mode === "register") {
      const nameCheck = validateName(nombre, "El nombre completo");
      if (!nameCheck.valid) {
        setErrorMsg(nameCheck.error || "Nombre inválido.");
        return;
      }
      const passCheck = validatePassword(password);
      if (!passCheck.valid) {
        setErrorMsg(passCheck.error || "Contraseña inválida.");
        return;
      }
      if (password !== confirmPassword) {
        setErrorMsg("Las contraseñas no coinciden. Verifica ambos campos.");
        return;
      }
    } else {
      if (!password) {
        setErrorMsg("Ingresa tu contraseña para continuar.");
        return;
      }
    }

    setLoading(true);
    try {
      if (mode === "register") {
        await register(nombre.trim(), correo.trim(), password);
        setSuccessMsg("Cuenta registrada correctamente. Accediendo al sistema...");
      } else {
        await login(correo.trim(), password);
      }
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : "Error de autenticación con el servidor.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen w-full bg-[#0b0f19] text-[#dae2fd] flex flex-col items-center justify-center p-4 sm:p-6">
      {/* Subtle Header Brand */}
      <div className="w-full max-w-md mb-6 flex items-center justify-center gap-3">
        <div className="w-10 h-10 rounded-lg bg-[#4f46e5] border border-white/20 flex items-center justify-center shadow-lg">
          <svg width="20" height="20" viewBox="0 0 16 16" fill="none" aria-hidden="true">
            <path d="M3 2.5H10L13 5.5V13.5H3V2.5Z" stroke="white" strokeWidth="1.4" />
            <path d="M5.5 7.5H10.5M5.5 10H9" stroke="white" strokeWidth="1.4" strokeLinecap="round" />
          </svg>
        </div>
        <div>
          <h1 className="text-[20px] font-bold tracking-tight text-[#dae2fd] leading-none">
            DocuMind Enterprise
          </h1>
          <p className="text-[12px] text-[#94a3b8] mt-1">
            Gestor Inteligente de Documentos · PostgreSQL + FastAPI + Gemini
          </p>
        </div>
      </div>

      {/* Main Auth Card */}
      <div className="w-full max-w-md rounded-xl bg-[#0f172a] border border-white/12 shadow-2xl overflow-hidden">
        {/* Tabs */}
        <div className="grid grid-cols-2 border-b border-white/8 bg-[#131b2e]">
          <button
            type="button"
            onClick={() => switchMode("login")}
            className={`h-11 text-[13px] font-medium flex items-center justify-center gap-2 border-b-2 transition-colors ${
              mode === "login"
                ? "border-[#4f46e5] text-[#dae2fd] bg-[#0f172a]/60"
                : "border-transparent text-[#94a3b8] hover:text-[#dae2fd]"
            }`}
          >
            <LogIn className="w-4 h-4" />
            <span>Iniciar Sesión</span>
          </button>
          <button
            type="button"
            onClick={() => switchMode("register")}
            className={`h-11 text-[13px] font-medium flex items-center justify-center gap-2 border-b-2 transition-colors ${
              mode === "register"
                ? "border-[#4f46e5] text-[#dae2fd] bg-[#0f172a]/60"
                : "border-transparent text-[#94a3b8] hover:text-[#dae2fd]"
            }`}
          >
            <UserPlus className="w-4 h-4" />
            <span>Crear Cuenta</span>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4" noValidate>
          <div className="flex items-center gap-2 text-[12px] text-[#94a3b8]">
            <KeyRound className="w-4 h-4 text-[#c3c0ff] shrink-0" />
            <span>
              {mode === "login"
                ? "Ingresa tus credenciales corporativas para acceder a tus documentos."
                : "Registra una cuenta nueva conectada a PostgreSQL."}
            </span>
          </div>

          {sessionExpiredMsg && (
            <div className="p-3 rounded-lg bg-amber-500/12 border border-amber-500/30 text-amber-300 text-[12px] flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{sessionExpiredMsg}</span>
            </div>
          )}

          {errorMsg && (
            <div
              role="alert"
              className="p-3 rounded-lg bg-rose-500/15 border border-rose-500/30 text-[#ffb4ab] text-[12px] flex items-start gap-2"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-400" />
              <span>{errorMsg}</span>
            </div>
          )}

          {successMsg && (
            <div
              role="status"
              className="p-3 rounded-lg bg-emerald-500/12 border border-emerald-500/30 text-[#6ffbbe] text-[12px] flex items-start gap-2"
            >
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-400" />
              <span>{successMsg}</span>
            </div>
          )}

          {mode === "register" && (
            <div>
              <label
                htmlFor="auth-nombre"
                className="block text-[11px] font-semibold text-[#94a3b8] uppercase tracking-wider mb-1.5"
              >
                Nombre Completo
              </label>
              <input
                id="auth-nombre"
                type="text"
                required
                value={nombre}
                onChange={(e) => setNombre(e.target.value)}
                placeholder="Ej. María Fernanda López"
                className="w-full h-9 px-3 rounded bg-[#0b0f19] border border-white/12 text-[13px] text-[#dae2fd] placeholder:text-[#64748b] focus:outline-none focus:border-[#4f46e5]"
              />
            </div>
          )}

          <div>
            <label
              htmlFor="auth-correo"
              className="block text-[11px] font-semibold text-[#94a3b8] uppercase tracking-wider mb-1.5"
            >
              Correo Electrónico
            </label>
            <input
              id="auth-correo"
              type="email"
              required
              autoComplete="email"
              value={correo}
              onChange={(e) => setCorreo(e.target.value)}
              placeholder="usuario@documind.enterprise"
              className="w-full h-9 px-3 rounded bg-[#0b0f19] border border-white/12 text-[13px] text-[#dae2fd] placeholder:text-[#64748b] focus:outline-none focus:border-[#4f46e5]"
            />
          </div>

          <div>
            <label
              htmlFor="auth-password"
              className="block text-[11px] font-semibold text-[#94a3b8] uppercase tracking-wider mb-1.5"
            >
              Contraseña {mode === "register" && <span className="text-[#64748b] font-normal">(mín. 8 caracteres)</span>}
            </label>
            <div className="relative">
              <input
                id="auth-password"
                type={showPassword ? "text" : "password"}
                required
                autoComplete={mode === "login" ? "current-password" : "new-password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••••••"
                className="w-full h-9 pl-3 pr-9 rounded bg-[#0b0f19] border border-white/12 text-[13px] text-[#dae2fd] placeholder:text-[#64748b] focus:outline-none focus:border-[#4f46e5]"
              />
              <button
                type="button"
                onClick={() => setShowPassword((s) => !s)}
                aria-label={showPassword ? "Ocultar contraseña" : "Mostrar contraseña"}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#64748b] hover:text-[#dae2fd]"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {mode === "register" && (
            <div>
              <label
                htmlFor="auth-confirm-password"
                className="block text-[11px] font-semibold text-[#94a3b8] uppercase tracking-wider mb-1.5"
              >
                Confirmar Contraseña
              </label>
              <input
                id="auth-confirm-password"
                type={showPassword ? "text" : "password"}
                required
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Repite la contraseña"
                className="w-full h-9 px-3 rounded bg-[#0b0f19] border border-white/12 text-[13px] text-[#dae2fd] placeholder:text-[#64748b] focus:outline-none focus:border-[#4f46e5]"
              />
            </div>
          )}

          {mode === "login" && (
            <div className="pt-1">
              <span className="text-[11px] text-[#64748b] block mb-1.5">
                Accesos rápidos de evaluación:
              </span>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => handleQuickFill("admin")}
                  className="px-2.5 py-1 rounded bg-white/5 hover:bg-white/10 text-[11px] text-[#c3c0ff] border border-white/8 transition-colors"
                >
                  Administrador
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

          <button
            type="submit"
            disabled={loading}
            className="w-full h-10 px-4 rounded-lg bg-[#4f46e5] hover:bg-[#4338ca] text-white text-[13px] font-medium flex items-center justify-center gap-2 transition-colors disabled:opacity-50 shadow-sm mt-2"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>{mode === "register" ? "Registrando cuenta..." : "Verificando credenciales..."}</span>
              </>
            ) : mode === "register" ? (
              <>
                <UserPlus className="w-4 h-4" />
                <span>Registrar Usuario</span>
              </>
            ) : (
              <>
                <LogIn className="w-4 h-4" />
                <span>Iniciar Sesión</span>
              </>
            )}
          </button>
        </form>

        <div className="px-6 py-3 border-t border-white/8 bg-[#0b0f19]/60 flex items-center justify-between text-[11px] text-[#64748b]">
          <span className="flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
            <span>JWT Bearer + Argon2id</span>
          </span>
          <span className="font-mono">PostgreSQL 18</span>
        </div>
      </div>
    </div>
  );
}
