import { useEffect, useMemo, useState } from "react";
import { ArrowUpDown, ChevronLeft, ChevronRight, Download, FilePlus2, Loader2, Search, Trash2, X } from "lucide-react";
import { ApiCategory } from "../services/categoryService";
import { EnterpriseDocument } from "../types/documind";
import { formatBytes, formatDateTime } from "../utils/formatters";
import { StatusIndicator } from "./StatusIndicator";

interface RegistryViewProps {
  documents: EnterpriseDocument[];
  categories: ApiCategory[];
  activeCategoryId: number | null;
  onChangeCategoryFilter: (catId: number | null) => void;
  selectedDocId: string | null;
  loadingData: boolean;
  onSelectDoc: (doc: EnterpriseDocument) => void;
  onDownloadDoc: (doc: EnterpriseDocument) => Promise<void>;
  onRequestDeleteDoc: (doc: EnterpriseDocument) => void;
  onOpenIngestModal: () => void;
}

type SortKey = "ingestedAt" | "sizeBytes" | "title";

export function RegistryView({
  documents,
  categories,
  activeCategoryId,
  onChangeCategoryFilter,
  selectedDocId,
  loadingData,
  onSelectDoc,
  onDownloadDoc,
  onRequestDeleteDoc,
  onOpenIngestModal,
}: RegistryViewProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [textFilter, setTextFilter] = useState<"all" | "with_text" | "no_text">("all");
  const [sortKey, setSortKey] = useState<SortKey>("ingestedAt");
  const [sortAsc, setSortAsc] = useState(false);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const pageSize = 15;

  const metrics = useMemo(() => {
    const total = documents.length;
    const withText = documents.filter((d) => d.hasExtractableText).length;
    const totalBytes = documents.reduce((acc, d) => acc + (d.sizeBytes || 0), 0);
    return { total, withText, totalBytes };
  }, [documents]);

  const filteredDocs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return documents
      .filter((doc) => {
        if (activeCategoryId !== null && doc.categoriaId !== activeCategoryId) return false;
        if (textFilter === "with_text" && !doc.hasExtractableText) return false;
        if (textFilter === "no_text" && doc.hasExtractableText) return false;
        if (!q) return true;
        return (
          doc.title.toLowerCase().includes(q) ||
          doc.id.toLowerCase().includes(q) ||
          doc.fileName.toLowerCase().includes(q) ||
          (doc.categoriaNombre || "").toLowerCase().includes(q) ||
          (doc.description || "").toLowerCase().includes(q) ||
          doc.rawText.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        let cmp = 0;
        if (sortKey === "sizeBytes") cmp = (a.sizeBytes || 0) - (b.sizeBytes || 0);
        else if (sortKey === "title") cmp = a.title.localeCompare(b.title);
        else cmp = (a.fechaSubida || a.ingestedAt).localeCompare(b.fechaSubida || b.ingestedAt);
        return sortAsc ? cmp : -cmp;
      });
  }, [documents, activeCategoryId, textFilter, searchQuery, sortKey, sortAsc]);

  useEffect(() => {
    setPage(1);
  }, [searchQuery, activeCategoryId, textFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredDocs.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const paginatedDocs = useMemo(
    () => filteredDocs.slice((safePage - 1) * pageSize, safePage * pageSize),
    [filteredDocs, safePage]
  );

  const toggleSort = (key: SortKey) => {
    if (sortKey === key) setSortAsc((v) => !v);
    else {
      setSortKey(key);
      setSortAsc(false);
    }
  };

  const handleExportCsv = () => {
    const header = ["ID", "Título", "Archivo", "Categoría", "Tipo", "Tamaño (Bytes)", "Fecha Subida"];
    const rows = filteredDocs.map((d) => [
      d.id,
      `"${d.title.replace(/"/g, '""')}"`,
      `"${d.fileName.replace(/"/g, '""')}"`,
      `"${d.categoriaNombre || "Sin categoría"}"`,
      d.extension || ".pdf",
      String(d.sizeBytes || 0),
      d.fechaSubida || d.ingestedAt,
    ]);
    const csv = [header.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = window.document.createElement("a");
    a.href = url;
    a.download = "documind_documentos.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleRowDownload = async (e: React.MouseEvent, doc: EnterpriseDocument) => {
    e.stopPropagation();
    if (downloadingId) return;
    setDownloadingId(doc.id);
    try {
      await onDownloadDoc(doc);
    } finally {
      setDownloadingId(null);
    }
  };

  return (
    <div className="flex-1 flex flex-col min-w-0 h-full overflow-hidden bg-[#0f172a]">
      {/* Real Metrics Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 border-b border-white/8 bg-[#0b1326] shrink-0 divide-x divide-white/8">
        <div className="px-5 py-4">
          <div className="text-[12px] font-semibold text-[#64748b] uppercase tracking-wider">
            Documentos Almacenados
          </div>
          <div className="mt-1.5 flex items-baseline gap-2.5">
            <span className="text-[28px] leading-none font-bold font-mono tabular-nums text-[#dae2fd]">
              {metrics.total}
            </span>
            <span className="text-[13px] font-medium text-[#34d399]">en PostgreSQL</span>
          </div>
        </div>

        <div className="px-5 py-4">
          <div className="text-[12px] font-semibold text-[#64748b] uppercase tracking-wider">
            Texto Extraído (PyMuPDF)
          </div>
          <div className="mt-1.5 flex items-baseline gap-2.5">
            <span className="text-[28px] leading-none font-bold font-mono tabular-nums text-[#dae2fd]">
              {metrics.withText}
            </span>
            <span className="text-[13px] text-[#94a3b8]">listos para IA</span>
          </div>
        </div>

        <div className="px-5 py-4">
          <div className="text-[12px] font-semibold text-[#64748b] uppercase tracking-wider">
            Categorías Activas
          </div>
          <div className="mt-1.5 flex items-baseline gap-2.5">
            <span className="text-[28px] leading-none font-bold font-mono tabular-nums text-[#dae2fd]">
              {categories.length}
            </span>
            <span className="text-[13px] text-[#94a3b8]">taxonomías</span>
          </div>
        </div>

        <div className="px-5 py-4">
          <div className="text-[12px] font-semibold text-[#64748b] uppercase tracking-wider">
            Volumen Físico
          </div>
          <div className="mt-1.5 flex items-baseline gap-2.5">
            <span className="text-[28px] leading-none font-bold font-mono tabular-nums text-[#dae2fd]">
              {formatBytes(metrics.totalBytes)}
            </span>
            <span className="text-[13px] text-[#94a3b8]">disco protegido</span>
          </div>
        </div>
      </div>

      {/* Filter & Action Toolbar */}
      <div className="px-5 py-3.5 border-b border-white/8 bg-[#0f172a] flex items-center justify-between gap-3 flex-wrap shrink-0">
        <div className="flex items-center gap-3 flex-wrap flex-1 min-w-0">
          <div className="relative flex-1 min-w-[220px] max-w-sm">
            <Search className="w-[18px] h-[18px] text-[#64748b] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Buscar por nombre, archivo o texto..."
              className="h-10 w-full pl-10 pr-8 rounded-lg bg-[#0b0f19] border border-white/10 focus:border-[#4f46e5] focus:outline-none text-[13.5px] text-[#dae2fd] placeholder:text-[#64748b]"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                aria-label="Limpiar búsqueda"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#64748b] hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <select
            value={activeCategoryId ?? "all"}
            onChange={(e) =>
              onChangeCategoryFilter(e.target.value === "all" ? null : Number(e.target.value))
            }
            aria-label="Filtrar por categoría"
            className="h-10 px-3 rounded-lg bg-[#0b0f19] border border-white/10 text-[13.5px] text-[#c7c4d8] focus:border-[#4f46e5] focus:outline-none"
          >
            <option value="all">Todas las Categorías</option>
            {categories.map((cat) => (
              <option key={cat.id} value={cat.id}>
                {cat.nombre}
              </option>
            ))}
          </select>

          <div className="flex items-center p-1 rounded-lg bg-[#0b0f19] border border-white/8 h-10">
            {(
              [
                { id: "all", label: "Todos" },
                { id: "with_text", label: "Con Texto" },
                { id: "no_text", label: "Sin Texto" },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setTextFilter(opt.id)}
                className={`h-8 px-3 rounded-md text-[13px] font-medium transition-colors whitespace-nowrap ${
                  textFilter === opt.id
                    ? "bg-[#1e293b] text-[#dae2fd]"
                    : "text-[#94a3b8] hover:text-[#dae2fd]"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleExportCsv}
            disabled={filteredDocs.length === 0}
            className="h-10 px-3.5 rounded-lg border border-white/12 text-[#c7c4d8] hover:text-white hover:bg-white/5 disabled:opacity-40 text-[13.5px] font-medium flex items-center gap-2 whitespace-nowrap transition-colors"
          >
            <Download className="w-[18px] h-[18px]" />
            <span>Exportar CSV</span>
          </button>
        </div>
      </div>

      {/* Registry Table */}
      <div className="flex-1 overflow-auto">
        {loadingData ? (
          <div className="h-full flex items-center justify-center p-8 gap-3 text-[14px] text-[#94a3b8]">
            <Loader2 className="w-5 h-5 animate-spin text-[#c3c0ff]" />
            <span>Cargando documentos desde PostgreSQL...</span>
          </div>
        ) : filteredDocs.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center p-8 text-center">
            <div className="text-[16px] font-semibold text-[#dae2fd]">
              {documents.length === 0
                ? "No hay documentos registrados aún"
                : "No se encontraron documentos con los filtros actuales"}
            </div>
            <p className="mt-1.5 text-[13.5px] text-[#94a3b8] max-w-md">
              {documents.length === 0
                ? "Sube tu primer documento PDF para almacenarlo en PostgreSQL y procesarlo con Gemini."
                : "Ajusta los términos de búsqueda o selecciona otra categoría."}
            </p>
            <div className="mt-5 flex items-center gap-3">
              {documents.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery("");
                    setTextFilter("all");
                    onChangeCategoryFilter(null);
                  }}
                  className="h-10 px-4 rounded-lg border border-white/12 text-[13.5px] text-[#c7c4d8] hover:text-white hover:bg-white/5"
                >
                  Restablecer Filtros
                </button>
              )}
              <button
                type="button"
                onClick={onOpenIngestModal}
                className="h-10 px-4 rounded-lg bg-[#4f46e5] hover:bg-[#4338ca] text-white text-[13.5px] font-medium flex items-center gap-2"
              >
                <FilePlus2 className="w-[18px] h-[18px]" />
                <span>Subir Documento PDF</span>
              </button>
            </div>
          </div>
        ) : (
          <table className="w-full border-collapse text-left table-auto">
            <thead className="sticky top-0 z-10 bg-[#0b1326] border-b border-white/10">
              <tr className="h-11 text-[12px] font-mono font-semibold uppercase tracking-wider text-[#94a3b8]">
                <th className="px-4 font-semibold w-[30%]">
                  <button
                    type="button"
                    onClick={() => toggleSort("title")}
                    className="inline-flex items-center gap-1.5 hover:text-[#dae2fd]"
                  >
                    <span>Documento</span>
                    <ArrowUpDown className="w-3.5 h-3.5" />
                  </button>
                </th>
                <th className="px-4 font-semibold hidden md:table-cell w-[16%]">Categoría</th>
                <th className="px-4 font-semibold hidden lg:table-cell w-[8%]">Tipo</th>
                <th className="px-4 font-semibold text-right hidden sm:table-cell w-[10%]">
                  <button
                    type="button"
                    onClick={() => toggleSort("sizeBytes")}
                    className="inline-flex items-center gap-1.5 hover:text-[#dae2fd]"
                  >
                    <span>Tamaño</span>
                    <ArrowUpDown className="w-3.5 h-3.5" />
                  </button>
                </th>
                <th className="px-4 font-semibold hidden xl:table-cell w-[12%]">Extracción</th>
                <th className="px-4 font-semibold text-right hidden sm:table-cell w-[14%]">
                  <button
                    type="button"
                    onClick={() => toggleSort("ingestedAt")}
                    className="inline-flex items-center gap-1.5 hover:text-[#dae2fd]"
                  >
                    <span>Fecha Subida</span>
                    <ArrowUpDown className="w-3.5 h-3.5" />
                  </button>
                </th>
                <th className="px-4 font-semibold text-right w-[10%]">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.06]">
              {paginatedDocs.map((doc) => {
                const isSelected = selectedDocId === doc.id;
                return (
                  <tr
                    key={doc.id}
                    onClick={() => onSelectDoc(doc)}
                    className={`cursor-pointer transition-colors ${
                      isSelected ? "bg-[#4f46e5]/16" : "hover:bg-white/[0.03]"
                    }`}
                  >
                    <td className="py-3.5 px-4 max-w-[280px]">
                      <div className="text-[14px] font-semibold text-[#dae2fd] truncate">
                        {doc.title}
                      </div>
                      <div className="text-[12.5px] text-[#94a3b8] flex items-center gap-2 truncate mt-0.5">
                        <span className="font-mono text-[#c3c0ff] font-medium">{doc.id}</span>
                        <span aria-hidden="true">·</span>
                        <span className="truncate">{doc.fileName}</span>
                      </div>
                    </td>
                    <td className="py-3.5 px-4 hidden md:table-cell whitespace-nowrap">
                      <span className="px-2.5 py-1 rounded-md bg-white/5 border border-white/10 text-[13px] text-[#c7c4d8]">
                        {doc.categoriaNombre || "Sin categoría"}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 font-mono text-[13px] text-[#94a3b8] hidden lg:table-cell whitespace-nowrap uppercase">
                      {doc.extension || ".pdf"}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono tabular-nums text-[13.5px] text-[#c7c4d8] hidden sm:table-cell whitespace-nowrap">
                      {formatBytes(doc.sizeBytes || 0)}
                    </td>
                    <td className="py-3.5 px-4 hidden xl:table-cell whitespace-nowrap">
                      <StatusIndicator status={doc.hasExtractableText ? "validated" : "warning"} compact />
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono tabular-nums text-[13px] text-[#94a3b8] hidden sm:table-cell whitespace-nowrap">
                      {formatDateTime(doc.fechaSubida)}
                    </td>
                    <td className="py-3.5 px-4 text-right whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          disabled={downloadingId === doc.id}
                          onClick={(e) => handleRowDownload(e, doc)}
                          title="Descargar documento"
                          aria-label={`Descargar ${doc.title}`}
                          className="h-9 w-9 rounded-lg border border-white/12 text-sky-400 hover:bg-sky-500/15 flex items-center justify-center disabled:opacity-40 transition-colors"
                        >
                          {downloadingId === doc.id ? (
                            <Loader2 className="w-[18px] h-[18px] animate-spin" />
                          ) : (
                            <Download className="w-[18px] h-[18px]" />
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onRequestDeleteDoc(doc);
                          }}
                          title="Eliminar documento"
                          aria-label={`Eliminar ${doc.title}`}
                          className="h-9 w-9 rounded-lg border border-rose-500/30 text-rose-400 hover:bg-rose-500/15 flex items-center justify-center transition-colors"
                        >
                          <Trash2 className="w-[18px] h-[18px]" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      {/* Pagination Footer (SRS RNF-PER-04) */}
      {filteredDocs.length > 0 && (
        <div className="px-5 py-3 border-t border-white/8 bg-[#0b1326] flex items-center justify-between gap-3 flex-wrap shrink-0 text-[13px] text-[#94a3b8]">
          <span className="font-mono tabular-nums">
            Mostrando {(safePage - 1) * pageSize + 1}–{Math.min(safePage * pageSize, filteredDocs.length)} de{" "}
            <strong className="text-[#dae2fd]">{filteredDocs.length}</strong> documentos
          </span>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="h-9 px-3 rounded-lg border border-white/12 text-[#c7c4d8] hover:text-white hover:bg-white/5 disabled:opacity-40 flex items-center gap-1"
            >
              <ChevronLeft className="w-4 h-4" />
              <span>Anterior</span>
            </button>
            <span className="font-mono text-[12.5px] px-2 text-[#dae2fd]">
              Página {safePage} / {totalPages}
            </span>
            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="h-9 px-3 rounded-lg border border-white/12 text-[#c7c4d8] hover:text-white hover:bg-white/5 disabled:opacity-40 flex items-center gap-1"
            >
              <span>Siguiente</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
