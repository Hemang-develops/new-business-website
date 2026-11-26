import { createContext, useCallback, useContext, useLayoutEffect, useMemo, useRef, useState } from "react";
import { CheckCircle2, Info, TriangleAlert, X } from "lucide-react";

const ToastContext = createContext(null);

const toastStyles = {
  success: {
    icon: CheckCircle2,
    className: "border-[var(--site-border)] bg-[var(--site-surface)] text-[var(--site-text)]",
  },
  error: {
    icon: TriangleAlert,
    className: "border-[var(--site-brand-accent)]/25 bg-[var(--site-surface)] text-[var(--site-brand-accent-text)]",
  },
  info: {
    icon: Info,
    className: "border-[var(--site-border)] bg-[var(--site-background)] text-[var(--site-text)]",
  },
};

export const ToastProvider = ({ children }) => {
  const [toasts, setToasts] = useState([]);
  const timeoutMapRef = useRef(new Map());
  const toastLayerRef = useRef(null);

  useLayoutEffect(() => {
    const toastLayer = toastLayerRef.current;
    if (!toastLayer) return;

    if (!toastLayer.showPopover) {
      toastLayer.removeAttribute("popover");
      return;
    }

    try {
      if (toasts.length && !toastLayer.matches(":popover-open")) toastLayer.showPopover();
      if (!toasts.length && toastLayer.matches(":popover-open")) toastLayer.hidePopover();
    } catch {
      toastLayer.removeAttribute("popover");
    }
  }, [toasts.length]);

  const removeToast = useCallback((id) => {
    const timeoutId = timeoutMapRef.current.get(id);
    if (timeoutId) {
      clearTimeout(timeoutId);
      timeoutMapRef.current.delete(id);
    }
    setToasts((previous) => previous.filter((toast) => toast.id !== id));
  }, []);

  const pushToast = useCallback(
    ({ title, message, type = "info", duration = 4200 }) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
      setToasts((previous) => [...previous, { id, title, message, type }]);
      const timeoutId = window.setTimeout(() => removeToast(id), duration);
      timeoutMapRef.current.set(id, timeoutId);
      return id;
    },
    [removeToast],
  );

  const value = useMemo(
    () => ({
      pushToast,
      success: (message, title = "Done") => pushToast({ title, message, type: "success" }),
      error: (message, title = "Attention") => pushToast({ title, message, type: "error" }),
      info: (message, title = "Note") => pushToast({ title, message, type: "info" }),
      removeToast,
    }),
    [pushToast, removeToast],
  );

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div
        ref={toastLayerRef}
        popover="manual"
        className="pointer-events-none fixed left-auto right-4 top-4 z-[2147483647] m-0 flex w-full max-w-sm flex-col gap-3 overflow-visible border-0 bg-transparent p-0 text-inherit outline-none sm:right-6 sm:top-6"
      >
        {toasts.map((toast) => {
          const config = toastStyles[toast.type] || toastStyles.info;
          const Icon = config.icon;
          return (
            <div
              key={toast.id}
              className={`pointer-events-auto rounded-2xl border p-4 shadow-lg ${config.className}`}
              role="status"
              aria-live="polite"
            >
              <div className="flex items-start gap-3">
                <Icon className="mt-0.5 h-5 w-5 shrink-0" />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold">{toast.title}</p>
                  <p className="mt-1 text-sm leading-relaxed opacity-90">{toast.message}</p>
                </div>
                <button
                  type="button"
                  onClick={() => removeToast(toast.id)}
                  className="rounded-full p-1 text-[var(--site-text-muted)] transition hover:bg-[var(--site-brand-primary)]/15 hover:text-[var(--site-text)]"
                  aria-label="Dismiss notification"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
};

export const useToast = () => {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error("useToast must be used inside ToastProvider.");
  }
  return context;
};
