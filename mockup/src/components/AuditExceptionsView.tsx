import { useState } from "react";
import { AlertTriangle, Check, CheckCircle2, RefreshCw, ShieldAlert } from "lucide-react";
import { EnterpriseDocument } from "../types/documind";
import { StatusIndicator } from "./StatusIndicator";

interface AuditExceptionsViewProps {
  documents: EnterpriseDocument[];
  onSelectDocForInspector: (doc: EnterpriseDocument) => void;
  onUpdateField: (docId: string, fieldKey: string, newValue: string) => void;
  onApproveDocument: (docId: string) => void;
  onReExtractDocument: (doc: EnterpriseDocument) => Promise<void>;
}

export function AuditExceptionsView({
  documents,
  onSelectDocForInspector,
  onUpdateField,
  onApproveDocument,
  onReExtractDocument,
}: AuditExceptionsViewProps) {
  const exceptionDocs = documents.filter(
    (d) => d.status === "warning" || d.status === "failed"
  );
  const [draftValues, setDraftValues] = useState<Record<string, string>>({});
  const [reExtractingId, setReExtractingId] = useState<string | null>(null);

  const handleVerifyField = (docId: string, fieldKey: string, fallbackValue: string) => {
    const compositeKey = `${docId}:${fieldKey}`;
    const value = (draftValues[compositeKey] ?? fallbackValue).trim();
    if (value) {
      onUpdateField(docId, fieldKey, value);
    }
  };

  return (
    <div className="flex-1 overflow-y-auto p-5 sm:p-7 bg-[#0f172a]">
      <div className="max-w-6xl mx-auto space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-white/8 pb-5">
          <div>
            <h2 className="text-[22px] font-bold text-[#dae2fd] tracking-tight">
              Auditoría y Gestión de Excepciones OCR
            </h2>
            <p className="text-[14px] text-[#94a3b8] mt-1">
              Verifica documentos sin texto extraíble o con baja confianza y ejecuta re-extracciones con PyMuPDF.
            </p>
          </div>
          <div className="font-mono tabular-nums text-[13.5px] font-semibold text-[#fbbf24]">
            {exceptionDocs.length} pendientes de revisión
          </div>
        </div>

        {exceptionDocs.length === 0 ? (
          <div className="rounded-xl border border-emerald-500/25 bg-emerald-500/8 p-10 text-center space-y-2.5">
            <CheckCircle2 className="w-9 h-9 text-[#34d399] mx-auto" />
            <div className="text-[16px] font-semibold text-[#dae2fd]">
              Todas las Excepciones han sido Resueltas
            </div>
            <p className="text-[13.5px] text-[#94a3b8] max-w-md mx-auto">
              Todos los documentos indexados cuentan actualmente con texto extraído y verificación completa.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {exceptionDocs.map((doc) => {
              const flaggedFields = doc.fields.filter((f) => f.status === "warning");
              return (
                <div
                  key={doc.id}
                  className="rounded-xl border border-white/10 bg-[#131b2e] overflow-hidden"
                >
                  {/* Exception Card Header */}
                  <div className="px-5 py-3.5 border-b border-white/8 bg-[#171f33] flex items-center justify-between gap-3 flex-wrap">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 text-[12.5px] font-mono tabular-nums text-[#94a3b8]">
                        <span className="text-[#c3c0ff] font-semibold">{doc.id}</span>
                        <span aria-hidden="true">·</span>
                        <span>{doc.categoriaNombre || doc.schemaName}</span>
                        <span aria-hidden="true">·</span>
                        <span>Precisión {doc.confidence.toFixed(1)}%</span>
                      </div>
                      <h3 className="text-[16px] font-semibold text-[#dae2fd] mt-0.5">
                        {doc.title}
                      </h3>
                    </div>

                    <div className="flex items-center gap-2.5 shrink-0 flex-wrap">
                      <StatusIndicator status={doc.status} />
                      <button
                        type="button"
                        onClick={() => onSelectDocForInspector(doc)}
                        className="h-9 px-3.5 rounded-lg border border-white/12 text-[13px] font-medium text-[#c7c4d8] hover:text-white hover:bg-white/5 transition-colors"
                      >
                        Abrir Visor
                      </button>
                      <button
                        type="button"
                        disabled={reExtractingId === doc.id}
                        onClick={async () => {
                          setReExtractingId(doc.id);
                          try {
                            await onReExtractDocument(doc);
                          } finally {
                            setReExtractingId(null);
                          }
                        }}
                        className="h-9 px-3.5 rounded-lg border border-white/12 text-[13px] font-medium text-[#c7c4d8] hover:text-white hover:bg-white/5 flex items-center gap-1.5"
                      >
                        <RefreshCw
                          className={`w-4 h-4 ${reExtractingId === doc.id ? "animate-spin" : ""}`}
                        />
                        <span>Re-extraer</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onApproveDocument(doc.id)}
                        className="h-9 px-3.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[13px] font-medium flex items-center gap-1.5"
                      >
                        <Check className="w-4 h-4" />
                        <span>Aprobar</span>
                      </button>
                    </div>
                  </div>

                  {/* Risk Explanations */}
                  {doc.riskFlags.length > 0 && (
                    <div className="px-5 py-3 border-b border-white/8 bg-[#0b0f19]/60 space-y-2">
                      {doc.riskFlags.map((flag, i) => (
                        <div
                          key={i}
                          className="flex items-start gap-2.5 text-[13px] text-[#c7c4d8]"
                        >
                          {flag.severity === "high" ? (
                            <ShieldAlert className="w-4 h-4 text-[#f87171] mt-0.5 shrink-0" />
                          ) : (
                            <AlertTriangle className="w-4 h-4 text-[#fbbf24] mt-0.5 shrink-0" />
                          )}
                          <span>
                            <strong className="text-[#dae2fd] font-medium">{flag.clause}:</strong>{" "}
                            {flag.explanation}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Inline Field Verification Rows */}
                  <div className="divide-y divide-white/[0.06]">
                    {(flaggedFields.length > 0 ? flaggedFields : doc.fields.slice(0, 3)).map(
                      (field) => {
                        const compositeKey = `${doc.id}:${field.key}`;
                        const val = draftValues[compositeKey] ?? field.value;
                        return (
                          <div
                            key={field.key}
                            className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                          >
                            <div className="min-w-0 sm:w-64">
                              <div className="text-[13.5px] font-semibold text-[#dae2fd]">
                                {field.label}
                              </div>
                              <div className="text-[12px] font-mono tabular-nums text-[#fbbf24] mt-0.5">
                                {field.key} · {field.confidence.toFixed(1)}% confianza
                              </div>
                            </div>

                            <div className="flex-1 flex items-center gap-2.5">
                              <input
                                type="text"
                                value={val}
                                onChange={(e) =>
                                  setDraftValues((prev) => ({
                                    ...prev,
                                    [compositeKey]: e.target.value,
                                  }))
                                }
                                className="flex-1 h-10 px-3 rounded-lg bg-[#0b0f19] border border-white/12 focus:border-[#4f46e5] focus:outline-none font-mono text-[13px] text-[#dae2fd]"
                              />
                              <button
                                type="button"
                                onClick={() => handleVerifyField(doc.id, field.key, field.value)}
                                className="h-10 px-4 rounded-lg bg-[#4f46e5] hover:bg-[#4338ca] text-white text-[13px] font-medium whitespace-nowrap"
                              >
                                Verificar Valor
                              </button>
                            </div>
                          </div>
                        );
                      }
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
