import { useState } from "react";
import { CheckCircle2, Eye, EyeOff, FileText, Shield, ZoomIn, ZoomOut } from "lucide-react";
import { EnterpriseDocument, ExtractedField } from "../types/documind";

interface DocumentSheetPreviewProps {
  document: EnterpriseDocument;
  selectedFieldKey: string | null;
  onSelectField: (field: ExtractedField) => void;
}

export function DocumentSheetPreview({
  document,
  selectedFieldKey,
  onSelectField,
}: DocumentSheetPreviewProps) {
  const [showBoxes, setShowBoxes] = useState(true);
  const [zoom, setZoom] = useState<number>(100);

  return (
    <div className="flex flex-col rounded-xl border border-white/10 bg-[#0b0f19] overflow-hidden shadow-lg">
      {/* Barra de herramientas del visor */}
      <div className="h-9 px-3.5 bg-[#131b2e] border-b border-white/8 flex items-center justify-between gap-2 text-[11px]">
        <div className="flex items-center gap-2 text-[#94a3b8] font-mono tabular-nums truncate">
          <span className="text-[#c3c0ff] font-semibold">Pág. 1 / {document.pages}</span>
          <span aria-hidden="true" className="text-[#464555]">·</span>
          <span className="truncate text-[#94a3b8]">{document.fileName}</span>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => setShowBoxes((v) => !v)}
            title={showBoxes ? "Ocultar resaltado de cajas OCR" : "Mostrar cajas de detección OCR"}
            className={`h-6 px-2.5 rounded-md flex items-center gap-1.5 text-[11px] font-medium transition-all ${
              showBoxes
                ? "bg-[#4f46e5]/25 text-[#c3c0ff] border border-[#4f46e5]/60 shadow-xs"
                : "text-[#94a3b8] hover:text-white hover:bg-white/5 border border-transparent"
            }`}
          >
            {showBoxes ? <Eye className="w-3 h-3 text-[#c3c0ff]" /> : <EyeOff className="w-3 h-3" />}
            <span>Cajas OCR</span>
          </button>

          <div className="h-4 w-px bg-white/10 mx-0.5" />

          <button
            type="button"
            onClick={() => setZoom((z) => Math.max(75, z - 15))}
            aria-label="Alejar zoom"
            className="w-6 h-6 rounded flex items-center justify-center text-[#94a3b8] hover:text-white hover:bg-white/5 transition-colors"
          >
            <ZoomOut className="w-3.5 h-3.5" />
          </button>
          <span className="font-mono tabular-nums text-[#94a3b8] text-[11px] w-9 text-center font-medium">
            {zoom}%
          </span>
          <button
            type="button"
            onClick={() => setZoom((z) => Math.min(130, z + 15))}
            aria-label="Acercar zoom"
            className="w-6 h-6 rounded flex items-center justify-center text-[#94a3b8] hover:text-white hover:bg-white/5 transition-colors"
          >
            <ZoomIn className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Escenario de la hoja del documento */}
      <div className="p-3.5 bg-[#060e20] overflow-auto max-h-[380px] flex justify-center">
        <div
          className="relative bg-white text-[#0f172a] rounded-lg shadow-xl border border-slate-300 overflow-hidden origin-top transition-all duration-150"
          style={{
            width: `${Math.round((100 * zoom) / 100)}%`,
            maxWidth: "600px",
            minHeight: "340px",
          }}
        >
          {document.uploadedImageDataUrl ? (
            <div className="relative">
              <img
                src={document.uploadedImageDataUrl}
                alt={document.title}
                referrerPolicy="no-referrer"
                className="w-full h-auto block object-contain bg-white"
              />
              {/* Cajas OCR sobre imagen real */}
              {showBoxes &&
                document.fields.map((field) => {
                  const isSelected = selectedFieldKey === field.key;
                  return (
                    <button
                      key={field.key}
                      type="button"
                      onClick={() => onSelectField(field)}
                      title={`${field.label}: ${field.value} (${field.confidence.toFixed(1)}%)`}
                      style={{
                        left: `${field.bbox.x}%`,
                        top: `${field.bbox.y}%`,
                        width: `${field.bbox.w}%`,
                        height: `${field.bbox.h}%`,
                      }}
                      className={`absolute rounded-xs text-left transition-all cursor-pointer ${
                        isSelected
                          ? "bg-[#4f46e5]/30 border-2 border-[#4f46e5] ring-2 ring-[#4f46e5]/40 z-20"
                          : "bg-[#4f46e5]/15 border border-[#4f46e5]/70 hover:bg-[#4f46e5]/25 z-10"
                      }`}
                    >
                      <span className="absolute -top-3.5 left-0 px-1 py-0.5 rounded text-[8px] font-mono bg-[#0f172a] text-white whitespace-nowrap shadow-xs">
                        {field.key} · {field.confidence.toFixed(0)}%
                      </span>
                    </button>
                  );
                })}
            </div>
          ) : (
            <StructuredDocumentSheet
              document={document}
              showBoxes={showBoxes}
              selectedFieldKey={selectedFieldKey}
              onSelectField={onSelectField}
            />
          )}
        </div>
      </div>
    </div>
  );
}

