import React from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { useApp } from '../context/AppContext';

export const ToastBanner: React.FC = () => {
  const { toast, dismissToast, triggerToastUndo } = useApp();

  const isDanger = toast?.variant === 'danger';
  const isSuccess = toast?.variant === 'success';
  const durationSeconds = (toast?.durationMs ?? (toast?.undoAction ? 6500 : 3200)) / 1000;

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
            transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
            className={`pointer-events-auto relative overflow-hidden rounded-2xl px-4 py-3 shadow-2xl flex items-center justify-between gap-2.5 text-xs sm:text-sm border-2 backdrop-blur-md ${
              isDanger
                ? 'bg-[#7E414E] text-[#FFF5F5] border-[#E2B4BD]'
                : isSuccess
                ? 'bg-[#4A4A4A] text-[#FFF5F5] border-[#F7D6D0]'
                : 'bg-[#4A4A4A] text-[#FFF5F5] border-[#E2B4BD]'
            }`}
          >
            <div className="flex items-center gap-2.5 min-w-0 flex-1">
              <div
                className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 ${
                  isDanger
                    ? 'bg-[#FFF5F5]/20 text-[#FFF5F5]'
                    : isSuccess
                    ? 'bg-[#F7D6D0]/25 text-[#FFF5F5]'
                    : 'bg-[#E2B4BD]/25 text-[#FFF5F5]'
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
                  className="px-3 py-1.5 min-h-[34px] rounded-xl bg-[#F7D6D0] hover:bg-[#FBEAE6] text-[#4A4A4A] text-xs font-extrabold uppercase tracking-wider shadow-xs active:scale-95 transition-all cursor-pointer"
                >
                  {toast.undoAction.label || 'UNDO'}
                </button>
              )}

              <button
                type="button"
                onClick={dismissToast}
                aria-label="Dismiss notification"
                className="w-8 h-8 -mr-1 rounded-full flex items-center justify-center text-[#FFF5F5]/80 hover:text-[#FFF5F5] hover:bg-white/10 transition-colors shrink-0 cursor-pointer"
              >
                <span className="material-symbols-outlined text-[16px]">close</span>
              </button>
            </div>

            <motion.div
              key={`progress-${toast.id}`}
              initial={{ scaleX: 1 }}
              animate={{ scaleX: 0 }}
              transition={{ duration: durationSeconds, ease: 'linear' }}
              style={{ transformOrigin: 'left' }}
              className={`absolute bottom-0 left-0 right-0 h-0.5 ${
                isDanger ? 'bg-[#F7D6D0]' : 'bg-[#E2B4BD]'
              }`}
            />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
