import React from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { useApp } from '../context/AppContext';

export const ToastBanner: React.FC = () => {
  const { toast, dismissToast, triggerToastUndo } = useApp();

  const isDanger = toast?.variant === 'danger';
  const isSuccess = toast?.variant === 'success';
  const durationSeconds = ((toast?.durationMs ?? (toast?.undoAction ? 6500 : 3200)) / 1000);

  return (
    <div
      aria-live="polite"
      aria-atomic="true"
      className="fixed top-20 left-1/2 -translate-x-1/2 z-[60] pointer-events-none w-[94%] max-w-md"
    >
      <AnimatePresence mode="wait">
        {toast && (
          <motion.div
            key={toast.id}
            role="status"
            initial={{ opacity: 0, y: -12, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.97 }}
            transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
            className={`pointer-events-auto relative overflow-hidden rounded-xl px-4 py-3 shadow-2xl flex items-center justify-between gap-2.5 text-xs sm:text-sm border backdrop-blur-md ${
              isDanger
                ? 'bg-[#7f1d1d]/95 text-white border-red-400/35'
                : isSuccess
                ? 'bg-[#064e3b]/95 text-emerald-50 border-emerald-400/40'
                : 'bg-[#0e1c2f]/95 text-white border-white/15'
            }`}
          >
            <div className="flex items-center gap-2.5 min-w-0 flex-1">
              <div
                className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 ${
                  isDanger
                    ? 'bg-red-400/20 text-red-200'
                    : isSuccess
                    ? 'bg-emerald-400/20 text-emerald-300'
                    : 'bg-teal-400/15 text-tertiary-fixed-dim'
                }`}
              >
                <span
                  className="material-symbols-outlined text-[17px]"
                  style={{ fontVariationSettings: "'FILL' 1" }}
                >
                  {toast.icon || 'check_circle'}
                </span>
              </div>
              <span className="font-semibold leading-snug break-words">{toast.message}</span>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              {toast.undoAction && (
                <button
                  id="toast-undo-btn"
                  type="button"
                  onClick={triggerToastUndo}
                  className="px-3 py-1.5 min-h-[34px] rounded-lg bg-teal-400 hover:bg-teal-300 text-[#0b192c] text-xs font-extrabold uppercase tracking-wider shadow-xs active:scale-95 transition-all cursor-pointer"
                >
                  {toast.undoAction.label || 'UNDO'}
                </button>
              )}

              <button
                type="button"
                onClick={dismissToast}
                aria-label="Dismiss notification"
                className="w-8 h-8 -mr-1 rounded-full flex items-center justify-center text-white/70 hover:text-white hover:bg-white/10 transition-colors shrink-0 cursor-pointer"
              >
                <span className="material-symbols-outlined text-[16px]">close</span>
              </button>
            </div>

            {/* Auto-dismiss fade countdown indicator */}
            <motion.div
              key={`progress-${toast.id}`}
              initial={{ scaleX: 1 }}
              animate={{ scaleX: 0 }}
              transition={{ duration: durationSeconds, ease: 'linear' }}
              style={{ transformOrigin: 'left' }}
              className={`absolute bottom-0 left-0 right-0 h-0.5 ${
                isDanger
                  ? 'bg-red-300/75'
                  : isSuccess
                  ? 'bg-emerald-300/85'
                  : 'bg-teal-300/65'
              }`}
            />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
