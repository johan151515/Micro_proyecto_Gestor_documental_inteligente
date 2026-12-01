import { useEffect, useState } from "react";
import { AlertTriangle, Check, CheckCircle2, FileText, Loader2, Sparkles } from "lucide-react";
import { EnterpriseDocument, SynthesisReport } from "../types/documind";
import { StatusIndicator } from "./StatusIndicator";

interface SynthesisViewProps {
  documents: EnterpriseDocument[];
  onSynthesize: (
    selectedDocs: EnterpriseDocument[],
    mode: string,
    customPrompt?: string
  ) => Promise<SynthesisReport>;
}

export function SynthesisView({ documents, onSynthesize }: SynthesisViewProps) {
  const [selectedIds, setSelectedIds] = useState<Set<string>>(() => new Set());
  const [mode, setMode] = useState<"executive" | "discrepancy" | "financial">("executive");
  const [customPrompt, setCustomPrompt] = useState("");
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [report, setReport] = useState<SynthesisReport | null>(null);

  useEffect(() => {
    setSelectedIds((prev) => {
      if (prev.size > 0) return prev;
      return new Set(documents.slice(0, 3).map((d) => d.id));
    });
  }, [documents]);

  const toggleDoc = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading) return;
    const chosen = documents.filter((d) => selectedIds.has(d.id));
    if (chosen.length === 0) {
      setErrorMsg("Selecciona al menos un documento de PostgreSQL para analizar.");
      return;
    }

    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await onSynthesize(chosen, mode, customPrompt);
      setReport(res);
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : "No se pudo generar la síntesis con IA.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex-1 overflow-y-auto p-5 sm:p-7 bg-[#0f172a]">
      <div className="max-w-7xl mx-auto space-y-6">
        <div className="border-b border-white/8 pb-5">
          <h2 className="text-[22px] font-bold text-[#dae2fd] tracking-tight">
            Síntesis Narrativa Multi-Documento con Gemini
          </h2>
          <p className="text-[14px] text-[#94a3b8] mt-1">
            Selecciona documentos reales almacenados en PostgreSQL para generar informes ejecutivos, comparativas de cláusulas o consolidados.
          </p>
        </div>

        {documents.length === 0 ? (
          <div className="rounded-xl border border-white/8 bg-[#131b2e] p-10 text-center space-y-2">
            <FileText className="w-8 h-8 text-[#64748b] mx-auto" />
            <div className="text-[14px] font-semibold text-[#dae2fd]">
              No hay documentos disponibles para analizar
            </div>
            <p className="text-[12px] text-[#94a3b8]">
              Sube uno o más documentos PDF primero para poder generar síntesis cruzadas con IA.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            {/* Document Selector Column */}
            <div className="lg:col-span-5 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-[12px] font-semibold text-[#dae2fd]">
                  Documentos Seleccionados ({selectedIds.size})
                </span>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setSelectedIds(new Set(documents.map((d) => d.id)))}
                    className="text-[11px] text-[#c3c0ff] hover:underline"
                  >
                    Seleccionar Todos
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedIds(new Set())}
                    className="text-[11px] text-[#94a3b8] hover:underline"
                  >
                    Limpiar
                  </button>
                </div>
              </div>

              <div className="rounded-xl border border-white/8 bg-[#131b2e] divide-y divide-white/[0.06] max-h-[460px] overflow-y-auto">
                {documents.map((doc) => {
                  const checked = selectedIds.has(doc.id);
                  return (
                    <label
                      key={doc.id}
                      className={`flex items-start gap-3 p-3 cursor-pointer transition-colors ${
                        checked ? "bg-[#4f46e5]/10" : "hover:bg-white/[0.02]"
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleDoc(doc.id)}
                        className="mt-1 w-3.5 h-3.5 rounded-xs accent-[#4f46e5] cursor-pointer shrink-0"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[13px] font-medium text-[#dae2fd] truncate">
                            {doc.title}
                          </span>
                          <StatusIndicator status={doc.hasExtractableText ? "validated" : "warning"} compact />
                        </div>
                        <div className="mt-1 text-[11px] font-mono tabular-nums text-[#64748b] flex items-center gap-2 truncate">
                          <span>{doc.id}</span>
                          <span aria-hidden="true">·</span>
                          <span>{doc.categoriaNombre || "Sin categoría"}</span>
                        </div>
                      </div>
                    </label>
                  );
                })}
              </div>
            </div>

            {/* Synthesis Controls & Output */}
            <div className="lg:col-span-7 space-y-4">
              <form
                onSubmit={handleGenerate}
                className="rounded-xl border border-white/8 bg-[#131b2e] p-4 space-y-3"
              >
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <span className="text-[12px] font-semibold text-[#dae2fd]">Enfoque del Análisis</span>
                  <div className="flex items-center p-0.5 rounded bg-[#0b0f19] border border-white/8 flex-wrap">
                    {(
                      [
                        { id: "executive", label: "Resumen Ejecutivo" },
                        { id: "discrepancy", label: "Auditoría de Riesgos" },
                        { id: "financial", label: "Consolidado" },
                      ] as const
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setMode(opt.id)}
                        className={`h-6 px-2.5 rounded-xs text-[11px] font-medium transition-colors whitespace-nowrap ${
                          mode === opt.id
                            ? "bg-[#1e293b] text-[#dae2fd]"
                            : "text-[#94a3b8] hover:text-white"
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                <textarea
                  rows={2}
                  value={customPrompt}
                  onChange={(e) => setCustomPrompt(e.target.value)}
                  placeholder="Instrucción adicional opcional para Gemini (ej. Identifica fechas de vencimiento y montos clave)..."
                  className="w-full p-2.5 rounded bg-[#0b0f19] border border-white/10 focus:border-[#4f46e5] focus:outline-none text-[12px] text-[#dae2fd] placeholder:text-[#64748b]"
                />

                {errorMsg && (
                  <div className="p-2.5 rounded bg-rose-500/15 border border-rose-500/30 text-[12px] text-[#ffb4ab]">
                    {errorMsg}
                  </div>
                )}

                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <span className="text-[11px] text-[#64748b]">
                    Basado exclusivamente en el texto extraído de PostgreSQL
                  </span>
                    <button
                      type="submit"
                      disabled={loading || selectedIds.size === 0}
                      className="h-10 px-5 rounded-lg bg-[#4f46e5] hover:bg-[#4338ca] disabled:opacity-50 text-white text-[13.5px] font-medium flex items-center gap-2 shadow-sm transition-colors"
                    >
                      {loading ? (
                        <Loader2 className="w-[18px] h-[18px] animate-spin" />
                      ) : (
                        <Sparkles className="w-[18px] h-[18px]" />
                      )}
                      <span>{loading ? "Analizando con IA..." : "Generar Síntesis"}</span>
                    </button>
                </div>
              </form>

              {report ? (
                <div className="rounded-xl border border-white/10 bg-[#131b2e] p-5 space-y-4">
                  <div className="flex items-start justify-between gap-4 border-b border-white/8 pb-3">
                    <div>
                      <div className="text-[11px] font-mono text-[#c3c0ff]">
                        Informe de Síntesis · {report.documentIds.length} Documento(s)
                      </div>
                      <h3 className="text-[17px] font-semibold text-[#dae2fd] mt-0.5">
                        {report.headline}
                      </h3>
                    </div>
                    <span className="font-mono text-[11px] text-[#64748b] shrink-0">
                      {report.generatedAt}
                    </span>
                  </div>

                  <p className="text-[13px] leading-relaxed text-[#c7c4d8] whitespace-pre-wrap">
                    {report.executiveBrief}
                  </p>

                  {report.keyFindings.length > 0 && (
                    <div className="space-y-2">
                      <div className="text-[12px] font-semibold text-[#dae2fd]">
                        Hallazgos y Referencias Cruzadas
                      </div>
                      <div className="space-y-2">
                        {report.keyFindings.map((finding, idx) => (
                          <div
                            key={idx}
                            className="p-3 rounded bg-[#0b0f19] border border-white/8 space-y-1"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-[13px] font-medium text-[#dae2fd] flex items-center gap-1.5">
                                {finding.severity === "high" || finding.severity === "medium" ? (
                                  <AlertTriangle className="w-3.5 h-3.5 text-[#fbbf24] shrink-0" />
                                ) : (
                                  <CheckCircle2 className="w-3.5 h-3.5 text-[#34d399] shrink-0" />
                                )}
                                <span>{finding.title}</span>
                              </span>
                            </div>
                            <p className="text-[12px] text-[#c7c4d8] leading-relaxed">
                              {finding.detail}
                            </p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {report.recommendedActions.length > 0 && (
                    <div className="pt-2 border-t border-white/8 space-y-1.5">
                      <div className="text-[12px] font-semibold text-[#dae2fd]">
                        Acciones Recomendadas
                      </div>
                      <ul className="space-y-1">
                        {report.recommendedActions.map((act, idx) => (
                          <li key={idx} className="flex items-start gap-2 text-[12px] text-[#c7c4d8]">
                            <Check className="w-3.5 h-3.5 text-[#34d399] shrink-0 mt-0.5" />
                            <span>{act}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              ) : (
                <div className="rounded-xl border border-dashed border-white/10 bg-[#131b2e]/40 p-10 text-center space-y-2">
                  <Sparkles className="w-6 h-6 text-[#c3c0ff] mx-auto opacity-80" />
                  <div className="text-[14px] font-medium text-[#dae2fd]">
                    Listo para Sintetizar
                  </div>
                  <p className="text-[12px] text-[#94a3b8] max-w-sm mx-auto">
                    Marca los documentos de la izquierda y pulsa "Generar Síntesis" para que el backend ejecute el análisis con Gemini.
                  </p>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
