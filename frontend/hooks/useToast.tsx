"use client";

import React, { createContext, useCallback, useContext, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { CheckCircle2, AlertTriangle, Sparkles, X } from "lucide-react";

type ToastKind = "success" | "error" | "info";

interface ToastItem {
  id: string;
  title: string;
  description?: string;
  kind: ToastKind;
}

interface ToastContextValue {
  toast: (opts: { title: string; description?: string; kind?: ToastKind }) => void;
}

const ToastContext = createContext<ToastContextValue | undefined>(undefined);

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const dismiss = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const toast = useCallback(
    ({ title, description, kind = "success" }: { title: string; description?: string; kind?: ToastKind }) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev, { id, title, description, kind }]);
      setTimeout(() => dismiss(id), 3600);
    },
    [dismiss]
  );

  return (
    <ToastContext.Provider value={{ toast }}>
      {children}
      <div className="fixed bottom-5 right-5 z-[100] flex flex-col gap-3 max-w-sm w-full pointer-events-none px-4 sm:px-0">
        <AnimatePresence>
          {toasts.map((t) => {
            const bg =
              t.kind === "success"
                ? "bg-[#C7FF6B] text-[#101027]"
                : t.kind === "error"
                ? "bg-[#FF4FD8] text-white"
                : "bg-[#38BDF8] text-[#101027]";
            return (
              <motion.div
                key={t.id}
                initial={{ opacity: 0, y: 24, scale: 0.95 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, x: 40, scale: 0.95 }}
                className={`pointer-events-auto rounded-2xl border-2 border-[#101027] shadow-retro p-3.5 flex items-start gap-3 ${bg}`}
              >
                <div className="mt-0.5 shrink-0">
                  {t.kind === "success" && <CheckCircle2 className="w-5 h-5" />}
                  {t.kind === "error" && <AlertTriangle className="w-5 h-5" />}
                  {t.kind === "info" && <Sparkles className="w-5 h-5" />}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-display font-bold text-sm leading-tight">{t.title}</p>
                  {t.description && <p className="text-xs mt-1 opacity-90 leading-snug">{t.description}</p>}
                </div>
                <button
                  type="button"
                  onClick={() => dismiss(t.id)}
                  className="p-1 rounded-lg hover:bg-black/10 transition-colors"
                  aria-label="Dismiss notification"
                >
                  <X className="w-4 h-4" />
                </button>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error("useToast must be used within ToastProvider");
  return ctx;
}
