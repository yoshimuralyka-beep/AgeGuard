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
      className="fixed inset-0 z-[70] bg-[#2E1622]/45 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
    >
      <div className="bg-[#FFF4F8] clay-card w-full sm:max-w-sm rounded-t-3xl sm:rounded-3xl p-5 sm:p-6 flex flex-col gap-4">
        <div className="flex items-start gap-3">
          <div
            className={`w-12 h-12 rounded-2xl border border-white flex items-center justify-center shrink-0 ${
              destructive
                ? 'bg-[#FFE6F0] text-[#A61244]'
                : 'bg-[#FFE0EC] text-[#2E1622]'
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
              className="font-display text-lg font-bold text-[#2E1622] leading-snug"
            >
              {title}
            </h3>
            <p
              id="confirm-dialog-message"
              className="text-[13px] sm:text-sm text-[#755364] mt-1.5 leading-relaxed"
            >
              {message}
            </p>
          </div>
        </div>

        {consequenceNote && (
          <div className="p-3.5 rounded-2xl clay-subtle text-xs sm:text-[13px] text-[#2E1622] leading-relaxed">
            {consequenceNote}
          </div>
        )}

        {irreversibleWarning && (
          <div className="p-3.5 rounded-2xl bg-[#FFE6F0] border border-[#FFB3D1] flex items-start gap-2 text-xs sm:text-[13px] text-[#A61244] font-semibold leading-relaxed">
            <span className="material-symbols-outlined text-[18px] text-[#C21E64] shrink-0 mt-0.5">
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
            className="flex-1 py-3 px-4 min-h-[48px] rounded-2xl clay-peach hover:brightness-98 text-[#2E1622] text-sm font-semibold transition-all active:scale-[0.98] cursor-pointer"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            id="confirm-dialog-confirm"
            onClick={onConfirm}
            className={`flex-1 py-3 px-4 min-h-[48px] rounded-2xl text-[#FFF4F8] text-sm font-semibold transition-all active:scale-[0.98] cursor-pointer ${
              destructive
                ? 'bg-[#C21E64] border-b-3 border-b-[#7E0D32] hover:bg-[#B8184B]'
                : 'clay-charcoal hover:bg-[#B8184B]'
            }`}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
};
