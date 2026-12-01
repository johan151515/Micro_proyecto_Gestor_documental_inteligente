import { useEffect, useMemo, useState } from "react";
import {
  ArrowRight,
  Braces,
  FileText,
  FolderKanban,
  Layers,
  LayoutDashboard,
  Search,
  Shield,
  Sparkles,
  User,
  Workflow,
} from "lucide-react";
import { EnterpriseDocument, SchemaTemplate, WorkspaceView } from "../types/documind";

interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
  documents: EnterpriseDocument[];
  schemas: SchemaTemplate[];
  isAdmin: boolean;
  onSelectDocument: (doc: EnterpriseDocument) => void;
  onNavigateView: (view: WorkspaceView) => void;
}

export function CommandPalette({
  open,
  onClose,
  documents,
  schemas,
  isAdmin,
  onSelectDocument,
  onNavigateView,
}: CommandPaletteProps) {
  const [query, setQuery] = useState("");

  useEffect(() => {
    if (open) setQuery("");
  }, [open]);

  const items = useMemo(() => {
    const q = query.trim().toLowerCase();
    const navResults: Array<{
      id: string;
      group: "Navigation" | "Documents" | "Schemas";
      title: string;
      subtitle: string;
      action: () => void;
    }> = [
      {
        id: "nav-dashboard",
        group: "Navigation",
        title: "Panel Principal (Dashboard)",
        subtitle: "Resumen general, documentos y métricas reales",
        action: () => onNavigateView("dashboard"),
      },
      {
        id: "nav-registry",
        group: "Navigation",
        title: "Registro de Documentos",
        subtitle: "Explorar, buscar, descargar y gestionar PDFs",
        action: () => onNavigateView("registry"),
      },
      {
        id: "nav-categories",
        group: "Navigation",
        title: "Categorías Documentales",
        subtitle: "Organizar y filtrar repositorios por categoría",
        action: () => onNavigateView("categories"),
      },
      {
        id: "nav-pipelines",
        group: "Navigation",
        title: "Subida y Cola PDF",
        subtitle: "Cargar nuevos documentos PDF con PyMuPDF",
        action: () => onNavigateView("pipelines"),
      },
      {
        id: "nav-synthesis",
        group: "Navigation",
        title: "Síntesis Narrativa IA",
        subtitle: "Análisis multi-documento con Gemini AI",
        action: () => onNavigateView("synthesis"),
      },
      {
        id: "nav-profile",
        group: "Navigation",
        title: "Mi Perfil y Cuenta",
        subtitle: "Actualizar datos personales o contraseña",
        action: () => onNavigateView("profile"),
      },
    ];

    if (isAdmin) {
      navResults.push({
        id: "nav-admin",
        group: "Navigation",
        title: "Administración de Usuarios",
        subtitle: "Control de roles, cuentas activas y permisos RBAC",
        action: () => onNavigateView("admin"),
      });
    }

    const docResults = documents.map((d) => ({
      id: d.id,
      group: "Documents" as const,
      title: d.title,
      subtitle: `${d.id} · ${d.categoriaNombre || "Sin categoría"} · ${d.fileName}`,
      action: () => onSelectDocument(d),
    }));

    const schemaResults = schemas.map((s) => ({
      id: s.id,
      group: "Schemas" as const,
      title: s.name,
      subtitle: `v${s.version} · ${s.fields.length} campos`,
      action: () => onNavigateView("schemas"),
    }));

    const combined = [...docResults, ...navResults, ...schemaResults];
    if (!q) return combined.slice(0, 10);
    return combined
      .filter(
        (item) =>
          item.title.toLowerCase().includes(q) || item.subtitle.toLowerCase().includes(q)
      )
      .slice(0, 12);
  }, [query, documents, schemas, isAdmin, onNavigateView, onSelectDocument]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-[#0b0f19]/75 backdrop-blur-sm flex items-start justify-center pt-[12vh] px-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl rounded-xl bg-[#131b2e] border border-white/15 shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label="Paleta de comandos"
      >
        <div className="flex items-center gap-2.5 px-4 h-12 border-b border-white/10">
          <Search className="w-4 h-4 text-[#918fa1] shrink-0" />
          <input
            type="text"
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Escape") onClose();
              if (e.key === "Enter" && items[0]) {
                items[0].action();
                onClose();
              }
            }}
            placeholder="Buscar documento por título, ID o navegar a una vista..."
            className="flex-1 bg-transparent text-[13px] text-[#dae2fd] placeholder:text-[#64748b] focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            className="text-[11px] font-mono text-[#64748b] px-1.5 py-0.5 rounded bg-white/5 border border-white/10"
          >
            ESC
          </button>
        </div>

        <div className="max-h-80 overflow-y-auto divide-y divide-white/[0.04] p-1.5">
          {items.length === 0 ? (
            <div className="py-8 text-center text-[12px] text-[#94a3b8]">
              No hay coincidencias para "{query}".
            </div>
          ) : (
            items.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  item.action();
                  onClose();
                }}
                className="w-full px-3 py-2 rounded-lg flex items-center justify-between gap-3 text-left hover:bg-[#4f46e5]/18 transition-colors group"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  {item.group === "Documents" ? (
                    <FileText className="w-4 h-4 text-[#c3c0ff] shrink-0" />
                  ) : item.group === "Schemas" ? (
                    <Braces className="w-4 h-4 text-[#34d399] shrink-0" />
                  ) : item.id === "nav-dashboard" ? (
                    <LayoutDashboard className="w-4 h-4 text-[#94a3b8] shrink-0" />
                  ) : item.id === "nav-categories" ? (
                    <FolderKanban className="w-4 h-4 text-[#94a3b8] shrink-0" />
                  ) : item.id === "nav-pipelines" ? (
                    <Workflow className="w-4 h-4 text-[#94a3b8] shrink-0" />
                  ) : item.id === "nav-synthesis" ? (
                    <Sparkles className="w-4 h-4 text-[#94a3b8] shrink-0" />
                  ) : item.id === "nav-profile" ? (
                    <User className="w-4 h-4 text-[#94a3b8] shrink-0" />
                  ) : item.id === "nav-admin" ? (
                    <Shield className="w-4 h-4 text-[#94a3b8] shrink-0" />
                  ) : (
                    <Layers className="w-4 h-4 text-[#94a3b8] shrink-0" />
                  )}

                  <div className="min-w-0">
                    <div className="text-[13px] font-medium text-[#dae2fd] truncate">
                      {item.title}
                    </div>
                    <div className="text-[11px] text-[#94a3b8] truncate">{item.subtitle}</div>
                  </div>
                </div>

                <ArrowRight className="w-3.5 h-3.5 text-[#64748b] opacity-0 group-hover:opacity-100 shrink-0" />
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
