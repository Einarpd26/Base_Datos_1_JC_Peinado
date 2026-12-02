"use client";

import { useId, type SelectHTMLAttributes } from "react";
import { cn } from "@/utils/cn";

type SelectProps = SelectHTMLAttributes<HTMLSelectElement> & {
  label: string;
  error?: string;
  compact?: boolean;
};

export default function Select({
  label,
  error,
  compact = false,
  className = "",
  children,
  ...rest
}: SelectProps) {
  const selectId = useId();

  return (
    <div>
      <label
        htmlFor={selectId}
        className={cn(
          "mb-1 block font-semibold uppercase tracking-[0.08em] text-gray-500",
          compact ? "text-[10px]" : "text-xs"
        )}
      >
        {label}
        {rest.required && <span className="ml-0.5 text-primary-600">*</span>}
      </label>

      <select
        id={selectId}
        aria-invalid={error ? true : undefined}
        className={cn(
          "w-full rounded-input border-[1.5px] bg-white px-3.5 py-2.5 text-sm text-gray-900 transition-[border-color,box-shadow] duration-150 focus:outline-none disabled:bg-gray-50 disabled:text-gray-500",
          error
            ? "border-error-500 focus:border-error-500 focus:shadow-[0_0_0_3px_rgba(239,68,68,.15)]"
            : "border-gray-200 focus:border-primary-600 focus:shadow-[0_0_0_3px_rgba(220,38,38,.15)]",
          className
        )}
        {...rest}
      >
        {children}
      </select>

      {error && <p className="mt-1 text-xs text-error-500">{error}</p>}
    </div>
  );
}
