import type { ReactNode } from "react";
import { cn } from "@/utils/cn";

type AlertState = "success" | "error" | "info" | "warning";

const STATE_CLASSES: Record<AlertState, string> = {
  success: "bg-success-50 border-success-200 text-success-800",
  error: "bg-error-50 border-error-200 text-error-800",
  info: "bg-primary-50 border-primary-200 text-primary-800",
  warning: "bg-amber-50 border-amber-200 text-amber-900",
};

type AlertProps = {
  state?: AlertState;
  title?: string;
  children: ReactNode;
  onClose?: () => void;
};

export default function Alert({ state = "info", title, children, onClose }: AlertProps) {
  return (
    <div
      role={state === "error" ? "alert" : "status"}
      className={cn("w-full rounded-xl border-[1.5px] p-4", STATE_CLASSES[state])}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="space-y-0.5 text-sm">
          {title && <p className="font-semibold">{title}</p>}
          <div>{children}</div>
        </div>

        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar aviso"
            className="shrink-0 -m-1 rounded-md p-1 opacity-60 transition-opacity hover:opacity-100"
          >
            <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true">
              <path d="M6 6l12 12M18 6L6 18" strokeLinecap="round" />
            </svg>
          </button>
        )}
      </div>
    </div>
  );
}
