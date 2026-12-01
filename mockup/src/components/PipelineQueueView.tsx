import { useRef, useState } from "react";
import { CheckCircle2, FileText, Loader2, Play, Upload, XCircle } from "lucide-react";
import { ApiCategory, ApiDocument, documentsApi } from "../services/api";
import { PipelineJob } from "../types/documind";
import { formatBytes } from "../utils/formatters";
import { MAX_FILE_SIZE_MB, validateDocumentFile, validateName } from "../utils/validators";

interface PipelineQueueViewProps {
  categories: ApiCategory[];
  jobs: PipelineJob[];
  onAddJob: (job: PipelineJob) => void;
  onUpdateJob: (jobId: string, patch: Partial<PipelineJob>) => void;
  onUploadCompleted: (doc: ApiDocument) => void;
  onInspectDocument: (docId: string) => void;
}

const PIPELINE_STAGES = [
  { id: "ingestion", label: "01. Validación PDF" },
  { id: "ocr_layout", label: "02. Subida Segura" },
  { id: "entity_extraction", label: "03. PyMuPDF Texto" },
  { id: "schema_validation", label: "04. Registro PostgreSQL" },
  { id: "completed", label: "05. Listo para IA" },
] as const;

export function PipelineQueueView({
  categories,
  jobs,
  onAddJob,
  onUpdateJob,
  onUploadCompleted,
  onInspectDocument,
}: PipelineQueueViewProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [categoryId, setCategoryId] = useState<string>("");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [progress, setProgress] = useState(0);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleFilePicked = (file: File) => {
    setErrorMsg(null);
    const check = validateDocumentFile(file, false);
    if (!check.valid) {
      setSelectedFile(null);
      setErrorMsg(check.error || "Archivo inválido.");
      return;
    }
    setSelectedFile(file);
    if (!title.trim()) {
      setTitle(file.name.replace(/\.[^/.]+$/, "").replace(/[_-]+/g, " "));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setErrorMsg(null);

    const fileCheck = validateDocumentFile(selectedFile, false);
    if (!fileCheck.valid) {
      setErrorMsg(fileCheck.error || "Selecciona un archivo PDF o imagen válido.");
      return;
    }
    const titleCheck = validateName(title, "El título del documento");
    if (!titleCheck.valid) {
      setErrorMsg(titleCheck.error || "Título inválido.");
      return;
    }

    const jobId = `JOB-${Date.now().toString().slice(-5)}`;
    const startedMs = Date.now();
    const chosenCat = categories.find((c) => String(c.id) === categoryId);

    onAddJob({
      id: jobId,
      documentId: "",
      title: title.trim(),
      schemaName: chosenCat?.nombre || "Sin categoría",
      stage: "ocr_layout",
      progress: 25,
      startedAt: new Date().toLocaleTimeString("es-CO"),
    });

    setSubmitting(true);
    setProgress(10);
    try {
      const created = await documentsApi.upload(
        selectedFile!,
        title.trim(),
        description.trim() || undefined,
        categoryId ? Number(categoryId) : undefined,
        (pct) => {
          setProgress(pct);
          if (pct >= 80) {
            onUpdateJob(jobId, { stage: "entity_extraction", progress: 75 });
          }
        }
      );

      onUpdateJob(jobId, {
        documentId: `DOC-${created.id}`,
        stage: "completed",
        progress: 100,
        durationMs: Date.now() - startedMs,
      });

      setTitle("");
      setDescription("");
      setCategoryId("");
      setSelectedFile(null);
      setProgress(0);
      onUploadCompleted(created);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Falló la subida del documento.";
      setErrorMsg(msg);
      onUpdateJob(jobId, { stage: "failed", error: msg });
    } finally {
      setSubmitting(false);
    }
  };

  const latestJob = jobs[0];

  return (
    <div className="flex-1 overflow-y-auto p-5 sm:p-7 bg-[#0f172a]">
      <div className="max-w-7xl mx-auto space-y-6">
        <div className="border-b border-white/8 pb-5">
          <h2 className="text-[22px] font-bold text-[#dae2fd] tracking-tight">
            Subida Directa y Cola de Procesamiento PDF
          </h2>
          <p className="text-[14px] text-[#94a3b8] mt-1">
            Carga documentos PDF reales hacia el almacenamiento permanente del backend, extrae su texto con PyMuPDF y regístralos en PostgreSQL.
          </p>
        </div>

        {/* 5-Stage Pipeline Stepper */}
        <div className="rounded-xl border border-white/8 bg-[#131b2e] p-5">
          <div className="flex items-center justify-between mb-3.5 gap-2 flex-wrap">
            <span className="text-[13.5px] font-semibold text-[#dae2fd]">Estado del Flujo</span>
            <span className="text-[12.5px] font-mono text-[#94a3b8]">
              {latestJob ? `${latestJob.title} · ${latestJob.stage}` : "Listo para recibir PDF"}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-5 gap-2.5">
            {PIPELINE_STAGES.map((st, idx) => {
              const stageOrder = PIPELINE_STAGES.findIndex((s) => s.id === latestJob?.stage);
              const isCompleted = latestJob && (latestJob.stage === "completed" || idx < stageOrder);
              const isCurrent = latestJob && latestJob.stage === st.id && latestJob.stage !== "completed";
              const isFailed = latestJob?.stage === "failed" && idx === 1;

              return (
                <div
                  key={st.id}
                  className={`p-3 rounded-lg border text-[13px] flex items-center gap-2.5 ${
                    isFailed
                      ? "bg-rose-500/10 border-rose-500/30 text-[#f87171]"
                      : isCurrent
                        ? "bg-[#4f46e5]/18 border-[#4f46e5] text-[#dae2fd]"
                        : isCompleted
                          ? "bg-emerald-500/10 border-emerald-500/25 text-[#34d399]"
                          : "bg-[#0b0f19] border-white/8 text-[#94a3b8]"
                  }`}
                >
                  {isFailed ? (
                    <XCircle className="w-[18px] h-[18px] shrink-0" />
                  ) : isCurrent ? (
                    <Loader2 className="w-[18px] h-[18px] shrink-0 animate-spin text-[#c3c0ff]" />
                  ) : isCompleted ? (
                    <CheckCircle2 className="w-[18px] h-[18px] shrink-0" />
                  ) : (
                    <span className="w-4 h-4 rounded-full border border-current shrink-0 opacity-40" />
                  )}
                  <span className="truncate font-medium">{st.label}</span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Real PDF Upload Form */}
        <form
          onSubmit={handleSubmit}
          className="grid grid-cols-1 lg:grid-cols-12 gap-6 rounded-xl border border-white/8 bg-[#131b2e] p-6"
        >
          <div className="lg:col-span-5">
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setIsDragging(false);
                const file = e.dataTransfer.files?.[0];
                if (file) handleFilePicked(file);
              }}
              onClick={() => !submitting && fileInputRef.current?.click()}
              className={`h-full min-h-[210px] rounded-xl border border-dashed flex flex-col items-center justify-center p-6 text-center cursor-pointer transition-colors ${
                isDragging
                  ? "border-[#4f46e5] bg-[#4f46e5]/10"
                  : selectedFile
                    ? "border-emerald-500/40 bg-emerald-500/5"
                    : "border-white/15 bg-[#0b0f19] hover:border-white/30"
              }`}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept=".pdf,.png,.jpg,.jpeg,application/pdf,image/png,image/jpeg"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) handleFilePicked(file);
                }}
              />
              <Upload className="w-8 h-8 text-[#c3c0ff] mb-3" />
              <div className="text-[14px] font-semibold text-[#dae2fd] break-all">
                {selectedFile ? selectedFile.name : "Arrastra un PDF o imagen aquí"}
              </div>
              <p className="text-[12.5px] text-[#94a3b8] mt-1.5 font-mono">
                {selectedFile
                  ? `${formatBytes(selectedFile.size)} · Listo para subir`
                  : `Formatos .pdf, .png, .jpg · Máx. ${MAX_FILE_SIZE_MB} MB`}
              </p>
            </div>
          </div>

          <div className="lg:col-span-7 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-[12px] font-semibold text-[#94a3b8] uppercase tracking-wider mb-1.5">
                  Título del Documento *
                </label>
                <input
                  type="text"
                  required
                  disabled={submitting}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Ej. Informe Financiero Q3"
                  className="w-full h-10 px-3 rounded-lg bg-[#0b0f19] border border-white/12 focus:border-[#4f46e5] focus:outline-none text-[13.5px] text-[#dae2fd]"
                />
              </div>

              <div>
                <label className="block text-[12px] font-semibold text-[#94a3b8] uppercase tracking-wider mb-1.5">
                  Categoría en PostgreSQL
                </label>
                <select
                  disabled={submitting}
                  value={categoryId}
                  onChange={(e) => setCategoryId(e.target.value)}
                  className="w-full h-10 px-3 rounded-lg bg-[#0b0f19] border border-white/12 focus:border-[#4f46e5] focus:outline-none text-[13.5px] text-[#dae2fd]"
                >
                  <option value="">Sin categoría</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.nombre}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-[12px] font-semibold text-[#94a3b8] uppercase tracking-wider mb-1.5">
                Descripción (Opcional)
              </label>
              <textarea
                rows={3}
                disabled={submitting}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Descripción o referencia interna del documento..."
                className="w-full p-3 rounded-lg bg-[#0b0f19] border border-white/12 focus:border-[#4f46e5] focus:outline-none text-[13px] text-[#dae2fd]"
              />
            </div>

            {submitting && (
              <div className="space-y-1.5">
                <div className="flex justify-between text-[12px] font-mono text-[#c3c0ff]">
                  <span>Subiendo a FastAPI...</span>
                  <span>{progress}%</span>
                </div>
                <div className="w-full h-2 rounded-full bg-[#0b0f19] overflow-hidden">
                  <div className="h-full bg-[#4f46e5] transition-all" style={{ width: `${progress}%` }} />
                </div>
              </div>
            )}

            {errorMsg && (
              <div className="p-3 rounded-lg bg-rose-500/15 border border-rose-500/30 text-[13px] text-[#ffb4ab]">
                {errorMsg}
              </div>
            )}

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={submitting || !selectedFile}
                className="h-10 px-5 rounded-lg bg-[#4f46e5] hover:bg-[#4338ca] disabled:opacity-50 text-white text-[13.5px] font-medium flex items-center gap-2"
              >
                {submitting ? <Loader2 className="w-[18px] h-[18px] animate-spin" /> : <Play className="w-[18px] h-[18px]" />}
                <span>{submitting ? "Procesando PDF..." : "Subir y Procesar PDF"}</span>
              </button>
            </div>
          </div>
        </form>

        {/* Job History */}
        <div className="rounded-xl border border-white/8 bg-[#131b2e] overflow-hidden">
          <div className="px-5 py-3.5 border-b border-white/8 flex items-center justify-between">
            <h3 className="text-[14.5px] font-semibold text-[#dae2fd]">Historial de Cargas Recientes</h3>
            <span className="text-[12.5px] font-mono text-[#94a3b8]">{jobs.length} ejecuciones</span>
          </div>

          {jobs.length === 0 ? (
            <div className="p-8 text-center text-[13.5px] text-[#94a3b8]">
              Aún no se han ejecutado subidas en esta sesión.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left min-w-[560px]">
                <thead className="bg-[#0f172a] border-b border-white/8 text-[12px] font-mono uppercase text-[#94a3b8]">
                  <tr className="h-10">
                    <th className="px-4 font-semibold">ID</th>
                    <th className="px-4 font-semibold">Documento</th>
                    <th className="px-4 font-semibold">Categoría</th>
                    <th className="px-4 font-semibold">Estado</th>
                    <th className="px-4 font-semibold text-right">Duración</th>
                    <th className="px-4 font-semibold text-right">Detalle</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.06] text-[13.5px]">
                  {jobs.map((job) => (
                    <tr key={job.id} className="hover:bg-white/[0.02]">
                      <td className="py-3.5 px-4 font-mono text-[#94a3b8]">{job.id}</td>
                      <td className="py-3.5 px-4 font-semibold text-[#dae2fd]">{job.title}</td>
                      <td className="py-3.5 px-4 text-[#94a3b8]">{job.schemaName}</td>
                      <td className="py-3.5 px-4 font-mono text-[12.5px]">
                        {job.stage === "completed" ? (
                          <span className="text-[#34d399]">Completado</span>
                        ) : job.stage === "failed" ? (
                          <span className="text-[#f87171]">Error</span>
                        ) : (
                          <span className="text-[#60a5fa]">{job.stage}</span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono tabular-nums text-[#94a3b8]">
                        {job.durationMs ? `${(job.durationMs / 1000).toFixed(2)}s` : "—"}
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        {job.stage === "completed" && job.documentId && (
                          <button
                            type="button"
                            onClick={() => onInspectDocument(job.documentId)}
                            className="text-[13px] font-medium text-[#c3c0ff] hover:underline inline-flex items-center gap-1.5"
                          >
                            <FileText className="w-4 h-4" />
                            <span>Ver</span>
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