/**
 * Hoja de documento estructurada y elegante con diseño ejecutivo.
 * Resuelve el problema de texto 'remontado' integrando los campos OCR
 * de manera armónica dentro del flujo visual del documento.
 */
function StructuredDocumentSheet({
  document,
  showBoxes,
  selectedFieldKey,
  onSelectField,
}: {
  document: EnterpriseDocument;
  showBoxes: boolean;
  selectedFieldKey: string | null;
  onSelectField: (field: ExtractedField) => void;
}) {
  const isFailed = document.status === "failed";

  const statusLabel =
    document.status === "validated"
      ? "VALIDADO"
      : document.status === "warning"
        ? "REVISIÓN REQUERIDA"
        : document.status === "failed"
          ? "EXTRACCIÓN FALLIDA"
          : "PROCESANDO";

  return (
    <div
      className={`p-6 text-[12px] leading-relaxed select-none font-sans ${
        isFailed ? "rotate-[1.5deg] opacity-80" : ""
      }`}
    >
      {/* Membrete Oficial del Documento */}
      <div className="flex items-start justify-between border-b-2 border-slate-300 pb-3 mb-4">
        <div className="space-y-0.5">
          <div className="flex items-center gap-2">
            <div className="w-5 h-5 rounded bg-slate-900 flex items-center justify-center text-white">
              <FileText className="w-3 h-3" />
            </div>
            <span className="text-[13px] font-bold tracking-tight text-slate-900">
              {document.documentHeaderMeta.issuer}
            </span>
          </div>
          <div className="text-[10px] text-slate-500 font-mono tracking-wide">
            {document.schemaName} · Ref: {document.documentHeaderMeta.refCode}
          </div>
        </div>

        <div className="text-right font-mono text-[10px] text-slate-600">
          <div className="font-semibold text-slate-800">{document.documentHeaderMeta.dateLabel}</div>
          <div className="text-slate-400">SHA256: {document.sha256Prefix}</div>
        </div>
      </div>

      {/* Sello de Autenticidad Institucional */}
      <div className="flex items-center justify-between bg-slate-100 rounded-md px-3 py-1.5 mb-4 text-[10px] border border-slate-200">
        <span className="text-slate-600 font-mono">
          ESTADO: <strong className="text-slate-900 uppercase">{statusLabel}</strong>
        </span>
        <span className="text-slate-600 font-mono">
          CONFIANZA GLOBAL: <strong className="text-indigo-700">{document.confidence.toFixed(1)}%</strong>
        </span>
      </div>

      {/* Campos del Documento con Resaltado Inteligente (Sin Superposiciones) */}
      <div className="space-y-2.5">
        <div className="grid grid-cols-2 gap-2.5">
          {document.fields.slice(0, 2).map((field) => (
            <FieldBoxItem
              key={field.key}
              field={field}
              showBoxes={showBoxes}
              isSelected={selectedFieldKey === field.key}
              onClick={() => onSelectField(field)}
            />
          ))}
        </div>

        {document.fields.length > 2 && (
          <div className="grid grid-cols-2 gap-2.5">
            {document.fields.slice(2, 4).map((field) => (
              <FieldBoxItem
                key={field.key}
                field={field}
                showBoxes={showBoxes}
                isSelected={selectedFieldKey === field.key}
                onClick={() => onSelectField(field)}
              />
            ))}
          </div>
        )}

        {document.fields.length > 4 && (
          <div className="space-y-2 pt-1 border-t border-slate-200">
            {document.fields.slice(4).map((field) => (
              <FieldBoxItem
                key={field.key}
                field={field}
                showBoxes={showBoxes}
                isSelected={selectedFieldKey === field.key}
                onClick={() => onSelectField(field)}
                isFullWidth
              />
            ))}
          </div>
        )}
      </div>

      {/* Pie de Firma y Certificación */}
      <div className="mt-5 pt-3 border-t border-slate-200 flex items-center justify-between text-[10px] text-slate-500 font-mono">
        <div className="flex items-center gap-1.5 text-emerald-700 font-medium">
          <CheckCircle2 className="w-3.5 h-3.5" />
          <span>Firma Digital y Trazabilidad Verificada</span>
        </div>
        <div className="text-slate-400">Página 1 de {document.pages}</div>
      </div>
    </div>
  );
}

