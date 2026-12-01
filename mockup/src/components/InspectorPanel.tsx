import { useEffect, useState } from "react";
import {
  AlertTriangle,
  Check,
  Copy,
  Download,
  Edit3,
  FileText,
  Loader2,
  RefreshCw,
  Send,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import { aiApi, ApiCategory, ApiSummary } from "../services/api";
import { EnterpriseDocument } from "../types/documind";
import { formatBytes, formatDateTime } from "../utils/formatters";
import { StatusIndicator } from "./StatusIndicator";

interface InspectorPanelProps {
  document: EnterpriseDocument | null;
  categories: ApiCategory[];
  width: number;
  onResizeWidth: (newWidth: number) => void;
  onClose: () => void;
  onUpdateDocumentMeta: (
    docId: string,
    payload: { titulo: string; descripcion: string; categoria_id: number | null }
  ) => Promise<void>;
  onRefreshDocumentText: (doc: EnterpriseDocument) => Promise<void>;
  onDownloadDocument: (doc: EnterpriseDocument) => Promise<void>;
  onAskQuestion: (doc: EnterpriseDocument, question: string) => Promise<void>;
  onRequestDeleteDocument: (doc: EnterpriseDocument) => void;
  onNotify: (type: "success" | "error", msg: string) => void;
  onSummaryGenerated?: () => void;
  isExtracting: boolean;
}

type InspectorTab = "detail" | "ai" | "json";

export function InspectorPanel({
  document,
  categories,
  width,
  onResizeWidth,
  onClose,
  onUpdateDocumentMeta,
  onRefreshDocumentText,
  onDownloadDocument,
  onAskQuestion,
  onRequestDeleteDocument,
  onNotify,
  onSummaryGenerated,
  isExtracting,
}: InspectorPanelProps) {
  const [activeTab, setActiveTab] = useState<InspectorTab>("detail");
  const [copiedJson, setCopiedJson] = useState(false);

  const [editingMeta, setEditingMeta] = useState(false);
  const [draftTitle, setDraftTitle] = useState("");
  const [draftDesc, setDraftDesc] = useState("");
  const [draftCatId, setDraftCatId] = useState<string>("");
  const [savingMeta, setSavingMeta] = useState(false);

  const [summaries, setSummaries] = useState<ApiSummary[]>([]);
  const [loadingSummaries, setLoadingSummaries] = useState(false);
  const [generatingSummary, setGeneratingSummary] = useState(false);
  const [customPrompt, setCustomPrompt] = useState("");

  const [questionInput, setQuestionInput] = useState("");
  const [askingAi, setAskingAi] = useState(false);
  const [qaError, setQaError] = useState<string | null>(null);
  const [downloading, setDownloading] = useState(false);

  useEffect(() => {
    setEditingMeta(false);
    setQaError(null);
    if (!document?.backendId) {
      setSummaries([]);
      return;
    }
    setLoadingSummaries(true);
    aiApi
      .getSummaries(document.backendId)
      .then((list) => setSummaries(list))
      .catch(() => setSummaries([]))
      .finally(() => setLoadingSummaries(false));
  }, [document?.backendId, document?.id]);

  if (!document) {
    return (
      <aside
        style={{ width }}
        className="hidden lg:flex h-full bg-[#0f172a] border-l border-white/8 items-center justify-center p-6 text-center shrink-0"
      >
        <div className="max-w-xs space-y-2.5">
          <div className="text-[16px] font-semibold text-[#dae2fd]">Ningún Documento Seleccionado</div>
          <p className="text-[13.5px] text-[#94a3b8] leading-relaxed">
            Selecciona cualquier documento de la lista para ver sus metadatos, texto extraído con PyMuPDF, descargar el PDF o consultar a Gemini AI.
          </p>
        </div>
      </aside>
    );
  }

  const handleStartDrag = (e: React.MouseEvent) => {
    e.preventDefault();
    const startX = e.clientX;
    const startWidth = width;
    const onMove = (moveEvent: MouseEvent) => {
      const delta = startX - moveEvent.clientX;
      onResizeWidth(Math.min(680, Math.max(380, startWidth + delta)));
    };
    const onUp = () => {
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mouseup", onUp);
    };
    window.addEventListener("mousemove", onMove);
    window.addEventListener("mouseup", onUp);
  };

  const startEditMeta = () => {
    setDraftTitle(document.title);
    setDraftDesc(document.description || "");
    setDraftCatId(document.categoriaId ? String(document.categoriaId) : "");
    setEditingMeta(true);
  };

  const handleSaveMeta = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!draftTitle.trim() || savingMeta) return;
    setSavingMeta(true);
    try {
      await onUpdateDocumentMeta(document.id, {
        titulo: draftTitle.trim(),
        descripcion: draftDesc.trim(),
        categoria_id: draftCatId ? Number(draftCatId) : null,
      });
      setEditingMeta(false);
    } finally {
      setSavingMeta(false);
    }
  };

  const handleGenerateSummary = async () => {
    if (!document.backendId || generatingSummary) return;
    setGeneratingSummary(true);
    try {
      const created = await aiApi.summarize(document.backendId, customPrompt || undefined);
      setSummaries((prev) => [created, ...prev]);
      setCustomPrompt("");
      onSummaryGenerated?.();
      onNotify("success", `Resumen guardado en PostgreSQL (${created.modelo_ia}).`);
    } catch (err: unknown) {
      onNotify(
        "error",
        err instanceof Error ? err.message : "No se pudo generar el resumen del documento."
      );
    } finally {
      setGeneratingSummary(false);
    }
  };

  const handleAskSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!questionInput.trim() || askingAi) return;
    const q = questionInput.trim();
    setQaError(null);
    setAskingAi(true);
    try {
      await onAskQuestion(document, q);
      setQuestionInput("");
    } catch (err: unknown) {
      setQaError(err instanceof Error ? err.message : "Error al consultar la IA.");
    } finally {
      setAskingAi(false);
    }
  };

  const handleDownloadClick = async () => {
    if (downloading) return;
    setDownloading(true);
    try {
      await onDownloadDocument(document);
    } finally {
      setDownloading(false);
    }
  };

  const jsonPayload = {
    id: document.backendId || document.id,
    titulo: document.title,
    archivo_original: document.fileName,
    extension: document.extension || ".pdf",
    tipo_mime: document.mimeType || "application/pdf",
    tamano_bytes: document.sizeBytes || 0,
    categoria: document.categoriaNombre || null,
    fecha_subida: document.fechaSubida || document.ingestedAt,
    tiene_texto_extraido: Boolean(document.hasExtractableText),
    resumenes_guardados: summaries.length,
  };

  const handleCopyJson = () => {
    navigator.clipboard?.writeText(JSON.stringify(jsonPayload, null, 2));
    setCopiedJson(true);
    setTimeout(() => setCopiedJson(false), 1800);
  };

  return (
    <aside
      style={{ width }}
      className="fixed inset-y-0 right-0 z-40 w-full sm:w-[440px] lg:static lg:z-auto h-full bg-[#0f172a] border-l border-white/8 flex flex-col shrink-0 lg:min-w-[380px] lg:max-w-[680px] shadow-2xl lg:shadow-none"
    >
      {/* Desktop Resize Handle */}
      <div
        onMouseDown={handleStartDrag}
        role="separator"
        aria-orientation="vertical"
        aria-label="Redimensionar panel de detalle"
        className="hidden lg:block absolute left-0 top-0 bottom-0 w-1.5 cursor-col-resize hover:bg-[#4f46e5]/60 transition-colors z-30"
      />

      {/* Inspector Header */}
      <div className="px-5 py-4 border-b border-white/8 bg-[#131b2e] space-y-3 shrink-0">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-[12.5px] font-mono tabular-nums text-[#94a3b8]">
              <span className="text-[#c3c0ff] font-semibold">{document.id}</span>
              <span aria-hidden="true">·</span>
              <span>{formatBytes(document.sizeBytes || 0)}</span>
              <span aria-hidden="true">·</span>
              <span className="uppercase">{document.extension || ".pdf"}</span>
            </div>
            <h2 className="text-[17px] font-semibold text-[#dae2fd] truncate mt-1">
              {document.title}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar panel de detalle"
            className="w-8 h-8 rounded-lg flex items-center justify-center text-[#94a3b8] hover:text-white hover:bg-white/5 shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex items-center justify-between gap-2.5 flex-wrap">
          <div className="flex items-center gap-2">
            <StatusIndicator status={document.hasExtractableText ? "validated" : "warning"} />
            <span className="text-[12.5px] px-2.5 py-1 rounded-md bg-white/5 border border-white/10 text-[#c7c4d8] truncate max-w-[180px]">
              {document.categoriaNombre || "Sin categoría"}
            </span>
          </div>

          <div className="flex items-center gap-2">
            {document.backendId && (
              <button
                type="button"
                onClick={handleDownloadClick}
                disabled={downloading}
                className="h-9 px-3 rounded-lg border border-white/12 text-[13px] font-medium text-sky-400 hover:text-white hover:bg-sky-500/15 flex items-center gap-1.5 transition-colors whitespace-nowrap disabled:opacity-50"
                title="Descargar archivo PDF protegido"
              >
                {downloading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
                <span>Descargar</span>
              </button>
            )}

            <button
              type="button"
              onClick={startEditMeta}
              className="h-9 px-3 rounded-lg border border-white/12 text-[13px] font-medium text-[#c7c4d8] hover:text-white hover:bg-white/5 flex items-center gap-1.5 transition-colors"
              title="Editar metadatos del documento"
            >
              <Edit3 className="w-4 h-4" />
              <span>Editar</span>
            </button>

            <button
              type="button"
              onClick={() => onRequestDeleteDocument(document)}
              className="h-9 w-9 rounded-lg border border-rose-500/30 text-rose-400 hover:bg-rose-500/20 flex items-center justify-center transition-colors shrink-0"
              title="Eliminar documento de forma permanente"
            >
              <Trash2 className="w-[18px] h-[18px]" />
            </button>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="px-5 border-b border-white/8 bg-[#0f172a] flex items-center gap-5 shrink-0 overflow-x-auto">
        {(
          [
            { id: "detail", label: "Detalle y Texto PDF" },
            { id: "ai", label: `Resúmenes IA y Preguntas (${summaries.length})` },
            { id: "json", label: "Metadatos JSON" },
          ] as const
        ).map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`h-11 text-[13.5px] font-medium border-b-2 transition-colors whitespace-nowrap ${
                active
                  ? "border-[#4f46e5] text-[#dae2fd]"
                  : "border-transparent text-[#94a3b8] hover:text-[#dae2fd]"
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Tab Body */}
      <div className="flex-1 flex flex-col min-h-0 overflow-y-auto p-5 gap-4">
        {activeTab === "detail" && (
          <>
            {editingMeta ? (
              <form
                onSubmit={handleSaveMeta}
                className="p-4 rounded-xl bg-[#131b2e] border border-[#4f46e5]/40 space-y-3.5 shrink-0"
              >
                <div className="text-[13.5px] font-semibold text-[#dae2fd]">
                  Editar Metadatos en PostgreSQL
                </div>
                <div>
                  <label className="block text-[12px] font-medium text-[#94a3b8] mb-1.5">Título</label>
                  <input
                    type="text"
                    required
                    value={draftTitle}
                    onChange={(e) => setDraftTitle(e.target.value)}
                    className="w-full h-10 px-3 rounded-lg bg-[#0b0f19] border border-white/12 text-[13.5px] text-[#dae2fd] focus:outline-none focus:border-[#4f46e5]"
                  />
                </div>
                <div>
                  <label className="block text-[12px] font-medium text-[#94a3b8] mb-1.5">Categoría</label>
                  <select
                    value={draftCatId}
                    onChange={(e) => setDraftCatId(e.target.value)}
                    className="w-full h-10 px-3 rounded-lg bg-[#0b0f19] border border-white/12 text-[13.5px] text-[#dae2fd] focus:outline-none focus:border-[#4f46e5]"
                  >
                    <option value="">Sin categoría</option>
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.nombre}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[12px] font-medium text-[#94a3b8] mb-1.5">Descripción</label>
                  <textarea
                    rows={2}
                    value={draftDesc}
                    onChange={(e) => setDraftDesc(e.target.value)}
                    className="w-full p-2.5 rounded-lg bg-[#0b0f19] border border-white/12 text-[13px] text-[#dae2fd] focus:outline-none focus:border-[#4f46e5]"
                  />
                </div>
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    disabled={savingMeta}
                    onClick={() => setEditingMeta(false)}
                    className="h-9 px-3.5 rounded-lg border border-white/12 text-[13px] text-[#94a3b8] hover:text-white"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    disabled={savingMeta}
                    className="h-9 px-4 rounded-lg bg-[#4f46e5] text-white text-[13px] font-medium flex items-center gap-1.5 disabled:opacity-50"
                  >
                    {savingMeta && <Loader2 className="w-4 h-4 animate-spin" />}
                    <span>Guardar</span>
                  </button>
                </div>
              </form>
            ) : (
              <div className="rounded-xl border border-white/8 bg-[#131b2e] divide-y divide-white/[0.06] text-[13.5px] shrink-0">
                <div className="px-4 py-3 flex justify-between items-center gap-3">
                  <span className="text-[#94a3b8]">Archivo original</span>
                  <span className="font-mono text-[#dae2fd] truncate max-w-[240px]">{document.fileName}</span>
                </div>
                <div className="px-4 py-3 flex justify-between items-center gap-3">
                  <span className="text-[#94a3b8]">Tipo MIME / Extensión</span>
                  <span className="font-mono text-[#c7c4d8]">{document.mimeType || "application/pdf"}</span>
                </div>
                <div className="px-4 py-3 flex justify-between items-center gap-3">
                  <span className="text-[#94a3b8]">Tamaño físico</span>
                  <span className="font-mono text-[#dae2fd]">{formatBytes(document.sizeBytes || 0)}</span>
                </div>
                <div className="px-4 py-3 flex justify-between items-center gap-3">
                  <span className="text-[#94a3b8]">Fecha de subida</span>
                  <span className="font-mono text-[#c7c4d8]">{formatDateTime(document.fechaSubida)}</span>
                </div>
                <div className="px-4 py-3 space-y-1.5">
                  <span className="text-[#94a3b8] block text-[12.5px]">Descripción</span>
                  <p className="text-[#dae2fd] leading-relaxed">
                    {document.description || "Sin descripción registrada."}
                  </p>
                </div>
              </div>
            )}

            {/* Extracted Text Section (Expands vertically to fill remaining height) */}
            <div className="flex-1 flex flex-col min-h-[220px] gap-2.5">
              <div className="flex items-center justify-between gap-2 shrink-0">
                <h3 className="text-[13.5px] font-semibold text-[#dae2fd] flex items-center gap-2">
                  <FileText className="w-[18px] h-[18px] text-[#c3c0ff]" />
                  <span>Texto Extraído (PyMuPDF)</span>
                </h3>
                {document.backendId && (
                  <button
                    type="button"
                    disabled={isExtracting}
                    onClick={() => onRefreshDocumentText(document)}
                    className="h-9 px-3 rounded-lg border border-white/12 text-[12.5px] text-[#c7c4d8] hover:text-white hover:bg-white/5 flex items-center gap-1.5 disabled:opacity-50"
                  >
                    {isExtracting ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <RefreshCw className="w-4 h-4" />
                    )}
                    <span>{isExtracting ? "Extrayendo..." : "Re-extraer Texto"}</span>
                  </button>
                )}
              </div>

              {document.hasExtractableText ? (
                <pre className="flex-1 p-4 rounded-xl bg-[#060e20] border border-white/10 font-mono text-[13px] leading-relaxed text-[#dae2fd] whitespace-pre-wrap overflow-y-auto min-h-[200px]">
                  {document.rawText}
                </pre>
              ) : (
                <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/25 text-[13px] text-amber-200 flex items-start gap-3">
                  <AlertTriangle className="w-5 h-5 text-[#fbbf24] shrink-0 mt-0.5" />
                  <div className="space-y-1">
                    <div className="font-semibold">PDF sin capa de texto seleccionable</div>
                    <p className="text-[12.5px] text-amber-200/80 leading-relaxed">
                      PyMuPDF no encontró texto digital incrustado (el archivo puede ser un documento escaneado como imagen). Puedes intentar re-extraer o consultar sus metadatos.
                    </p>
                  </div>
                </div>
              )}
            </div>
          </>
        )}

        {activeTab === "ai" && (
          <div className="space-y-5">
            <div className="rounded-xl bg-[#131b2e] border border-white/8 p-4 space-y-3">
              <div className="flex items-center gap-2 text-[13.5px] font-semibold text-[#dae2fd]">
                <Sparkles className="w-[18px] h-[18px] text-[#c3c0ff]" />
                <span>Generar Resumen con Gemini AI</span>
              </div>

              <input
                type="text"
                value={customPrompt}
                onChange={(e) => setCustomPrompt(e.target.value)}
                placeholder="Instrucción opcional (ej. Resume obligaciones y fechas clave)..."
                className="w-full h-10 px-3 rounded-lg bg-[#0b0f19] border border-white/10 focus:border-[#4f46e5] focus:outline-none text-[13px] text-[#dae2fd] placeholder:text-[#64748b]"
              />

              <button
                type="button"
                disabled={generatingSummary || !document.hasExtractableText}
                onClick={handleGenerateSummary}
                className="w-full h-10 px-4 rounded-lg bg-[#4f46e5] hover:bg-[#4338ca] disabled:opacity-50 text-white text-[13.5px] font-medium flex items-center justify-center gap-2 transition-colors"
              >
                {generatingSummary ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Generando resumen en el backend...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4" />
                    <span>Generar y Guardar Resumen en PostgreSQL</span>
                  </>
                )}
              </button>

              {!document.hasExtractableText && (
                <p className="text-[12.5px] text-[#fbbf24]">
                  Este documento no tiene texto extraído. Ve a "Detalle y Texto PDF" para verificar la extracción primero.
                </p>
              )}
            </div>

            <div className="space-y-2.5">
              <div className="text-[13.5px] font-semibold text-[#dae2fd]">
                Historial de Resúmenes Guardados ({summaries.length})
              </div>

              {loadingSummaries ? (
                <div className="p-4 flex items-center gap-2 text-[13px] text-[#94a3b8]">
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Consultando resúmenes en PostgreSQL...</span>
                </div>
              ) : summaries.length === 0 ? (
                <div className="p-4 rounded-xl bg-[#131b2e] border border-white/8 text-[13px] text-[#94a3b8]">
                  No hay resúmenes guardados todavía para este documento. Genera el primero arriba.
                </div>
              ) : (
                <div className="space-y-3">
                  {summaries.map((s) => (
                    <div
                      key={s.id}
                      className="p-4 rounded-xl bg-[#131b2e] border border-white/8 space-y-2.5"
                    >
                      <div className="flex items-center justify-between gap-2 text-[11.5px] font-mono text-[#94a3b8]">
                        <span className="px-2 py-0.5 rounded bg-[#4f46e5]/18 text-[#c3c0ff]">
                          {s.modelo_ia}
                        </span>
                        <span>{formatDateTime(s.fecha_generacion)}</span>
                      </div>
                      <p className="text-[13.5px] leading-relaxed text-[#dae2fd] whitespace-pre-wrap">
                        {s.resumen}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="pt-4 border-t border-white/8 space-y-3">
              <div className="text-[13.5px] font-semibold text-[#dae2fd]">
                Preguntas sobre el Documento (Gemini)
              </div>

              <form onSubmit={handleAskSubmit} className="flex items-center gap-2">
                <input
                  type="text"
                  disabled={askingAi}
                  value={questionInput}
                  onChange={(e) => setQuestionInput(e.target.value)}
                  placeholder="Pregunta sobre fechas, cláusulas, montos..."
                  className="flex-1 h-10 px-3 rounded-lg bg-[#0b0f19] border border-white/10 focus:border-[#4f46e5] focus:outline-none text-[13px] text-[#dae2fd] placeholder:text-[#64748b]"
                />
                <button
                  type="submit"
                  disabled={askingAi || !questionInput.trim()}
                  className="h-10 px-4 rounded-lg bg-[#4f46e5] hover:bg-[#4338ca] disabled:opacity-50 text-white text-[13px] font-medium flex items-center gap-1.5 shrink-0 transition-colors"
                >
                  {askingAi ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                  <span>Preguntar</span>
                </button>
              </form>

              {qaError && (
                <div className="p-3 rounded-lg bg-rose-500/15 border border-rose-500/30 text-[12.5px] text-[#ffb4ab]">
                  {qaError}
                </div>
              )}

              {document.qaHistory && document.qaHistory.length > 0 && (
                <div className="space-y-2.5 pt-1">
                  {document.qaHistory.map((item, idx) => (
                    <div
                      key={idx}
                      className="p-3.5 rounded-xl bg-[#131b2e] border border-white/8 space-y-1.5"
                    >
                      <div className="flex items-center justify-between gap-2 text-[12px] text-[#94a3b8]">
                        <span className="font-semibold text-[#c3c0ff]">{item.question}</span>
                        <span className="font-mono text-[11px] shrink-0">{item.timestamp}</span>
                      </div>
                      <p className="text-[13px] text-[#dae2fd] leading-relaxed whitespace-pre-wrap">
                        {item.answer}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {activeTab === "json" && (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-[13px] text-[#94a3b8]">Registro en PostgreSQL</span>
              <button
                type="button"
                onClick={handleCopyJson}
                className="h-9 px-3 rounded-lg border border-white/12 text-[12.5px] text-[#c7c4d8] hover:text-white hover:bg-white/5 flex items-center gap-1.5 transition-colors"
              >
                {copiedJson ? <Check className="w-4 h-4 text-[#34d399]" /> : <Copy className="w-4 h-4" />}
                <span>{copiedJson ? "Copiado" : "Copiar JSON"}</span>
              </button>
            </div>
            <pre className="p-4 rounded-xl bg-[#060e20] border border-white/8 font-mono text-[12.5px] leading-relaxed text-[#c3c0ff] overflow-x-auto">
              {JSON.stringify(jsonPayload, null, 2)}
            </pre>
          </div>
        )}
      </div>
    </aside>
  );
}
