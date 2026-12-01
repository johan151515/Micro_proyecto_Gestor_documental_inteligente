import { useRef, useState } from "react";
import { AlertCircle, FileText, Loader2, Upload, X } from "lucide-react";
import { ApiCategory, ApiDocument, documentsApi } from "../services/api";
import { formatBytes } from "../utils/formatters";
import { MAX_FILE_SIZE_MB, validateDocumentFile, validateName } from "../utils/validators";

interface IngestModalProps {
  open: boolean;
  onClose: () => void;
  categories: ApiCategory[];
  onUploadSuccess: (doc: ApiDocument) => void;
}

export function IngestModal({
  open,
  onClose,
  categories,
  onUploadSuccess,
}: IngestModalProps) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [titulo, setTitulo] = useState("");
  const [descripcion, setDescripcion] = useState("");
  const [categoriaId, setCategoriaId] = useState<string>("");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [progress, setProgress] = useState(0);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (!open) return null;

  const resetForm = () => {
    setTitulo("");
    setDescripcion("");
    setCategoriaId("");
    setSelectedFile(null);
    setProgress(0);
    setErrorMsg(null);
  };

  const handleFile = (file: File) => {
    setErrorMsg(null);
    const check = validateDocumentFile(file, false);
    if (!check.valid) {
      setSelectedFile(null);
      setErrorMsg(check.error || "Archivo inválido.");
      return;
    }
    setSelectedFile(file);
    if (!titulo.trim()) {
      setTitulo(file.name.replace(/\.[^/.]+$/, "").replace(/[_-]+/g, " "));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading) return;
    setErrorMsg(null);

    const fileCheck = validateDocumentFile(selectedFile, false);
    if (!fileCheck.valid) {
      setErrorMsg(fileCheck.error || "Selecciona un archivo PDF válido.");
      return;
    }

    const titleCheck = validateName(titulo, "El título del documento");
    if (!titleCheck.valid) {
      setErrorMsg(titleCheck.error || "Título inválido.");
      return;
    }

    setLoading(true);
    setProgress(5);
    try {
      const catNum = categoriaId ? Number(categoriaId) : undefined;
      const uploaded = await documentsApi.upload(
        selectedFile!,
        titulo.trim(),
        descripcion.trim() || undefined,
        catNum,
        (pct) => setProgress(pct)
      );
      setProgress(100);
      resetForm();
      onUploadSuccess(uploaded);
      onClose();
    } catch (err: unknown) {
      setProgress(0);
      setErrorMsg(
        err instanceof Error ? err.message : "No se pudo subir el documento al servidor."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#0b0f19]/80 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={() => !loading && onClose()}
    >
      <form
        onSubmit={handleSubmit}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-xl rounded-xl bg-[#131b2e] border border-white/15 shadow-2xl overflow-hidden flex flex-col"
      >
        <div className="px-5 py-3.5 border-b border-white/10 bg-[#0b0f19] flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Upload className="w-4 h-4 text-[#c3c0ff]" />
            <h3 className="text-[15px] font-semibold text-[#dae2fd]">
              Subir Documento PDF a PostgreSQL
            </h3>
          </div>
          <button
            type="button"
            disabled={loading}
            onClick={onClose}
            aria-label="Cerrar modal"
            className="w-7 h-7 rounded flex items-center justify-center text-[#94a3b8] hover:text-white hover:bg-white/5 disabled:opacity-40"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          {errorMsg && (
            <div className="p-3 rounded-lg bg-rose-500/15 border border-rose-500/30 text-[12px] text-[#ffb4ab] flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-400" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* File Dropzone */}
          <div
            onClick={() => !loading && fileRef.current?.click()}
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              if (loading) return;
              const file = e.dataTransfer.files?.[0];
              if (file) handleFile(file);
            }}
            className={`p-4 rounded-xl border border-dashed flex flex-col sm:flex-row items-center justify-between gap-3 cursor-pointer transition-colors ${
              selectedFile
                ? "border-emerald-500/40 bg-emerald-500/5"
                : "border-white/20 bg-[#0b0f19] hover:border-[#4f46e5]"
            }`}
          >
            <input
              ref={fileRef}
              type="file"
              accept=".pdf,.png,.jpg,.jpeg,application/pdf,image/png,image/jpeg"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) handleFile(file);
              }}
            />
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-lg bg-[#4f46e5]/15 border border-[#4f46e5]/30 flex items-center justify-center text-[#c3c0ff] shrink-0">
                <FileText className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <div className="text-[13px] font-medium text-[#dae2fd] truncate">
                  {selectedFile ? selectedFile.name : "Haz clic o arrastra un PDF o imagen aquí"}
                </div>
                <div className="text-[11px] text-[#94a3b8] mt-0.5 font-mono">
                  {selectedFile
                    ? `${formatBytes(selectedFile.size)} · Formato validado (${selectedFile.type || "application/pdf"})`
                    : `Formatos .pdf, .png, .jpg · Máximo: ${MAX_FILE_SIZE_MB} MB`}
                </div>
              </div>
            </div>
            <span className="text-[11px] px-2.5 py-1 rounded bg-white/5 text-[#c7c4d8] border border-white/10 shrink-0">
              {selectedFile ? "Cambiar PDF" : "Seleccionar"}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-[11px] font-semibold text-[#94a3b8] uppercase tracking-wider mb-1">
                Título del Documento *
              </label>
              <input
                type="text"
                required
                disabled={loading}
                value={titulo}
                onChange={(e) => setTitulo(e.target.value)}
                placeholder="Ej. Contrato de Servicios 2026"
                className="w-full h-9 px-3 rounded bg-[#0b0f19] border border-white/12 focus:border-[#4f46e5] focus:outline-none text-[13px] text-[#dae2fd]"
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-[#94a3b8] uppercase tracking-wider mb-1">
                Categoría (Opcional)
              </label>
              <select
                disabled={loading}
                value={categoriaId}
                onChange={(e) => setCategoriaId(e.target.value)}
                className="w-full h-9 px-3 rounded bg-[#0b0f19] border border-white/12 focus:border-[#4f46e5] focus:outline-none text-[13px] text-[#dae2fd]"
              >
                <option value="">Sin categoría asignada</option>
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.nombre}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-[#94a3b8] uppercase tracking-wider mb-1">
              Descripción o Notas (Opcional)
            </label>
            <textarea
              rows={3}
              disabled={loading}
              maxLength={500}
              value={descripcion}
              onChange={(e) => setDescripcion(e.target.value)}
              placeholder="Agrega contexto breve sobre el propósito o contenido del PDF..."
              className="w-full p-2.5 rounded bg-[#0b0f19] border border-white/12 focus:border-[#4f46e5] focus:outline-none text-[12px] text-[#dae2fd]"
            />
          </div>

          {loading && (
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-[11px] font-mono text-[#c3c0ff]">
                <span>Subiendo archivo y extrayendo texto con PyMuPDF...</span>
                <span>{progress}%</span>
              </div>
              <div className="w-full h-2 rounded-full bg-[#0b0f19] overflow-hidden border border-white/10">
                <div
                  className="h-full bg-[#4f46e5] transition-all duration-200"
                  style={{ width: `${progress}%` }}
                />
              </div>
            </div>
          )}
        </div>

        <div className="px-5 py-3 border-t border-white/10 bg-[#0b0f19]/60 flex items-center justify-end gap-2">
          <button
            type="button"
            disabled={loading}
            onClick={() => {
              resetForm();
              onClose();
            }}
            className="h-8 px-3 rounded border border-white/12 text-[12px] text-[#94a3b8] hover:text-white hover:bg-white/5 disabled:opacity-40"
          >
            Cancelar
          </button>
          <button
            type="submit"
            disabled={loading || !selectedFile}
            className="h-8 px-4 rounded bg-[#4f46e5] hover:bg-[#4338ca] disabled:opacity-50 text-white text-[12px] font-medium flex items-center gap-1.5 transition-colors shadow-sm"
          >
            {loading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Upload className="w-3.5 h-3.5" />}
            <span>{loading ? "Guardando en PostgreSQL..." : "Subir y Registrar PDF"}</span>
          </button>
        </div>
      </form>
    </div>
  );
}
