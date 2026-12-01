import { ChevronRight, Command, Menu, PanelRightClose, PanelRightOpen, Plus, Search } from "lucide-react";
import { WorkspaceView } from "../types/documind";

interface TopBarProps {
  activeView: WorkspaceView;
  activeCategoryName?: string | null;
  inspectorOpen: boolean;
  onToggleInspector?: () => void;
  showInspectorToggle: boolean;
  onOpenMobileMenu?: () => void;
  onOpenCommandPalette: () => void;
  onOpenIngestModal: () => void;
}

const VIEW_TITLES: Record<WorkspaceView, string> = {
  dashboard: "Panel Principal",
  registry: "Registro de Documentos",
  categories: "Categorías Documentales",
  pipelines: "Subida y Cola PDF",
  schemas: "Plantillas de Esquemas",
  audit: "Auditoría y Excepciones",
  synthesis: "Síntesis Narrativa IA",
  profile: "Perfil y Seguridad",
  admin: "Administración de Usuarios",
};

export function TopBar({
  activeView,
  activeCategoryName,
  inspectorOpen,
  onToggleInspector,
  showInspectorToggle,
  onOpenMobileMenu,
  onOpenCommandPalette,
  onOpenIngestModal,
}: TopBarProps) {
  return (
    <header className="h-16 px-4 sm:px-5 md:px-6 bg-[#0f172a] border-b border-white/8 flex items-center justify-between gap-4 sm:gap-6 shrink-0">
      {/* Zone 1: Mobile menu button + Contextual Breadcrumb */}
      <div className="flex items-center gap-2 text-[14px] min-w-0">
        {onOpenMobileMenu && (
          <button
            type="button"
            onClick={onOpenMobileMenu}
            aria-label="Abrir menú lateral"
            className="md:hidden w-10 h-10 rounded-lg flex items-center justify-center text-[#94a3b8] hover:text-white hover:bg-white/5 shrink-0"
          >
            <Menu className="w-5 h-5" />
          </button>
        )}

        <span className="hidden sm:inline text-[#64748b] whitespace-nowrap shrink-0">
          Gestor Documental
        </span>
        <ChevronRight className="hidden sm:inline w-4 h-4 text-[#464555] shrink-0" />
        {activeCategoryName && (activeView === "registry" || activeView === "audit") && (
          <>
            <span className="text-[#94a3b8] whitespace-nowrap truncate max-w-[140px] sm:max-w-[180px]">
              {activeCategoryName}
            </span>
            <ChevronRight className="w-4 h-4 text-[#464555] shrink-0" />
          </>
        )}
        <h1 className="text-[15px] sm:text-[16px] text-[#dae2fd] font-semibold whitespace-nowrap truncate">
          {VIEW_TITLES[activeView]}
        </h1>
      </div>

      {/* Zone 2 & 3: Quick Command Search + Primary Action */}
      <div className="flex items-center gap-2.5 shrink-0">
        <button
          type="button"
          onClick={onOpenCommandPalette}
          className="h-10 px-3.5 rounded-lg bg-[#0b0f19] border border-white/10 hover:border-white/20 text-[13px] text-[#94a3b8] hover:text-[#dae2fd] flex items-center gap-2.5 transition-colors whitespace-nowrap shrink-0"
        >
          <Search className="w-[18px] h-[18px] text-[#64748b]" />
          <span className="hidden lg:inline">Buscar documentos y vistas...</span>
          <kbd className="hidden md:inline-flex items-center gap-0.5 px-1.5 py-0.5 text-[11px] font-mono bg-[#171f33] text-[#918fa1] rounded border border-white/8">
            <Command className="w-3 h-3" />K
          </kbd>
        </button>

        {showInspectorToggle && onToggleInspector && (
          <button
            type="button"
            onClick={onToggleInspector}
            title={inspectorOpen ? "Ocultar detalle" : "Mostrar detalle"}
            className="h-10 px-3.5 rounded-lg border border-white/12 text-[#94a3b8] hover:text-white hover:bg-white/5 flex items-center gap-2 text-[13.5px] font-medium transition-colors whitespace-nowrap shrink-0"
          >
            {inspectorOpen ? (
              <PanelRightClose className="w-[18px] h-[18px]" />
            ) : (
              <PanelRightOpen className="w-[18px] h-[18px]" />
            )}
            <span className="hidden lg:inline">Detalle</span>
          </button>
        )}

        <button
          type="button"
          onClick={onOpenIngestModal}
          className="h-10 px-3.5 sm:px-4 rounded-lg bg-[#4f46e5] hover:bg-[#4338ca] text-white text-[13.5px] font-medium border-t border-white/20 flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 shadow-sm"
        >
          <Plus className="w-[18px] h-[18px]" />
          <span className="hidden sm:inline">Subir PDF</span>
          <span className="sm:hidden">Subir</span>
        </button>
      </div>
    </header>
  );
}
