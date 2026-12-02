"use client";

import type { ReactNode } from "react";
import Button from "./Button";
import { useEscapeKey } from "@/hooks/useEscapeKey";

interface ModalConfirmacionProps {
  abierto: boolean;
  titulo: string;
  children: ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  variante?: "danger" | "primary";
  cargando?: boolean;
  onConfirmar: () => void;
  onCancelar: () => void;
}

export function ModalConfirmacion({
  abierto,
  titulo,
  children,
  confirmLabel = "Confirmar",
  cancelLabel = "Cancelar",
  variante = "danger",
  cargando = false,
  onConfirmar,
  onCancelar,
}: ModalConfirmacionProps) {
  useEscapeKey(onCancelar, abierto && !cargando);

  if (!abierto) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-label={titulo}
        className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl"
      >
        <h3 className="text-base font-bold text-gray-900">{titulo}</h3>
        <div className="mt-2 space-y-2 text-sm text-gray-600">{children}</div>
        <div className="mt-5 flex justify-end gap-2">
          <Button type="button" variant="secondary" onClick={onCancelar} disabled={cargando}>
            {cancelLabel}
          </Button>
          <Button type="button" variant={variante} isLoading={cargando} onClick={onConfirmar}>
            {confirmLabel}
          </Button>
        </div>
      </div>
    </div>
  );
}
