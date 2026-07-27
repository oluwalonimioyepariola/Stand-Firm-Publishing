"use client";

import { useCallback } from "react";
import { Toaster, toast as sonnerToast } from "sonner";
import { CheckCircle2, Info, XCircle } from "lucide-react";

type ToastType = "success" | "error" | "info";

export function ToastProvider({ children }: { children: React.ReactNode }) {
  return (
    <>
      {children}
      <Toaster
        position="bottom-right"
        gap={10}
        offset={20}
        toastOptions={{
          unstyled: true,
          classNames: {
            toast:
              "flex w-full items-start gap-3 rounded-lg border border-line-strong bg-ink-800 px-4 py-3.5 shadow-pop",
            title: "font-sans text-[0.875rem] leading-snug text-fg",
            description: "font-sans text-[0.8125rem] text-fg-muted",
            actionButton: "text-brass-300 text-xs font-medium",
          },
        }}
        icons={{
          success: <CheckCircle2 className="mt-px size-4 shrink-0 text-ok" />,
          error: <XCircle className="mt-px size-4 shrink-0 text-bad" />,
          info: <Info className="mt-px size-4 shrink-0 text-brass-400" />,
        }}
      />
    </>
  );
}

/** Kept as a hook so existing call sites (`const { toast } = useToast()`) work. */
export function useToast() {
  const toast = useCallback((message: string, type: ToastType = "success") => {
    if (type === "error") return sonnerToast.error(message);
    if (type === "info") return sonnerToast.info(message);
    return sonnerToast.success(message);
  }, []);

  return { toast };
}

export { sonnerToast as toast };
