"use client";

import Link from "next/link";
import { useRouter } from "next/router";
import { useEffect, useState, type FormEvent } from "react";
import { createClient } from "@/lib/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import Alert from "@/components/ui/Alert";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import AuthLayout from "@/components/layout/AuthLayout";
import { validateLoginForm, type LoginFormErrors } from "@/utils/authValidation";
import { logAuthEvent } from "@/utils/logAuthEvent";
import { logger } from "@/lib/logger";

const LOGIN_ERROR_MESSAGES: Record<string, string> = {
  invalid_credentials: "Correo o contraseña incorrectos.",
  invalid_grant: "Correo o contraseña incorrectos.",
  email_not_confirmed: "Todavía no se confirmó tu correo electrónico.",
  user_not_found: "No existe una cuenta con ese correo electrónico.",
  temp_password_expired:
    "Tu contraseña temporal expiró. Solicita a un administrador que te genere un nuevo acceso.",
  "pkce-failed": "La autenticación no pudo completarse. Inténtalo de nuevo.",
  access_denied: "Acceso denegado. Inténtalo de nuevo.",
};

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fieldErrors, setFieldErrors] = useState<LoginFormErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [dismissedQueryError, setDismissedQueryError] = useState(false);
  const [loading, setLoading] = useState(false);
  const router = useRouter();
  const { user, isLoading: authLoading, refreshUser } = useAuth();

  useEffect(() => {
    if (!authLoading && user) {
      router.replace("/").catch((err: unknown) => {
        logger.error("Error redirigiendo usuario autenticado:", err);
      });
    }
  }, [authLoading, user, router]);

  const queryError = typeof router.query.error === "string" ? router.query.error : null;
  const error =
    formError ??
    (!dismissedQueryError && queryError
      ? LOGIN_ERROR_MESSAGES[queryError] ?? "La autenticación no pudo completarse. Inténtalo de nuevo."
      : null);

  const handleCloseError = () => {
    setFormError(null);
    setDismissedQueryError(true);
  };

  const handleLogin = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setDismissedQueryError(false);

    const validation = validateLoginForm(email, password);
    if (!validation.isValid) {
      setFieldErrors(validation.errors);
      return;
    }

    setFieldErrors({});
    setLoading(true);

    try {
      const loginRes = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: validation.trimmedEmail, password }),
      });

      if (!loginRes.ok) {
        let body: { error?: string; code?: string } = {};
        try {
          body = (await loginRes.json()) as { error?: string; code?: string };
        } catch (parseErr: unknown) {
          logger.error("Respuesta de /api/auth/login sin JSON válido:", parseErr);
        }
        const isCredentialOrLock =
          body.code === "invalid_credentials" ||
          body.code === "account_locked" ||
          body.code === "ip_rate_limited";
        setFormError(
          isCredentialOrLock
            ? body.error ?? "Correo o contraseña incorrectos."
            : LOGIN_ERROR_MESSAGES[body.code ?? ""] ?? "Ocurrió un error al iniciar sesión."
        );
        setLoading(false);
        return;
      }

      const supabase = createClient();
      const result = await refreshUser();
      if (!result.success) {
        await logAuthEvent({
          accion: "LOGIN_RECHAZADO",
          razon: result.error ?? "Verificación de perfil fallida",
        });
        await supabase.auth.signOut();
        setLoading(false);
        setFormError(result.error ?? "No fue posible verificar tu perfil en el sistema.");
        return;
      }

      await router.replace("/");
    } catch (err: unknown) {
      logger.error("Error durante el inicio de sesión:", err);
      setFormError("Ocurrió un error inesperado al iniciar sesión.");
      setLoading(false);
    }
  };

  return (
    <AuthLayout
      title="Sistema de Gestión RRHH"
      subtitle="Proyecto Final INF-312 Base de Datos I · UAGRM"
    >
      {error && (
        <Alert state="error" onClose={handleCloseError}>
          {error}
        </Alert>
      )}

      <form
        onSubmit={(e) => {
          handleLogin(e).catch((err: unknown) => {
            logger.error("Error no controlado en handleLogin:", err);
          });
        }}
        className="w-full space-y-4"
        noValidate
      >
        <Input
          label="Correo Electrónico"
          type="email"
          value={email}
          error={fieldErrors.email}
          onChange={(e) => {
            setEmail(e.target.value);
            if (fieldErrors.email) setFieldErrors((prev) => ({ ...prev, email: undefined }));
          }}
          placeholder="gerencia@carameloswatts.com"
          autoComplete="email"
          required
        />

        <Input
          label="Contraseña"
          type="password"
          value={password}
          error={fieldErrors.password}
          onChange={(e) => {
            setPassword(e.target.value);
            if (fieldErrors.password) setFieldErrors((prev) => ({ ...prev, password: undefined }));
          }}
          placeholder="••••••••"
          autoComplete="current-password"
          required
          showPasswordToggle
        />

        <Button type="submit" size="lg" isLoading={loading}>
          Iniciar Sesión
        </Button>
      </form>

      <Link
        href="/auth/forgot-password"
        className="text-sm font-medium text-primary-600 transition-colors hover:text-primary-700"
      >
        ¿Olvidaste tu contraseña?
      </Link>

      <div className="w-full rounded-xl border border-gray-100 bg-gray-50 p-3 text-xs text-gray-600">
        <p className="font-semibold text-gray-800">Cuentas demo (clave: Password123!):</p>
        <ul className="mt-1 space-y-0.5 font-mono text-[11px]">
          <li>gerencia@carameloswatts.com (Total)</li>
          <li>rrhh@carameloswatts.com (Jefe RRHH)</li>
          <li>asistente@carameloswatts.com (Operativo)</li>
          <li>colaborador@carameloswatts.com (Lectura)</li>
        </ul>
      </div>
    </AuthLayout>
  );
}
