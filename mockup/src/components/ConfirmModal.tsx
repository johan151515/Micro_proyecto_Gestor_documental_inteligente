import { AlertTriangle, Loader2, X } from "lucide-react";

interface ConfirmModalProps {
  open: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  danger?: boolean;
  loading?: boolean;
  onConfirm: () => void | Promise<void>;
  onCancel: () => void;
}

export function ConfirmModal({
  open,
  title,
  message,
  confirmLabel = "Confirmar",
  cancelLabel = "Cancelar",
  danger = true,
  loading = false,
  onConfirm,
  onCancel,
}: ConfirmModalProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-[#0b0f19]/80 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={loading ? undefined : onCancel}
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-modal-title"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-xl bg-[#131b2e] border border-white/12 shadow-2xl overflow-hidden"
      >
        <div className="px-5 py-3.5 border-b border-white/8 bg-[#0b0f19] flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div
              className={`w-7 h-7 rounded flex items-center justify-center ${
                danger
                  ? "bg-rose-500/15 border border-rose-500/30 text-rose-400"
                  : "bg-[#4f46e5]/20 border border-[#4f46e5]/40 text-[#c3c0ff]"
              }`}
            >
              <AlertTriangle className="w-4 h-4" />
            </div>
            <h3 id="confirm-modal-title" className="text-[14px] font-semibold text-[#dae2fd]">
              {title}
            </h3>
          </div>
          <button
            type="button"
            disabled={loading}
            onClick={onCancel}
            aria-label="Cerrar confirmación"
            className="w-7 h-7 rounded flex items-center justify-center text-[#94a3b8] hover:text-white hover:bg-white/5 disabled:opacity-50"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5">
          <p className="text-[13px] text-[#c7c4d8] leading-relaxed">{message}</p>
        </div>

        <div className="px-5 py-3 border-t border-white/8 bg-[#0b0f19]/60 flex items-center justify-end gap-2">
          <button
            type="button"
            disabled={loading}
            onClick={onCancel}
            className="h-8 px-3.5 rounded border border-white/12 text-[12px] text-[#94a3b8] hover:text-white hover:bg-white/5 disabled:opacity-50 transition-colors"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            disabled={loading}
            onClick={onConfirm}
            className={`h-8 px-4 rounded text-[12px] font-medium text-white flex items-center gap-1.5 disabled:opacity-50 transition-colors ${
              danger ? "bg-rose-600 hover:bg-rose-500" : "bg-[#4f46e5] hover:bg-[#4338ca]"
            }`}
          >
            {loading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
            <span>{confirmLabel}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
