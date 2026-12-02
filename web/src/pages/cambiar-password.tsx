"use client";

import { useRouter } from "next/router";
import { useState, type FormEvent } from "react";
import { createClient } from "@/lib/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import Alert from "@/components/ui/Alert";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import AuthLayout from "@/components/layout/AuthLayout";
import { logger } from "@/lib/logger";
import { validatePassword } from "@/utils/passwordPolicy";

export default function CambiarPasswordPage() {
  const router = useRouter();
  const { refreshUser } = useAuth();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    const validation = validatePassword(password);
    if (!validation.valid) {
      setError(`La contraseña no cumple los requisitos: ${validation.errors.join(", ").toLowerCase()}.`);
      return;
    }
    if (password !== confirm) {
      setError("Las contraseñas no coinciden.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/auth/change-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      const data = await res.json();

      if (!res.ok) {
        if (data.code === "TEMP_PASSWORD_EXPIRED") {
          await router.replace("/login?error=temp_password_expired");
          return;
        }
        setError(data.error ?? "No se pudo actualizar la contraseña.");
        return;
      }

      const supabase = createClient();
      const { error: refreshError } = await supabase.auth.refreshSession();
      if (refreshError) {
        await supabase.auth.signOut();
        await router.replace("/login");
        return;
      }
      await refreshUser();
      await router.replace("/");
    } catch {
      setError("Error de conexión. Intentá de nuevo.");
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    await createClient().auth.signOut();
    await router.push("/login");
  };

  return (
    <AuthLayout
      title="Definí tu nueva contraseña"
      subtitle="Por seguridad, reemplazá la contraseña temporal antes de continuar."
    >
      {error && (
        <Alert state="error" onClose={() => setError(null)}>
          {error}
        </Alert>
      )}

      <form
        onSubmit={(e) => {
          handleSubmit(e).catch((err: unknown) => logger.error("Error cambiando contraseña temporal:", err));
        }}
        className="w-full space-y-4"
        noValidate
      >
        <Input
          label="Nueva contraseña"
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="••••••••"
          autoComplete="new-password"
          required
          showPasswordToggle
        />
        <Input
          label="Confirmar contraseña"
          type="password"
          value={confirm}
          onChange={(e) => setConfirm(e.target.value)}
          placeholder="••••••••"
          autoComplete="new-password"
          required
          showPasswordToggle
        />
        <p className="text-xs text-gray-500">
          Mínimo 8 caracteres, con mayúscula, minúscula y número.
        </p>

        <Button type="submit" size="lg" isLoading={loading}>
          Guardar contraseña
        </Button>
      </form>

      <button
        type="button"
        onClick={() => void handleLogout()}
        className="text-sm font-medium text-primary-600 transition-colors hover:text-primary-700"
      >
        Cerrar sesión
      </button>
    </AuthLayout>
  );
}
