import { useState } from "react";
import { CheckCircle2, KeyRound, Loader2, LogOut, Shield, User } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { usersApi } from "../services/api";
import { formatDateTime } from "../utils/formatters";
import { validateEmail, validateName, validatePassword } from "../utils/validators";

interface ProfileViewProps {
  onNotify: (type: "success" | "error", msg: string) => void;
}

export function ProfileView({ onNotify }: ProfileViewProps) {
  const { user, setUserDirect, logout } = useAuth();

  const [nombre, setNombre] = useState(user?.nombre || "");
  const [correo, setCorreo] = useState(user?.correo || "");
  const [savingProfile, setSavingProfile] = useState(false);

  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [savingPass, setSavingPass] = useState(false);

  if (!user) return null;

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (savingProfile) return;

    const nameCheck = validateName(nombre, "El nombre");
    if (!nameCheck.valid) {
      onNotify("error", nameCheck.error || "Nombre inválido.");
      return;
    }
    const emailCheck = validateEmail(correo);
    if (!emailCheck.valid) {
      onNotify("error", emailCheck.error || "Correo inválido.");
      return;
    }

    setSavingProfile(true);
    try {
      const updated = await usersApi.update(user.id, {
        nombre: nombre.trim(),
        correo: correo.trim(),
      });
      setUserDirect(updated);
      onNotify("success", "Datos de perfil actualizados en PostgreSQL.");
    } catch (err: unknown) {
      onNotify("error", err instanceof Error ? err.message : "Error al actualizar perfil.");
    } finally {
      setSavingProfile(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (savingPass) return;

    const passCheck = validatePassword(newPassword);
    if (!passCheck.valid) {
      onNotify("error", passCheck.error || "Contraseña inválida.");
      return;
    }
    if (newPassword !== confirmPassword) {
      onNotify("error", "La confirmación de contraseña no coincide.");
      return;
    }

    setSavingPass(true);
    try {
      await usersApi.update(user.id, { password: newPassword });
      setNewPassword("");
      setConfirmPassword("");
      onNotify("success", "Contraseña actualizada con cifrado Argon2id.");
    } catch (err: unknown) {
      onNotify("error", err instanceof Error ? err.message : "Error al cambiar contraseña.");
    } finally {
      setSavingPass(false);
    }
  };

  return (
    <div className="flex-1 overflow-y-auto p-5 sm:p-7 bg-[#0f172a]">
      <div className="max-w-5xl mx-auto space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/8 pb-5">
          <div>
            <h2 className="text-[22px] font-bold text-[#dae2fd] tracking-tight">
              Perfil y Seguridad de Cuenta
            </h2>
            <p className="text-[14px] text-[#94a3b8] mt-1">
              Consulta tus datos registrados, actualiza tu información y gestiona tu contraseña.
            </p>
          </div>
          <button
            type="button"
            onClick={logout}
            className="h-10 px-4 rounded-lg border border-rose-500/35 text-rose-300 hover:bg-rose-500/15 text-[13.5px] font-medium flex items-center gap-2 self-start sm:self-auto transition-colors"
          >
            <LogOut className="w-[18px] h-[18px]" />
            <span>Cerrar Sesión</span>
          </button>
        </div>

        {/* Account Summary Banner */}
        <div className="rounded-xl border border-white/8 bg-[#131b2e] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-xl bg-[#4f46e5]/20 border border-[#4f46e5]/40 flex items-center justify-center text-[#c3c0ff] text-[16px] font-bold shrink-0">
              {user.nombre.slice(0, 2).toUpperCase()}
            </div>
            <div>
              <h3 className="text-[16px] font-semibold text-[#dae2fd]">{user.nombre}</h3>
              <div className="text-[12px] text-[#94a3b8]">{user.correo}</div>
              <div className="text-[11px] font-mono text-[#64748b] mt-1">
                Miembro desde: {formatDateTime(user.fecha_creacion)}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#4f46e5]/18 border border-[#4f46e5]/35 text-[11px] font-mono text-[#c3c0ff]">
              <Shield className="w-3.5 h-3.5" />
              {user.rol}
            </span>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-emerald-500/12 border border-emerald-500/30 text-[11px] font-mono text-[#34d399]">
              <CheckCircle2 className="w-3.5 h-3.5" />
              {user.activo ? "Cuenta Activa" : "Inactiva"}
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {/* Update Profile Form */}
          <form
            onSubmit={handleSaveProfile}
            className="rounded-xl border border-white/8 bg-[#131b2e] p-5 space-y-4"
          >
            <div className="flex items-center gap-2 border-b border-white/8 pb-3">
              <User className="w-4 h-4 text-[#c3c0ff]" />
              <h3 className="text-[14px] font-semibold text-[#dae2fd]">Información Personal</h3>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-[#94a3b8] uppercase tracking-wider mb-1.5">
                Nombre Completo
              </label>
              <input
                type="text"
                required
                value={nombre}
                onChange={(e) => setNombre(e.target.value)}
                className="w-full h-9 px-3 rounded bg-[#0b0f19] border border-white/12 text-[13px] text-[#dae2fd] focus:outline-none focus:border-[#4f46e5]"
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-[#94a3b8] uppercase tracking-wider mb-1.5">
                Correo Electrónico
              </label>
              <input
                type="email"
                required
                value={correo}
                onChange={(e) => setCorreo(e.target.value)}
                className="w-full h-9 px-3 rounded bg-[#0b0f19] border border-white/12 text-[13px] text-[#dae2fd] focus:outline-none focus:border-[#4f46e5]"
              />
            </div>

            <button
              type="submit"
              disabled={savingProfile}
              className="h-9 px-4 rounded-lg bg-[#4f46e5] hover:bg-[#4338ca] text-white text-[12px] font-medium flex items-center gap-2 disabled:opacity-50"
            >
              {savingProfile && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              <span>Guardar Datos</span>
            </button>
          </form>

          {/* Change Password Form */}
          <form
            onSubmit={handleChangePassword}
            className="rounded-xl border border-white/8 bg-[#131b2e] p-5 space-y-4"
          >
            <div className="flex items-center gap-2 border-b border-white/8 pb-3">
              <KeyRound className="w-4 h-4 text-[#c3c0ff]" />
              <h3 className="text-[14px] font-semibold text-[#dae2fd]">Cambiar Contraseña</h3>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-[#94a3b8] uppercase tracking-wider mb-1.5">
                Nueva Contraseña (mín. 8 caracteres)
              </label>
              <input
                type="password"
                required
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="••••••••••••"
                className="w-full h-9 px-3 rounded bg-[#0b0f19] border border-white/12 text-[13px] text-[#dae2fd] focus:outline-none focus:border-[#4f46e5]"
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-[#94a3b8] uppercase tracking-wider mb-1.5">
                Confirmar Nueva Contraseña
              </label>
              <input
                type="password"
                required
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Repite la contraseña"
                className="w-full h-9 px-3 rounded bg-[#0b0f19] border border-white/12 text-[13px] text-[#dae2fd] focus:outline-none focus:border-[#4f46e5]"
              />
            </div>

            <button
              type="submit"
              disabled={savingPass}
              className="h-9 px-4 rounded-lg bg-[#1e293b] hover:bg-[#2d3449] border border-white/15 text-[#dae2fd] text-[12px] font-medium flex items-center gap-2 disabled:opacity-50"
            >
              {savingPass && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              <span>Actualizar Contraseña</span>
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