/**
 * Elemento de campo OCR interactivo, limpio y perfectamente posicionado.
 */
function FieldBoxItem({
  field,
  showBoxes,
  isSelected,
  onClick,
  isFullWidth,
}: {
  field: ExtractedField;
  showBoxes: boolean;
  isSelected: boolean;
  onClick: () => void;
  isFullWidth?: boolean;
}) {
  const isWarning = field.status === "warning";

  return (
    <div
      onClick={onClick}
      role="button"
      tabIndex={0}
      className={`rounded-md p-2 transition-all cursor-pointer ${
        isFullWidth ? "flex items-center justify-between gap-3" : "flex flex-col justify-between"
      } ${
        isSelected
          ? "bg-indigo-50/90 border-2 border-[#4f46e5] ring-2 ring-[#4f46e5]/30 shadow-xs"
          : isWarning
            ? "bg-amber-50/80 border border-amber-500/60 hover:bg-amber-100/60"
            : showBoxes
              ? "bg-slate-50 hover:bg-indigo-50/50 border border-indigo-300/60"
              : "border border-transparent hover:bg-slate-50"
      }`}
    >
      <div className="min-w-0">
        <div className="flex items-center gap-1.5 mb-0.5">
          {showBoxes && (
            <span
              className={`font-mono text-[8px] font-semibold px-1 py-0.5 rounded-xs leading-none shrink-0 ${
                isSelected
                  ? "bg-[#4f46e5] text-white"
                  : isWarning
                    ? "bg-amber-600 text-white"
                    : "bg-slate-800 text-slate-100"
              }`}
            >
              {field.key}
            </span>
          )}
          <span className="text-[9px] font-mono uppercase tracking-wider text-slate-500 truncate">
            {field.label}
          </span>
        </div>
        <div className="text-[12px] font-semibold text-slate-900 truncate">
          {field.value}
        </div>
      </div>

      {showBoxes && (
        <span
          className={`font-mono text-[9px] font-semibold shrink-0 self-end ${
            field.confidence >= 95
              ? "text-emerald-700"
              : field.confidence >= 85
                ? "text-amber-700"
                : "text-rose-600"
          }`}
        >
          {field.confidence.toFixed(1)}%
        </span>
      )}
    </div>
  );
}
