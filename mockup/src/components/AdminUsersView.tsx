import { useCallback, useEffect, useState } from "react";
import { Activity, Loader2, Plus, Power, RefreshCw, Shield, ShieldAlert, Trash2, Users, X } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { ApiAuditLog, ApiUser, auditApi, usersApi } from "../services/api";
import { formatDateTime } from "../utils/formatters";
import { validateEmail, validateName, validatePassword } from "../utils/validators";
import { ConfirmModal } from "./ConfirmModal";

interface AdminUsersViewProps {
  onNotify: (type: "success" | "error", msg: string) => void;
}

export function AdminUsersView({ onNotify }: AdminUsersViewProps) {
  const { user: currentUser, isAdmin } = useAuth();
  const [activeTab, setActiveTab] = useState<"users" | "audit">("users");
  const [users, setUsers] = useState<ApiUser[]>([]);
  const [auditLogs, setAuditLogs] = useState<ApiAuditLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingLogs, setLoadingLogs] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<number | null>(null);

  const [createOpen, setCreateOpen] = useState(false);
  const [newName, setNewName] = useState("");
  const [newEmail, setNewEmail] = useState("");
  const [newPass, setNewPass] = useState("");
  const [newRole, setNewRole] = useState<"USUARIO" | "ADMINISTRADOR">("USUARIO");
  const [creating, setCreating] = useState(false);
  const [createErr, setCreateErr] = useState<string | null>(null);

  const [deleteTarget, setDeleteTarget] = useState<ApiUser | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadUsers = useCallback(async () => {
    if (!isAdmin) return;
    setLoading(true);
    setErrorMsg(null);
    try {
      const list = await usersApi.list();
      setUsers(list);
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : "Error al cargar los usuarios.");
    } finally {
      setLoading(false);
    }
  }, [isAdmin]);

  const loadAuditLogs = useCallback(async () => {
    if (!isAdmin) return;
    setLoadingLogs(true);
    try {
      const list = await auditApi.listLogs(0, 50);
      setAuditLogs(list);
    } catch (err: unknown) {
      onNotify("error", err instanceof Error ? err.message : "No se pudo cargar la bitácora.");
    } finally {
      setLoadingLogs(false);
    }
  }, [isAdmin, onNotify]);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  useEffect(() => {
    if (activeTab === "audit") {
      loadAuditLogs();
    }
  }, [activeTab, loadAuditLogs]);

  if (!isAdmin) {
    return (
      <div className="flex-1 flex items-center justify-center p-6 bg-[#0f172a]">
        <div className="max-w-md rounded-xl border border-rose-500/30 bg-[#131b2e] p-6 text-center space-y-3">
          <ShieldAlert className="w-10 h-10 text-rose-400 mx-auto" />
          <h2 className="text-[16px] font-semibold text-[#dae2fd]">
            Acceso Restringido (Solo Administrador)
          </h2>
          <p className="text-[13.5px] text-[#94a3b8]">
            No cuentas con privilegios de <strong className="text-[#dae2fd]">ADMINISTRADOR</strong> para acceder a la gestión de cuentas y bitácora de auditoría.
          </p>
        </div>
      </div>
    );
  }

  const handleToggleActive = async (target: ApiUser) => {
    if (busyId) return;
    setBusyId(target.id);
    try {
      const updated = await usersApi.toggleActive(target.id);
      setUsers((prev) => prev.map((u) => (u.id === updated.id ? updated : u)));
      onNotify(
        "success",
        `Usuario ${updated.nombre} ${updated.activo ? "activado" : "desactivado"}.`
      );
    } catch (err: unknown) {
      onNotify("error", err instanceof Error ? err.message : "No se pudo cambiar el estado.");
    } finally {
      setBusyId(null);
    }
  };

  const handleRoleChange = async (target: ApiUser, rol: "ADMINISTRADOR" | "USUARIO") => {
    if (busyId || target.rol === rol) return;
    setBusyId(target.id);
    try {
      const updated = await usersApi.update(target.id, { rol });
      setUsers((prev) => prev.map((u) => (u.id === updated.id ? updated : u)));
      onNotify("success", `Rol de ${updated.nombre} actualizado a ${rol}.`);
    } catch (err: unknown) {
      onNotify("error", err instanceof Error ? err.message : "No se pudo cambiar el rol.");
    } finally {
      setBusyId(null);
    }
  };

  const handleDeleteConfirm = async () => {
    if (!deleteTarget || deleting) return;
    setDeleting(true);
    try {
      await usersApi.delete(deleteTarget.id);
      setUsers((prev) => prev.filter((u) => u.id !== deleteTarget.id));
      onNotify("success", `Usuario ${deleteTarget.correo} eliminado de PostgreSQL.`);
      setDeleteTarget(null);
    } catch (err: unknown) {
      onNotify("error", err instanceof Error ? err.message : "No se pudo eliminar el usuario.");
    } finally {
      setDeleting(false);
    }
  };

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (creating) return;
    setCreateErr(null);

    const nCheck = validateName(newName, "El nombre");
    if (!nCheck.valid) return setCreateErr(nCheck.error || "Nombre inválido.");
    const eCheck = validateEmail(newEmail);
    if (!eCheck.valid) return setCreateErr(eCheck.error || "Correo inválido.");
    const pCheck = validatePassword(newPass);
    if (!pCheck.valid) return setCreateErr(pCheck.error || "Contraseña inválida.");

    setCreating(true);
    try {
      const created = await usersApi.create({
        nombre: newName.trim(),
        correo: newEmail.trim(),
        password: newPass,
        rol: newRole,
      });
      setUsers((prev) => [...prev, created]);
      onNotify("success", `Usuario ${created.correo} registrado con rol ${created.rol}.`);
      setCreateOpen(false);
      setNewName("");
      setNewEmail("");
      setNewPass("");
      setNewRole("USUARIO");
    } catch (err: unknown) {
      setCreateErr(err instanceof Error ? err.message : "Error al crear usuario.");
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="flex-1 overflow-y-auto p-5 sm:p-7 bg-[#0f172a]">
      <div className="max-w-7xl mx-auto space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-white/8 pb-5">
          <div>
            <h2 className="text-[22px] font-bold text-[#dae2fd] tracking-tight flex items-center gap-2.5">
              <Users className="w-6 h-6 text-[#c3c0ff]" />
              <span>Administración, Roles (RBAC) y Auditoría</span>
            </h2>
            <p className="text-[14px] text-[#94a3b8] mt-1">
              Gestiona cuentas de usuario y consulta la bitácora inmutable de eventos en PostgreSQL.
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            {activeTab === "audit" ? (
              <button
                type="button"
                onClick={loadAuditLogs}
                className="h-10 px-4 rounded-lg border border-white/12 text-[13.5px] font-medium text-[#c7c4d8] hover:text-white hover:bg-white/5 flex items-center gap-2"
              >
                <RefreshCw className={`w-4 h-4 ${loadingLogs ? "animate-spin" : ""}`} />
                <span>Actualizar Bitácora</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setCreateErr(null);
                  setCreateOpen(true);
                }}
                className="h-10 px-4 rounded-lg bg-[#4f46e5] hover:bg-[#4338ca] text-white text-[13.5px] font-medium flex items-center gap-2"
              >
                <Plus className="w-[18px] h-[18px]" />
                <span>Crear Usuario</span>
              </button>
            )}
          </div>
        </div>

        {/* Sub-navigation tabs */}
        <div className="flex items-center gap-2 border-b border-white/8">
          <button
            type="button"
            onClick={() => setActiveTab("users")}
            className={`h-10 px-4 text-[13.5px] font-medium border-b-2 flex items-center gap-2 transition-colors ${
              activeTab === "users"
                ? "border-[#4f46e5] text-[#dae2fd]"
                : "border-transparent text-[#94a3b8] hover:text-white"
            }`}
          >
            <Users className="w-4 h-4" />
            <span>Usuarios y Roles ({users.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("audit")}
            className={`h-10 px-4 text-[13.5px] font-medium border-b-2 flex items-center gap-2 transition-colors ${
              activeTab === "audit"
                ? "border-[#4f46e5] text-[#dae2fd]"
                : "border-transparent text-[#94a3b8] hover:text-white"
            }`}
          >
            <Activity className="w-4 h-4" />
            <span>Bitácora Inmutable (Audit Logs)</span>
          </button>
        </div>

        {activeTab === "users" ? (
          loading ? (
            <div className="rounded-xl border border-white/8 bg-[#131b2e] p-10 flex items-center justify-center gap-3 text-[14px] text-[#94a3b8]">
              <Loader2 className="w-5 h-5 animate-spin text-[#c3c0ff]" />
              <span>Consultando usuarios en PostgreSQL...</span>
            </div>
          ) : errorMsg ? (
            <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-4 text-[13.5px] text-[#ffb4ab]">
              {errorMsg}
            </div>
          ) : (
            <div className="rounded-xl border border-white/8 bg-[#131b2e] overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left min-w-[700px]">
                  <thead className="bg-[#0b0f19] border-b border-white/8 text-[12px] font-mono uppercase text-[#94a3b8]">
                    <tr className="h-11">
                      <th className="px-4 font-semibold">ID</th>
                      <th className="px-4 font-semibold">Nombre y Correo</th>
                      <th className="px-4 font-semibold">Rol</th>
                      <th className="px-4 font-semibold">Estado</th>
                      <th className="px-4 font-semibold">Registro</th>
                      <th className="px-4 font-semibold text-right">Acciones</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/[0.06] text-[13.5px]">
                    {users.map((u) => {
                      const isSelf = u.id === currentUser?.id;
                      return (
                        <tr key={u.id} className="hover:bg-white/[0.02] transition-colors">
                          <td className="px-4 py-3.5 font-mono text-[13px] text-[#94a3b8]">#{u.id}</td>
                          <td className="px-4 py-3.5">
                            <div className="font-semibold text-[#dae2fd] flex items-center gap-2">
                              <span>{u.nombre}</span>
                              {isSelf && (
                                <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-[#4f46e5]/20 text-[#c3c0ff]">
                                  Tú
                                </span>
                              )}
                            </div>
                            <div className="text-[12.5px] text-[#94a3b8]">{u.correo}</div>
                          </td>
                          <td className="px-4 py-3.5">
                            <select
                              disabled={isSelf || busyId === u.id}
                              value={u.rol}
                              onChange={(e) =>
                                handleRoleChange(u, e.target.value as "ADMINISTRADOR" | "USUARIO")
                              }
                              className="h-9 px-2.5 rounded-lg bg-[#0b0f19] border border-white/12 text-[12.5px] font-mono text-[#dae2fd] disabled:opacity-60"
                            >
                              <option value="USUARIO">USUARIO</option>
                              <option value="ADMINISTRADOR">ADMINISTRADOR</option>
                            </select>
                          </td>
                          <td className="px-4 py-3.5">
                            <span
                              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[12px] font-mono ${
                                u.activo
                                  ? "bg-emerald-500/12 text-[#34d399]"
                                  : "bg-rose-500/12 text-rose-300"
                              }`}
                            >
                              {u.activo ? "Activo" : "Suspendido"}
                            </span>
                          </td>
                          <td className="px-4 py-3.5 text-[12.5px] font-mono text-[#94a3b8]">
                            {formatDateTime(u.fecha_creacion)}
                          </td>
                          <td className="px-4 py-3.5 text-right">
                            <div className="inline-flex items-center gap-2">
                              <button
                                type="button"
                                disabled={isSelf || busyId === u.id}
                                onClick={() => handleToggleActive(u)}
                                title={u.activo ? "Suspender cuenta" : "Activar cuenta"}
                                className="h-9 px-3 rounded-lg border border-white/12 text-[12.5px] text-[#c7c4d8] hover:text-white hover:bg-white/5 disabled:opacity-40 flex items-center gap-1.5"
                              >
                                <Power className="w-3.5 h-3.5" />
                                <span>{u.activo ? "Suspender" : "Activar"}</span>
                              </button>
                              <button
                                type="button"
                                disabled={isSelf || busyId === u.id}
                                onClick={() => setDeleteTarget(u)}
                                title="Eliminar usuario"
                                className="h-9 w-9 rounded-lg border border-rose-500/30 text-rose-400 hover:bg-rose-500/15 disabled:opacity-30 flex items-center justify-center"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )
        ) : loadingLogs ? (
          <div className="rounded-xl border border-white/8 bg-[#131b2e] p-10 flex items-center justify-center gap-3 text-[14px] text-[#94a3b8]">
            <Loader2 className="w-5 h-5 animate-spin text-[#c3c0ff]" />
            <span>Cargando bitácora de auditoría desde PostgreSQL...</span>
          </div>
        ) : auditLogs.length === 0 ? (
          <div className="rounded-xl border border-white/8 bg-[#131b2e] p-10 text-center text-[14px] text-[#94a3b8]">
            No hay eventos de auditoría registrados aún. Las nuevas acciones (login, subidas, descargas, resúmenes y borrados) aparecerán aquí de forma inmutable.
          </div>
        ) : (
          <div className="rounded-xl border border-white/8 bg-[#131b2e] overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left min-w-[740px]">
                <thead className="bg-[#0b0f19] border-b border-white/8 text-[12px] font-mono uppercase text-[#94a3b8]">
                  <tr className="h-11">
                    <th className="px-4 font-semibold">Fecha</th>
                    <th className="px-4 font-semibold">Acción</th>
                    <th className="px-4 font-semibold">Usuario</th>
                    <th className="px-4 font-semibold">Entidad</th>
                    <th className="px-4 font-semibold">Detalle</th>
                    <th className="px-4 font-semibold">IP</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.06] text-[13px]">
                  {auditLogs.map((log) => (
                    <tr key={log.id} className="hover:bg-white/[0.02]">
                      <td className="px-4 py-3 font-mono text-[12px] text-[#94a3b8] whitespace-nowrap">
                        {formatDateTime(log.fecha_creacion)}
                      </td>
                      <td className="px-4 py-3 font-mono">
                        <span className="px-2 py-0.5 rounded bg-[#4f46e5]/18 text-[#c3c0ff] text-[11.5px]">
                          {log.accion}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-[#dae2fd]">
                        {log.usuario_correo || (log.usuario_id ? `#${log.usuario_id}` : "Anónimo")}
                      </td>
                      <td className="px-4 py-3 font-mono text-[#94a3b8]">
                        {log.entidad}
                        {log.entidad_id ? ` #${log.entidad_id}` : ""}
                      </td>
                      <td className="px-4 py-3 text-[#c7c4d8] max-w-md truncate">{log.detalle || "—"}</td>
                      <td className="px-4 py-3 font-mono text-[12px] text-[#64748b]">
                        {log.ip_address || "—"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* Create User Modal */}
      {createOpen && (
        <div
          className="fixed inset-0 z-50 bg-[#0b0f19]/80 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => !creating && setCreateOpen(false)}
        >
          <form
            onSubmit={handleCreateUser}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-xl bg-[#131b2e] border border-white/12 shadow-2xl overflow-hidden"
          >
            <div className="px-5 py-4 border-b border-white/8 bg-[#0b0f19] flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Shield className="w-4 h-4 text-[#c3c0ff]" />
                <h3 className="text-[15px] font-semibold text-[#dae2fd]">Registrar Usuario (Admin)</h3>
              </div>
              <button
                type="button"
                disabled={creating}
                onClick={() => setCreateOpen(false)}
                className="text-[#94a3b8] hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 space-y-4">
              {createErr && (
                <div className="p-3 rounded-lg bg-rose-500/15 border border-rose-500/30 text-[13px] text-[#ffb4ab]">
                  {createErr}
                </div>
              )}

              <div>
                <label className="block text-[12px] font-semibold text-[#94a3b8] uppercase tracking-wider mb-1.5">
                  Nombre Completo
                </label>
                <input
                  type="text"
                  required
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  className="w-full h-10 px-3 rounded-lg bg-[#0b0f19] border border-white/12 text-[13.5px] text-[#dae2fd] focus:outline-none focus:border-[#4f46e5]"
                />
              </div>

              <div>
                <label className="block text-[12px] font-semibold text-[#94a3b8] uppercase tracking-wider mb-1.5">
                  Correo Electrónico
                </label>
                <input
                  type="email"
                  required
                  value={newEmail}
                  onChange={(e) => setNewEmail(e.target.value)}
                  className="w-full h-10 px-3 rounded-lg bg-[#0b0f19] border border-white/12 text-[13.5px] text-[#dae2fd] focus:outline-none focus:border-[#4f46e5]"
                />
              </div>

              <div>
                <label className="block text-[12px] font-semibold text-[#94a3b8] uppercase tracking-wider mb-1.5">
                  Contraseña (mín. 8 caracteres)
                </label>
                <input
                  type="password"
                  required
                  value={newPass}
                  onChange={(e) => setNewPass(e.target.value)}
                  className="w-full h-10 px-3 rounded-lg bg-[#0b0f19] border border-white/12 text-[13.5px] text-[#dae2fd] focus:outline-none focus:border-[#4f46e5]"
                />
              </div>

              <div>
                <label className="block text-[12px] font-semibold text-[#94a3b8] uppercase tracking-wider mb-1.5">
                  Rol Asignado
                </label>
                <select
                  value={newRole}
                  onChange={(e) => setNewRole(e.target.value as "USUARIO" | "ADMINISTRADOR")}
                  className="w-full h-10 px-3 rounded-lg bg-[#0b0f19] border border-white/12 text-[13.5px] text-[#dae2fd] focus:outline-none focus:border-[#4f46e5]"
                >
                  <option value="USUARIO">USUARIO</option>
                  <option value="ADMINISTRADOR">ADMINISTRADOR</option>
                </select>
              </div>
            </div>

            <div className="px-5 py-3.5 border-t border-white/8 bg-[#0b0f19]/60 flex items-center justify-end gap-2">
              <button
                type="button"
                disabled={creating}
                onClick={() => setCreateOpen(false)}
                className="h-10 px-4 rounded-lg border border-white/12 text-[13px] text-[#94a3b8] hover:text-white"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={creating}
                className="h-10 px-4 rounded-lg bg-[#4f46e5] hover:bg-[#4338ca] text-white text-[13px] font-medium flex items-center gap-2 disabled:opacity-50"
              >
                {creating && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>Crear Cuenta</span>
              </button>
            </div>
          </form>
        </div>
      )}

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Eliminar Cuenta de Usuario"
        message={`¿Confirmas eliminar permanentemente al usuario "${deleteTarget?.nombre}" (${deleteTarget?.correo})? Esta acción también eliminará sus documentos asociados en PostgreSQL.`}
        confirmLabel="Eliminar Usuario"
        loading={deleting}
        onConfirm={handleDeleteConfirm}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
