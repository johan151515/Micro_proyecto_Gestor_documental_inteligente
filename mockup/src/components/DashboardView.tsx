import {
  ArrowRight,
  FilePlus2,
  FileText,
  FolderKanban,
  HardDrive,
  Loader2,
  Shield,
  Sparkles,
  User as UserIcon,
} from "lucide-react";
import { ApiUser } from "../services/apiClient";
import { ApiCategory } from "../services/categoryService";
import { ApiSummary } from "../services/aiService";
import { EnterpriseDocument, WorkspaceView } from "../types/documind";
import { formatBytes, formatDateTime } from "../utils/formatters";

interface DashboardViewProps {
  currentUser: ApiUser;
  documents: EnterpriseDocument[];
  categories: ApiCategory[];
  recentSummaries: ApiSummary[];
  loadingData: boolean;
  onNavigateView: (view: WorkspaceView) => void;
  onSelectDocument: (doc: EnterpriseDocument) => void;
  onOpenIngestModal: () => void;
}

export function DashboardView({
  currentUser,
  documents,
  categories,
  recentSummaries,
  loadingData,
  onNavigateView,
  onSelectDocument,
  onOpenIngestModal,
}: DashboardViewProps) {
  const totalBytes = documents.reduce((acc, d) => acc + (d.sizeBytes || 0), 0);
  const withExtractedText = documents.filter((d) => d.hasExtractableText).length;
  const recentDocs = documents.slice(0, 5);

  return (
    <div className="flex-1 overflow-y-auto p-5 sm:p-7 bg-[#0f172a]">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Welcome Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/8 pb-5">
          <div>
            <div className="text-[12px] font-mono uppercase tracking-wider text-[#c3c0ff]">
              Panel Principal · Datos en Tiempo Real
            </div>
            <h2 className="text-[22px] sm:text-[26px] font-bold text-[#dae2fd] tracking-tight mt-1">
              Bienvenido, {currentUser.nombre}
            </h2>
            <p className="text-[14px] text-[#94a3b8] mt-1">
              Resumen operativo de tus documentos, categorías y análisis con Gemini en PostgreSQL.
            </p>
          </div>

          <div className="flex items-center gap-3 flex-wrap">
            <button
              type="button"
              onClick={() => onNavigateView("registry")}
              className="h-10 px-4 rounded-lg border border-white/12 text-[13.5px] font-medium text-[#c7c4d8] hover:text-white hover:bg-white/5 transition-colors flex items-center gap-2"
            >
              <FileText className="w-[18px] h-[18px]" />
              <span>Explorar Documentos</span>
            </button>
            <button
              type="button"
              onClick={onOpenIngestModal}
              className="h-10 px-4 rounded-lg bg-[#4f46e5] hover:bg-[#4338ca] text-white text-[13.5px] font-medium flex items-center gap-2 shadow-sm transition-colors"
            >
              <FilePlus2 className="w-[18px] h-[18px]" />
              <span>Subir Documento PDF</span>
            </button>
          </div>
        </div>

        {/* Real KPI Strip */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="rounded-xl border border-white/8 bg-[#131b2e] p-5">
            <div className="flex items-center justify-between text-[12px] font-semibold text-[#94a3b8] uppercase tracking-wider">
              <span>Documentos en PostgreSQL</span>
              <FileText className="w-5 h-5 text-[#c3c0ff]" />
            </div>
            <div className="mt-3 flex items-baseline gap-2.5">
              <span className="text-[28px] leading-none font-bold font-mono tabular-nums text-[#dae2fd]">
                {loadingData ? "—" : documents.length}
              </span>
              <span className="text-[13px] text-[#34d399] font-mono">
                {withExtractedText} con texto PDF
              </span>
            </div>
          </div>

          <div className="rounded-xl border border-white/8 bg-[#131b2e] p-5">
            <div className="flex items-center justify-between text-[12px] font-semibold text-[#94a3b8] uppercase tracking-wider">
              <span>Categorías Registradas</span>
              <FolderKanban className="w-5 h-5 text-sky-400" />
            </div>
            <div className="mt-3 flex items-baseline gap-2.5">
              <span className="text-[28px] leading-none font-bold font-mono tabular-nums text-[#dae2fd]">
                {loadingData ? "—" : categories.length}
              </span>
              <span className="text-[13px] text-[#94a3b8]">taxonomías activas</span>
            </div>
          </div>

          <div className="rounded-xl border border-white/8 bg-[#131b2e] p-5">
            <div className="flex items-center justify-between text-[12px] font-semibold text-[#94a3b8] uppercase tracking-wider">
              <span>Resúmenes IA Guardados</span>
              <Sparkles className="w-5 h-5 text-amber-400" />
            </div>
            <div className="mt-3 flex items-baseline gap-2.5">
              <span className="text-[28px] leading-none font-bold font-mono tabular-nums text-[#dae2fd]">
                {loadingData ? "—" : recentSummaries.length}
              </span>
              <span className="text-[13px] text-[#94a3b8]">recientes en BD</span>
            </div>
          </div>

          <div className="rounded-xl border border-white/8 bg-[#131b2e] p-5">
            <div className="flex items-center justify-between text-[12px] font-semibold text-[#94a3b8] uppercase tracking-wider">
              <span>Almacenamiento Físico</span>
              <HardDrive className="w-5 h-5 text-emerald-400" />
            </div>
            <div className="mt-3 flex items-baseline gap-2.5">
              <span className="text-[28px] leading-none font-bold font-mono tabular-nums text-[#dae2fd]">
                {loadingData ? "—" : formatBytes(totalBytes)}
              </span>
              <span className="text-[13px] text-[#94a3b8]">custodia segura</span>
            </div>
          </div>
        </div>

        {/* Empty State or Real Content */}
        {loadingData ? (
          <div className="rounded-xl border border-white/8 bg-[#131b2e] p-10 flex items-center justify-center gap-3 text-[14px] text-[#94a3b8]">
            <Loader2 className="w-5 h-5 animate-spin text-[#c3c0ff]" />
            <span>Cargando información real desde PostgreSQL...</span>
          </div>
        ) : documents.length === 0 ? (
          <div className="rounded-xl border border-dashed border-white/15 bg-[#131b2e] p-10 text-center space-y-3">
            <div className="w-12 h-12 rounded-xl bg-[#4f46e5]/15 border border-[#4f46e5]/30 flex items-center justify-center mx-auto text-[#c3c0ff]">
              <FilePlus2 className="w-6 h-6" />
            </div>
            <h3 className="text-[17px] font-semibold text-[#dae2fd]">
              Aún no tienes documentos registrados
            </h3>
            <p className="text-[14px] text-[#94a3b8] max-w-md mx-auto">
              Sube tu primer archivo PDF para extraer su texto con PyMuPDF, clasificarlo por categoría y generar resúmenes inteligentes con Gemini.
            </p>
            <div className="pt-2">
              <button
                type="button"
                onClick={onOpenIngestModal}
                className="h-10 px-5 rounded-lg bg-[#4f46e5] hover:bg-[#4338ca] text-white text-[13.5px] font-medium inline-flex items-center gap-2 transition-colors"
              >
                <FilePlus2 className="w-[18px] h-[18px]" />
                <span>Subir Primer Documento PDF</span>
              </button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            {/* Recent Documents */}
            <div className="lg:col-span-7 rounded-xl border border-white/8 bg-[#131b2e] overflow-hidden flex flex-col">
              <div className="px-5 py-3.5 border-b border-white/8 bg-[#171f33] flex items-center justify-between">
                <h3 className="text-[14.5px] font-semibold text-[#dae2fd]">
                  Documentos Recientes
                </h3>
                <button
                  type="button"
                  onClick={() => onNavigateView("registry")}
                  className="text-[13px] text-[#c3c0ff] hover:underline flex items-center gap-1.5 font-medium"
                >
                  <span>Ver todos</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
              <div className="divide-y divide-white/[0.06]">
                {recentDocs.map((doc) => (
                  <button
                    key={doc.id}
                    type="button"
                    onClick={() => onSelectDocument(doc)}
                    className="w-full px-5 py-3.5 text-left hover:bg-white/[0.03] transition-colors flex items-center justify-between gap-4"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2.5">
                        <span className="font-mono text-[12.5px] font-semibold text-[#c3c0ff]">{doc.id}</span>
                        <span className="text-[14px] font-semibold text-[#dae2fd] truncate">
                          {doc.title}
                        </span>
                      </div>
                      <div className="text-[12.5px] text-[#94a3b8] mt-1 flex items-center gap-2 flex-wrap">
                        <span>{doc.categoriaNombre || "Sin categoría"}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono">{formatBytes(doc.sizeBytes || 0)}</span>
                        <span aria-hidden="true">·</span>
                        <span>{formatDateTime(doc.fechaSubida)}</span>
                      </div>
                    </div>
                    <span className="text-[12px] font-mono px-2.5 py-1 rounded-md bg-[#0b0f19] border border-white/10 text-[#c7c4d8] shrink-0">
                      {doc.extension || ".pdf"}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            {/* Right Column */}
            <div className="lg:col-span-5 space-y-5">
              {/* Authenticated User Card */}
              <div className="rounded-xl border border-white/8 bg-[#131b2e] p-5 space-y-4">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-lg bg-[#4f46e5]/20 border border-[#4f46e5]/40 flex items-center justify-center text-[#c3c0ff] shrink-0">
                      <UserIcon className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-[14.5px] font-semibold text-[#dae2fd] truncate">
                        {currentUser.nombre}
                      </div>
                      <div className="text-[12.5px] text-[#94a3b8] truncate">
                        {currentUser.correo}
                      </div>
                    </div>
                  </div>
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#4f46e5]/18 border border-[#4f46e5]/35 text-[11.5px] font-mono text-[#c3c0ff] shrink-0">
                    <Shield className="w-3.5 h-3.5" />
                    {currentUser.rol}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2.5 pt-1">
                  <button
                    type="button"
                    onClick={() => onNavigateView("categories")}
                    className="h-10 px-3 rounded-lg bg-[#0b0f19] border border-white/10 hover:border-[#4f46e5] text-[13px] font-medium text-[#c7c4d8] hover:text-white transition-colors"
                  >
                    Gestionar Categorías
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigateView("synthesis")}
                    className="h-10 px-3 rounded-lg bg-[#0b0f19] border border-white/10 hover:border-[#4f46e5] text-[13px] font-medium text-[#c7c4d8] hover:text-white transition-colors"
                  >
                    Síntesis con Gemini
                  </button>
                </div>
              </div>

              {/* Recent AI Summaries */}
              <div className="rounded-xl border border-white/8 bg-[#131b2e] overflow-hidden">
                <div className="px-5 py-3.5 border-b border-white/8 bg-[#171f33] flex items-center justify-between">
                  <h3 className="text-[14.5px] font-semibold text-[#dae2fd] flex items-center gap-2">
                    <Sparkles className="w-[18px] h-[18px] text-[#c3c0ff]" />
                    <span>Resúmenes Recientes (IA)</span>
                  </h3>
                </div>
                {recentSummaries.length === 0 ? (
                  <div className="p-5 text-[13.5px] text-[#94a3b8]">
                    Aún no se han generado resúmenes con IA. Selecciona un documento y pulsa "Generar Resumen IA".
                  </div>
                ) : (
                  <div className="divide-y divide-white/[0.06]">
                    {recentSummaries.slice(0, 4).map((s) => {
                      const targetDoc = documents.find((d) => d.backendId === s.documento_id);
                      return (
                        <div
                          key={s.id}
                          onClick={() => targetDoc && onSelectDocument(targetDoc)}
                          className={`p-4 space-y-1.5 ${targetDoc ? "cursor-pointer hover:bg-white/[0.03]" : ""}`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[13.5px] font-semibold text-[#dae2fd] truncate">
                              {s.documento_titulo || `Documento #${s.documento_id}`}
                            </span>
                            <span className="text-[11.5px] font-mono text-[#c3c0ff] shrink-0">
                              {s.modelo_ia}
                            </span>
                          </div>
                          <p className="text-[13px] text-[#94a3b8] line-clamp-2 leading-relaxed">
                            {s.resumen}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
