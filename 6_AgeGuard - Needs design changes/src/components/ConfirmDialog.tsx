import React, { useEffect } from 'react';

export interface ConfirmDialogProps {
  isOpen: boolean;
  title: string;
  message: string;
  consequenceNote?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  destructive?: boolean;
  irreversibleWarning?: string;
  onConfirm: () => void;
  onCancel: () => void;
}

export const ConfirmDialog: React.FC<ConfirmDialogProps> = ({
  isOpen,
  title,
  message,
  consequenceNote,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  destructive = false,
  irreversibleWarning,
  onConfirm,
  onCancel,
}) => {
  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onCancel();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onCancel]);

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-dialog-title"
      aria-describedby="confirm-dialog-message"
      onClick={(e) => {
        if (e.target === e.currentTarget) onCancel();
      }}
      className="fixed inset-0 z-[70] bg-[#382A45]/55 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
    >
      <div className="bg-surface-container-lowest w-full sm:max-w-sm rounded-t-3xl sm:rounded-2xl p-5 sm:p-6 shadow-2xl border border-surface-container flex flex-col gap-4">
        <div className="flex items-start gap-3">
          <div
            className={`w-11 h-11 rounded-full flex items-center justify-center shrink-0 ${
              destructive
                ? 'bg-[#FCEEED] text-[#8C302B]'
                : 'bg-[#F1ECF8] text-[#382A45]'
            }`}
          >
            <span
              className="material-symbols-outlined text-[24px]"
              style={{ fontVariationSettings: "'FILL' 1" }}
            >
              {destructive ? 'warning' : 'help'}
            </span>
          </div>
          <div className="min-w-0 flex-1">
            <h3
              id="confirm-dialog-title"
              className="font-display text-base sm:text-lg font-bold text-on-surface leading-snug"
            >
              {title}
            </h3>
            <p
              id="confirm-dialog-message"
              className="text-xs sm:text-sm text-on-surface-variant mt-1.5 leading-relaxed"
            >
              {message}
            </p>
          </div>
        </div>

        {consequenceNote && (
          <div className="p-3 rounded-xl bg-surface-container-low border border-surface-container text-xs text-on-surface leading-relaxed">
            {consequenceNote}
          </div>
        )}

        {irreversibleWarning && (
          <div className="p-3 rounded-xl bg-[#FCEEED] border border-[#EBC2C0] flex items-start gap-2 text-xs text-[#5D1D1A] font-medium leading-relaxed">
            <span className="material-symbols-outlined text-[17px] text-[#8C302B] shrink-0 mt-0.5">
              error_outline
            </span>
            <span>{irreversibleWarning}</span>
          </div>
        )}

        <div className="flex flex-col-reverse sm:flex-row gap-2.5 pt-1 pb-safe">
          <button
            type="button"
            id="confirm-dialog-cancel"
            onClick={onCancel}
            className="flex-1 py-3 px-4 min-h-[46px] rounded-xl bg-surface-container hover:bg-surface-container-high text-on-surface text-xs sm:text-sm font-semibold transition-colors cursor-pointer"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            id="confirm-dialog-confirm"
            onClick={onConfirm}
            className={`flex-1 py-3 px-4 min-h-[46px] rounded-xl text-[#F8F5F0] text-xs sm:text-sm font-semibold shadow-sm transition-all active:scale-[0.99] cursor-pointer ${
              destructive
                ? 'bg-[#C4514B] hover:bg-[#B0433E]'
                : 'bg-[#382A45] hover:bg-[#281D33]'
            }`}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
};
