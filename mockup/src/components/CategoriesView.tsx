import { useState } from "react";
import { Edit3, FolderKanban, Loader2, Plus, Search, ShieldAlert, Trash2, X } from "lucide-react";
import { ApiCategory, categoriesApi } from "../services/api";
import { validateName } from "../utils/validators";
import { formatDateTime } from "../utils/formatters";
import { ConfirmModal } from "./ConfirmModal";

interface CategoriesViewProps {
  categories: ApiCategory[];
  isAdmin: boolean;
  onRefreshCategories: () => Promise<void>;
  onFilterByCategory: (categoryId: number) => void;
  onNotify: (type: "success" | "error", msg: string) => void;
}

export function CategoriesView({
  categories,
  isAdmin,
  onRefreshCategories,
  onFilterByCategory,
  onNotify,
}: CategoriesViewProps) {
  const [search, setSearch] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<ApiCategory | null>(null);
  const [nombre, setNombre] = useState("");
  const [descripcion, setDescripcion] = useState("");
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const [deleteTarget, setDeleteTarget] = useState<ApiCategory | null>(null);
  const [deleting, setDeleting] = useState(false);

  const filtered = categories.filter((c) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      c.nombre.toLowerCase().includes(q) ||
      (c.descripcion || "").toLowerCase().includes(q)
    );
  });

  const openCreate = () => {
    setEditingCategory(null);
    setNombre("");
    setDescripcion("");
    setFormError(null);
    setModalOpen(true);
  };

  const openEdit = (cat: ApiCategory) => {
    setEditingCategory(cat);
    setNombre(cat.nombre);
    setDescripcion(cat.descripcion || "");
    setFormError(null);
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving) return;
    setFormError(null);

    const check = validateName(nombre, "El nombre de la categoría");
    if (!check.valid) {
      setFormError(check.error || "Nombre inválido.");
      return;
    }

    setSaving(true);
    try {
      if (editingCategory) {
        await categoriesApi.update(editingCategory.id, nombre.trim(), descripcion.trim());
        onNotify("success", `Categoría "${nombre.trim()}" actualizada en PostgreSQL.`);
      } else {
        await categoriesApi.create(nombre.trim(), descripcion.trim());
        onNotify("success", `Categoría "${nombre.trim()}" creada en PostgreSQL.`);
      }
      await onRefreshCategories();
      setModalOpen(false);
    } catch (err: unknown) {
      setFormError(err instanceof Error ? err.message : "Error al guardar la categoría.");
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteConfirm = async () => {
    if (!deleteTarget || deleting) return;
    setDeleting(true);
    try {
      await categoriesApi.delete(deleteTarget.id);
      onNotify("success", `Categoría "${deleteTarget.nombre}" eliminada correctamente.`);
      setDeleteTarget(null);
      await onRefreshCategories();
    } catch (err: unknown) {
      onNotify("error", err instanceof Error ? err.message : "No se pudo eliminar la categoría.");
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="flex-1 overflow-y-auto p-5 sm:p-7 bg-[#0f172a]">
      <div className="max-w-7xl mx-auto space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-white/8 pb-5">
          <div>
            <h2 className="text-[22px] font-bold text-[#dae2fd] tracking-tight">
              Categorías Documentales (PostgreSQL)
            </h2>
            <p className="text-[14px] text-[#94a3b8] mt-1">
              Organiza y filtra documentos por taxonomías reales almacenadas en la base de datos.
            </p>
          </div>

          {isAdmin && (
            <button
              type="button"
              onClick={openCreate}
              className="h-10 px-4 rounded-lg bg-[#4f46e5] hover:bg-[#4338ca] text-white text-[13.5px] font-medium flex items-center gap-2 whitespace-nowrap shrink-0 shadow-sm transition-colors"
            >
              <Plus className="w-[18px] h-[18px]" />
              <span>Nueva Categoría</span>
            </button>
          )}
        </div>

        {!isAdmin && (
          <div className="p-3.5 rounded-xl bg-[#131b2e] border border-white/10 text-[13.5px] text-[#94a3b8] flex items-center gap-2.5">
            <ShieldAlert className="w-5 h-5 text-[#c3c0ff] shrink-0" />
            <span>
              Modo de consulta: puedes ver y filtrar documentos por categoría. Solo los usuarios con rol{" "}
              <strong className="text-[#dae2fd]">ADMINISTRADOR</strong> pueden crear, editar o eliminar categorías.
            </span>
          </div>
        )}

        {/* Search Bar */}
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div className="relative w-full sm:w-80">
            <Search className="w-[18px] h-[18px] text-[#64748b] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar categoría por nombre..."
              className="w-full h-10 pl-10 pr-8 rounded-lg bg-[#0b0f19] border border-white/10 focus:border-[#4f46e5] focus:outline-none text-[13.5px] text-[#dae2fd] placeholder:text-[#64748b]"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch("")}
                aria-label="Limpiar búsqueda"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#64748b] hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
          <span className="text-[13px] font-mono text-[#94a3b8]">
            {filtered.length} categoría(s)
          </span>
        </div>

        {/* Category Cards Grid */}
        {filtered.length === 0 ? (
          <div className="rounded-xl border border-white/8 bg-[#131b2e] p-10 text-center space-y-2">
            <FolderKanban className="w-10 h-10 text-[#64748b] mx-auto" />
            <div className="text-[16px] font-semibold text-[#dae2fd]">
              No hay categorías que coincidan
            </div>
            <p className="text-[13.5px] text-[#94a3b8]">
              {isAdmin
                ? "Crea una nueva categoría para clasificar tus documentos."
                : "No se encontraron categorías con ese criterio de búsqueda."}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {filtered.map((cat) => (
              <div
                key={cat.id}
                className="rounded-xl border border-white/8 bg-[#131b2e] p-5 flex flex-col justify-between gap-4 hover:border-white/20 transition-colors"
              >
                <div className="space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-9 h-9 rounded-lg bg-[#4f46e5]/15 border border-[#4f46e5]/30 flex items-center justify-center text-[#c3c0ff] shrink-0">
                        <FolderKanban className="w-5 h-5" />
                      </div>
                      <h3 className="text-[15.5px] font-semibold text-[#dae2fd] truncate">
                        {cat.nombre}
                      </h3>
                    </div>
                    <span className="font-mono text-[12px] px-2.5 py-1 rounded-md bg-[#0b0f19] border border-white/10 text-[#c3c0ff] shrink-0">
                      {cat.documentos_count ?? 0} docs
                    </span>
                  </div>
                  <p className="text-[13.5px] text-[#94a3b8] leading-relaxed line-clamp-2">
                    {cat.descripcion || "Sin descripción registrada."}
                  </p>
                </div>

                <div className="pt-3.5 border-t border-white/8 flex items-center justify-between gap-2">
                  <span className="text-[12px] font-mono text-[#64748b]">
                    {formatDateTime(cat.fecha_creacion)}
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onFilterByCategory(cat.id)}
                      className="h-9 px-3 rounded-lg border border-white/12 text-[12.5px] font-medium text-[#c7c4d8] hover:text-white hover:bg-white/5 transition-colors"
                    >
                      Filtrar
                    </button>
                    {isAdmin && (
                      <>
                        <button
                          type="button"
                          onClick={() => openEdit(cat)}
                          aria-label={`Editar ${cat.nombre}`}
                          className="h-9 w-9 rounded-lg border border-white/12 text-[#94a3b8] hover:text-white hover:bg-white/5 flex items-center justify-center transition-colors"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(cat)}
                          aria-label={`Eliminar ${cat.nombre}`}
                          className="h-9 w-9 rounded-lg border border-rose-500/30 text-rose-400 hover:bg-rose-500/15 flex items-center justify-center transition-colors"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Create / Edit Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 bg-[#0b0f19]/80 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => !saving && setModalOpen(false)}
        >
          <form
            onSubmit={handleSave}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-xl bg-[#131b2e] border border-white/12 shadow-2xl overflow-hidden"
          >
            <div className="px-5 py-4 border-b border-white/8 bg-[#0b0f19] flex items-center justify-between">
              <h3 className="text-[15px] font-semibold text-[#dae2fd]">
                {editingCategory ? "Editar Categoría" : "Nueva Categoría"}
              </h3>
              <button
                type="button"
                disabled={saving}
                onClick={() => setModalOpen(false)}
                className="text-[#94a3b8] hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 space-y-4">
              {formError && (
                <div className="p-3 rounded-lg bg-rose-500/15 border border-rose-500/30 text-[13px] text-[#ffb4ab]">
                  {formError}
                </div>
              )}

              <div>
                <label className="block text-[12px] font-semibold text-[#94a3b8] uppercase tracking-wider mb-1.5">
                  Nombre de la Categoría
                </label>
                <input
                  type="text"
                  required
                  maxLength={100}
                  value={nombre}
                  onChange={(e) => setNombre(e.target.value)}
                  placeholder="Ej. Contratos Comerciales"
                  className="w-full h-10 px-3 rounded-lg bg-[#0b0f19] border border-white/12 text-[13.5px] text-[#dae2fd] focus:outline-none focus:border-[#4f46e5]"
                />
              </div>

              <div>
                <label className="block text-[12px] font-semibold text-[#94a3b8] uppercase tracking-wider mb-1.5">
                  Descripción (Opcional)
                </label>
                <textarea
                  rows={3}
                  maxLength={500}
                  value={descripcion}
                  onChange={(e) => setDescripcion(e.target.value)}
                  placeholder="Describe qué tipo de documentos pertenecen a esta categoría..."
                  className="w-full p-3 rounded-lg bg-[#0b0f19] border border-white/12 text-[13px] text-[#dae2fd] focus:outline-none focus:border-[#4f46e5]"
                />
              </div>
            </div>

            <div className="px-5 py-3.5 border-t border-white/8 bg-[#0b0f19]/60 flex items-center justify-end gap-2">
              <button
                type="button"
                disabled={saving}
                onClick={() => setModalOpen(false)}
                className="h-10 px-4 rounded-lg border border-white/12 text-[13px] text-[#94a3b8] hover:text-white"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={saving}
                className="h-10 px-4 rounded-lg bg-[#4f46e5] hover:bg-[#4338ca] text-white text-[13px] font-medium flex items-center gap-2 disabled:opacity-50"
              >
                {saving && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>{editingCategory ? "Guardar Cambios" : "Crear Categoría"}</span>
              </button>
            </div>
          </form>
        </div>
      )}

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Eliminar Categoría"
        message={`¿Estás seguro de eliminar la categoría "${deleteTarget?.nombre}"? Los documentos asociados permanecerán seguros en PostgreSQL y quedarán clasificados como "Sin categoría".`}
        confirmLabel="Eliminar Categoría"
        loading={deleting}
        onConfirm={handleDeleteConfirm}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
