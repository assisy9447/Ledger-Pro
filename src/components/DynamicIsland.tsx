import React from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Check, RotateCcw, X } from 'lucide-react';
import { type IslandNotification } from '../types/trading';

interface DynamicIslandProps {
  notification: IslandNotification | null;
  onDismissNotification: () => void;
}

export const DynamicIsland: React.FC<DynamicIslandProps> = ({
  notification,
  onDismissNotification,
}) => {
  return (
    <div className="fixed top-3 left-1/2 -translate-x-1/2 z-50 flex flex-col items-center pointer-events-none">
      <AnimatePresence mode="wait">
        {notification && (
          <motion.div
            key={notification.id}
            initial={{ opacity: 0, y: -14, scale: 0.94 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -10, scale: 0.94 }}
            transition={{ type: 'spring', stiffness: 420, damping: 32 }}
            className="pointer-events-auto bg-[#090a0e] text-white border border-white/12 shadow-[0_14px_38px_-8px_rgba(0,0,0,0.68)] rounded-full overflow-hidden"
          >
            <div className="flex items-center gap-3 px-4 py-2 min-h-[40px] max-w-[92vw]">
              <span
                className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 ${
                  notification.tone === 'success'
                    ? 'bg-emerald-500/20 text-emerald-400'
                    : notification.tone === 'warning'
                    ? 'bg-amber-500/20 text-amber-400'
                    : 'bg-white/10 text-slate-200'
                }`}
              >
                <Check className="w-3.5 h-3.5" />
              </span>
              <span className="text-[13px] font-medium text-slate-100 truncate max-w-[260px] sm:max-w-[360px]">
                {notification.message}
              </span>
              {notification.undoAction && (
                <button
                  type="button"
                  onClick={() => {
                    notification.undoAction?.();
                    onDismissNotification();
                  }}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-white/14 hover:bg-white/22 text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" />
                  Undo
                </button>
              )}
              <button
                type="button"
                aria-label="Dismiss notification"
                onClick={onDismissNotification}
                className="p-1 text-slate-400 hover:text-white transition-colors cursor-pointer shrink-0"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
