"use client";

import { useEffect, useId, useRef, type ReactNode } from "react";
import { X, Loader2 } from "lucide-react";

type DialogProps = {
  open: boolean;
  onClose: () => void;
  title: ReactNode;
  icon?: ReactNode;
  children: ReactNode;
  /** Prevent closing (Escape / backdrop / X) while work is in flight. */
  busy?: boolean;
  closeLabel?: string;
};

/**
 * Accessible modal: Escape and backdrop close it, focus moves inside on open
 * and returns to the trigger on close, background scroll is locked.
 */
export function Dialog({ open, onClose, title, icon, children, busy = false, closeLabel = "Close" }: DialogProps) {
  const titleId = useId();
  const panelRef = useRef<HTMLDivElement>(null);
  const onCloseRef = useRef(onClose);
  const busyRef = useRef(busy);
  useEffect(() => {
    onCloseRef.current = onClose;
    busyRef.current = busy;
  });

  useEffect(() => {
    if (!open) return;
    const previouslyFocused = document.activeElement as HTMLElement | null;
    const panel = panelRef.current;
    // Focus the first form field, else the first button.
    const target =
      panel?.querySelector<HTMLElement>("input, textarea, select") ??
      panel?.querySelector<HTMLElement>("[data-autofocus], button:not([data-dialog-close])");
    target?.focus();

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !busyRef.current) onCloseRef.current();
    };
    window.addEventListener("keydown", onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
      previouslyFocused?.focus?.();
    };
  }, [open]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div
        className="absolute inset-0 bg-slate-950/40 dark:bg-black/60"
        onClick={() => !busy && onClose()}
        aria-hidden="true"
      />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="relative w-full sm:max-w-md bg-[#FCFAF4] dark:bg-[#172033] rounded-t-2xl sm:rounded-2xl shadow-xl border border-slate-100 dark:border-[#334155] p-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] sm:pb-6"
      >
        <div className="flex items-start justify-between gap-4 mb-4">
          <h2 id={titleId} className="font-bold text-slate-900 dark:text-slate-100 text-base flex items-center gap-2">
            {icon}
            {title}
          </h2>
          <button
            type="button"
            data-dialog-close
            onClick={onClose}
            disabled={busy}
            aria-label={closeLabel}
            className="-mr-2 -mt-1 inline-flex items-center justify-center w-9 h-9 rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-[#334155] hover:text-slate-600 dark:hover:text-slate-300 transition-colors disabled:opacity-40"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

type ConfirmDialogProps = {
  open: boolean;
  title: ReactNode;
  description: ReactNode;
  confirmLabel: string;
  cancelLabel: string;
  onConfirm: () => void;
  onCancel: () => void;
  busy?: boolean;
  tone?: "primary" | "danger";
};

export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel,
  cancelLabel,
  onConfirm,
  onCancel,
  busy = false,
  tone = "primary",
}: ConfirmDialogProps) {
  const confirmCls =
    tone === "danger" ? "bg-rose-600 hover:bg-rose-700 text-white" : "bg-[#4F8EF7] hover:bg-[#3B76E6] text-white";
  return (
    <Dialog open={open} onClose={onCancel} title={title} busy={busy} closeLabel={cancelLabel}>
      <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">{description}</p>
      <div className="mt-6 flex flex-col-reverse sm:flex-row sm:justify-end gap-2">
        <button
          type="button"
          data-autofocus
          onClick={onCancel}
          disabled={busy}
          className="px-4 py-2.5 text-sm font-semibold rounded-xl text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-[#0f172a] hover:bg-slate-200 dark:hover:bg-[#334155] transition-colors disabled:opacity-50"
        >
          {cancelLabel}
        </button>
        <button
          type="button"
          onClick={onConfirm}
          disabled={busy}
          className={`px-4 py-2.5 text-sm font-semibold rounded-xl transition-colors disabled:opacity-60 inline-flex items-center justify-center gap-2 ${confirmCls}`}
        >
          {busy && <Loader2 className="w-4 h-4 animate-spin" />}
          {confirmLabel}
        </button>
      </div>
    </Dialog>
  );
}
