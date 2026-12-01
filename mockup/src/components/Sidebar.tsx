import {
  AlertCircle,
  Braces,
  ChevronLeft,
  ChevronRight,
  Folder,
  FolderKanban,
  FolderOpen,
  Layers,
  LayoutDashboard,
  LogOut,
  Shield,
  Sparkles,
  User as UserIcon,
  Workflow,
  X,
} from "lucide-react";
import { ApiCategory } from "../services/categoryService";
import { WorkspaceView } from "../types/documind";

interface SidebarProps {
  collapsed: boolean;
  mobileOpen?: boolean;
  onCloseMobile?: () => void;
  onToggleCollapse: () => void;
  activeView: WorkspaceView;
  onSelectView: (view: WorkspaceView) => void;
  activeCategoryId: number | null;
  onSelectCategory: (categoryId: number | null) => void;
  categories: ApiCategory[];
  counts: {
    total: number;
    exceptions: number;
    processing: number;
    schemas: number;
  };
  currentUser?: { nombre: string; correo: string; rol: string } | null;
  onOpenProfile?: () => void;
  onLogout?: () => void;
}

export function Sidebar({
  collapsed,
  mobileOpen = false,
  onCloseMobile,
  onToggleCollapse,
  activeView,
  onSelectView,
  activeCategoryId,
  onSelectCategory,
  categories,
  counts,
  currentUser,
  onOpenProfile,
  onLogout,
}: SidebarProps) {
  const isAdmin = currentUser?.rol === "ADMINISTRADOR";

  const navItems: Array<{
    id: WorkspaceView;
    label: string;
    Icon: typeof LayoutDashboard;
    badge?: number;
    badgeWarn?: boolean;
  }> = [
    { id: "dashboard", label: "Panel Principal", Icon: LayoutDashboard },
    { id: "registry", label: "Registro de Documentos", Icon: Layers, badge: counts.total },
    { id: "categories", label: "Categorías", Icon: FolderKanban, badge: categories.length },
    { id: "pipelines", label: "Subida y Cola PDF", Icon: Workflow, badge: counts.processing },
    { id: "audit", label: "Auditoría y Excepciones", Icon: AlertCircle, badge: counts.exceptions, badgeWarn: true },
    { id: "schemas", label: "Plantillas de Esquemas", Icon: Braces, badge: counts.schemas },
    { id: "synthesis", label: "Síntesis Narrativa IA", Icon: Sparkles },
  ];

  const handleNavClick = (view: WorkspaceView) => {
    onSelectView(view);
    onCloseMobile?.();
  };

  const sidebarContent = (
    <aside
      className={`h-full bg-[#0b0f19] border-r border-white/8 flex flex-col justify-between shrink-0 transition-[width] duration-150 ${
        collapsed && !mobileOpen ? "w-[72px]" : "w-[272px]"
      }`}
    >
      <div className="flex flex-col min-h-0 overflow-y-auto">
        {/* Brand Header */}
        <div className="h-16 px-4 border-b border-white/8 flex items-center justify-between shrink-0">
          <button
            type="button"
            onClick={() => {
              onSelectView("dashboard");
              onSelectCategory(null);
              onCloseMobile?.();
            }}
            className="flex items-center gap-3 text-left min-w-0 focus:outline-none focus-visible:ring-1 focus-visible:ring-[#4f46e5] rounded"
            title="DocuMind Enterprise"
          >
            <div className="w-8 h-8 rounded-lg bg-[#4f46e5] border border-white/20 flex items-center justify-center shrink-0">
              <svg width="17" height="17" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                <path d="M3 2.5H10L13 5.5V13.5H3V2.5Z" stroke="white" strokeWidth="1.4" />
                <path d="M5.5 7.5H10.5M5.5 10H9" stroke="white" strokeWidth="1.4" strokeLinecap="round" />
              </svg>
            </div>
            {(!collapsed || mobileOpen) && (
              <div className="flex flex-col min-w-0">
                <span className="text-[16px] font-bold tracking-tight text-[#dae2fd] whitespace-nowrap leading-none">
                  DocuMind
                </span>
                <span className="text-[11px] font-medium text-[#94a3b8] tracking-tight mt-1 whitespace-nowrap">
                  Gestor Documental IA
                </span>
              </div>
            )}
          </button>

          {mobileOpen ? (
            <button
              type="button"
              onClick={onCloseMobile}
              aria-label="Cerrar menú"
              className="md:hidden w-8 h-8 rounded-md flex items-center justify-center text-[#918fa1] hover:text-white hover:bg-white/5"
            >
              <X className="w-5 h-5" />
            </button>
          ) : (
            <button
              type="button"
              onClick={onToggleCollapse}
              aria-label={collapsed ? "Expandir barra lateral" : "Contraer barra lateral"}
              className="hidden md:flex w-7 h-7 rounded-md items-center justify-center text-[#918fa1] hover:text-white hover:bg-white/5 transition-colors shrink-0"
            >
              {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
            </button>
          )}
        </div>

        {/* Workspace Navigation */}
        <div className="p-3">
          {(!collapsed || mobileOpen) && (
            <div className="px-2.5 pb-2 text-[11px] font-semibold text-[#64748b] tracking-wider uppercase">
              Espacio de Trabajo
            </div>
          )}
          <nav className="space-y-1" aria-label="Vistas principales">
            {navItems.map(({ id, label, Icon, badge, badgeWarn }) => {
              const isActive = activeView === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => handleNavClick(id)}
                  title={collapsed && !mobileOpen ? label : undefined}
                  className={`w-full min-h-[40px] px-3 py-2 rounded-lg flex items-center justify-between gap-2 text-[13.5px] transition-colors whitespace-nowrap ${
                    isActive
                      ? "bg-[#4f46e5]/18 text-[#dae2fd] font-semibold border border-[#4f46e5]/40"
                      : "text-[#94a3b8] hover:text-[#dae2fd] hover:bg-white/[0.04] border border-transparent"
                  }`}
                >
                  <span className="flex items-center gap-3 min-w-0">
                    <Icon
                      className={`w-[18px] h-[18px] shrink-0 ${
                        isActive ? "text-[#c3c0ff]" : "text-[#64748b]"
                      }`}
                    />
                    {(!collapsed || mobileOpen) && <span>{label}</span>}
                  </span>
                  {(!collapsed || mobileOpen) && typeof badge === "number" && badge > 0 && (
                    <span
                      className={`font-mono tabular-nums text-[12px] px-2 py-0.5 rounded-md shrink-0 ${
                        badgeWarn
                          ? "bg-amber-500/12 text-[#fbbf24]"
                          : "bg-white/5 text-[#94a3b8]"
                      }`}
                    >
                      {badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Real PostgreSQL Categories Filter Tree */}
        <div className="px-3 pt-3 pb-4 border-t border-white/6">
          {(!collapsed || mobileOpen) && (
            <div className="px-2.5 pb-2 text-[11px] font-semibold text-[#64748b] tracking-wider uppercase">
              Repositorios por Categoría
            </div>
          )}
          <div className="space-y-1">
            <button
              type="button"
              onClick={() => {
                onSelectCategory(null);
                if (activeView !== "registry" && activeView !== "audit") {
                  onSelectView("registry");
                }
                onCloseMobile?.();
              }}
              title={collapsed && !mobileOpen ? "Todos los Documentos" : undefined}
              className={`w-full min-h-[38px] px-3 py-1.5 rounded-lg flex items-center justify-between gap-2 text-[13.5px] transition-colors whitespace-nowrap ${
                activeCategoryId === null && (activeView === "registry" || activeView === "audit")
                  ? "bg-white/[0.07] text-[#dae2fd] font-semibold"
                  : "text-[#94a3b8] hover:text-[#dae2fd] hover:bg-white/[0.03]"
              }`}
            >
              <span className="flex items-center gap-3 min-w-0">
                {activeCategoryId === null ? (
                  <FolderOpen className="w-[18px] h-[18px] shrink-0 text-[#c3c0ff]" />
                ) : (
                  <Folder className="w-[18px] h-[18px] shrink-0 text-[#64748b]" />
                )}
                {(!collapsed || mobileOpen) && <span className="truncate">Todos los Documentos</span>}
              </span>
              {(!collapsed || mobileOpen) && (
                <span className="font-mono tabular-nums text-[12px] text-[#64748b]">
                  {counts.total}
                </span>
              )}
            </button>

            {categories.map((cat) => {
              const isSelected = activeCategoryId === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => {
                    onSelectCategory(cat.id);
                    if (activeView !== "registry" && activeView !== "audit") {
                      onSelectView("registry");
                    }
                    onCloseMobile?.();
                  }}
                  title={collapsed && !mobileOpen ? cat.nombre : undefined}
                  className={`w-full min-h-[36px] px-3 py-1.5 rounded-lg flex items-center justify-between gap-2 text-[13.5px] transition-colors whitespace-nowrap ${
                    isSelected
                      ? "bg-white/[0.07] text-[#dae2fd] font-semibold"
                      : "text-[#94a3b8] hover:text-[#dae2fd] hover:bg-white/[0.03]"
                  }`}
                >
                  <span className="flex items-center gap-3 min-w-0">
                    <Folder
                      className={`w-[17px] h-[17px] shrink-0 ${isSelected ? "text-[#c3c0ff]" : "text-[#64748b]"}`}
                    />
                    {(!collapsed || mobileOpen) && <span className="truncate">{cat.nombre}</span>}
                  </span>
                  {(!collapsed || mobileOpen) && (
                    <span className="font-mono tabular-nums text-[12px] text-[#64748b]">
                      {cat.documentos_count ?? 0}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Account & Admin Section */}
        <div className="px-3 pt-3 pb-4 border-t border-white/6 space-y-1">
          {(!collapsed || mobileOpen) && (
            <div className="px-2.5 pb-1.5 text-[11px] font-semibold text-[#64748b] tracking-wider uppercase">
              Cuenta y Seguridad
            </div>
          )}
          <button
            type="button"
            onClick={() => handleNavClick("profile")}
            title={collapsed && !mobileOpen ? "Mi Perfil" : undefined}
            className={`w-full min-h-[38px] px-3 py-1.5 rounded-lg flex items-center gap-3 text-[13.5px] transition-colors whitespace-nowrap ${
              activeView === "profile"
                ? "bg-[#4f46e5]/18 text-[#dae2fd] font-semibold border border-[#4f46e5]/40"
                : "text-[#94a3b8] hover:text-[#dae2fd] hover:bg-white/[0.04] border border-transparent"
            }`}
          >
            <UserIcon className={`w-[18px] h-[18px] shrink-0 ${activeView === "profile" ? "text-[#c3c0ff]" : "text-[#64748b]"}`} />
            {(!collapsed || mobileOpen) && <span>Mi Perfil</span>}
          </button>

          {isAdmin && (
            <button
              type="button"
              onClick={() => handleNavClick("admin")}
              title={collapsed && !mobileOpen ? "Administración" : undefined}
              className={`w-full min-h-[38px] px-3 py-1.5 rounded-lg flex items-center gap-3 text-[13.5px] transition-colors whitespace-nowrap ${
                activeView === "admin"
                  ? "bg-[#4f46e5]/18 text-[#dae2fd] font-semibold border border-[#4f46e5]/40"
                  : "text-[#94a3b8] hover:text-[#dae2fd] hover:bg-white/[0.04] border border-transparent"
              }`}
            >
              <Shield className={`w-[18px] h-[18px] shrink-0 ${activeView === "admin" ? "text-[#c3c0ff]" : "text-[#64748b]"}`} />
              {(!collapsed || mobileOpen) && <span>Administración</span>}
            </button>
          )}
        </div>
      </div>

      {/* Reviewer Account Footer */}
      <div className="p-3 border-t border-white/8 shrink-0 flex items-center gap-2">
        <button
          type="button"
          onClick={() => {
            onOpenProfile?.();
            onCloseMobile?.();
          }}
          title={currentUser ? `${currentUser.nombre} (${currentUser.rol})` : "Perfil"}
          className="flex-1 min-w-0 flex items-center gap-2.5 text-left hover:bg-white/5 p-1.5 rounded-lg transition-colors"
        >
          <div className="w-8 h-8 rounded-lg bg-[#1e293b] border border-white/12 flex items-center justify-center text-[12px] font-semibold text-[#c3c0ff] shrink-0">
            {currentUser?.nombre ? currentUser.nombre.slice(0, 2).toUpperCase() : "US"}
          </div>
          {(!collapsed || mobileOpen) && (
            <div className="min-w-0 flex-1">
              <div className="text-[13px] font-medium text-[#dae2fd] truncate">
                {currentUser?.nombre || "Usuario"}
              </div>
              <div className="text-[11px] text-[#64748b] truncate uppercase tracking-wider">
                {currentUser?.rol || "USUARIO"}
              </div>
            </div>
          )}
        </button>

        {(!collapsed || mobileOpen) && onLogout && (
          <button
            type="button"
            onClick={onLogout}
            title="Cerrar sesión"
            aria-label="Cerrar sesión"
            className="w-9 h-9 rounded-lg flex items-center justify-center text-[#94a3b8] hover:text-rose-400 hover:bg-rose-500/10 transition-colors shrink-0"
          >
            <LogOut className="w-[18px] h-[18px]" />
          </button>
        )}
      </div>
    </aside>
  );

  return (
    <>
      <div className="hidden md:block h-full shrink-0">{sidebarContent}</div>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 md:hidden flex">
          <div
            className="fixed inset-0 bg-black/70 backdrop-blur-xs"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <div className="relative z-10 h-full">{sidebarContent}</div>
        </div>
      )}
    </>
  );
}
