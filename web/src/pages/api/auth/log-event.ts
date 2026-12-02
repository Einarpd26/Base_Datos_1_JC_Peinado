import type { NextApiRequest, NextApiResponse } from "next";
import { createAdminClient, createServerClientForReqRes } from "@/lib/supabase/server";
import { getPasswordChangeState, isRecoverySession } from "@/utils/passwordChange";
import { resolveUserSessionByAuthUser } from "@/utils/requireCallerAuth";
import { registrarBitacora } from "@/lib/bitacora";
import { registrarExitoLogin } from "@/lib/lockout";
import { logger } from "@/lib/logger";

const ACCIONES_PERMITIDAS = ["CIERRE_SESION", "RECUPERACION_PASSWORD", "LOGIN_RECHAZADO"] as const;

type LogAuthBody = {
  accion: (typeof ACCIONES_PERMITIDAS)[number];
  razon?: string;
  detalles?: Record<string, unknown>;
};

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  try {
    const { accion, razon, detalles } = (req.body ?? {}) as LogAuthBody;

    if (!accion || !ACCIONES_PERMITIDAS.includes(accion)) {
      return res.status(400).json({ error: "Acción de autenticación inválida" });
    }

    const supabase = createServerClientForReqRes(req, res);
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return res.status(401).json({ error: "No autenticado" });
    }

    const sessionProfile = await resolveUserSessionByAuthUser(user.id, user.email ?? "");
    const idPersona = sessionProfile?.id_persona ?? null;
    const userEmail = sessionProfile?.email || user.email?.toLowerCase() || "desconocido@carameloswatts.com";
    const userRol = sessionProfile?.rol_codigo ?? null;

    if (accion === "RECUPERACION_PASSWORD") {
      await registrarExitoLogin(userEmail);

      if (getPasswordChangeState(user.app_metadata) === "required") {
        const {
          data: { session },
        } = await supabase.auth.getSession();
        if (isRecoverySession(session?.access_token)) {
          const { error: clearError } = await createAdminClient().auth.admin.updateUserById(user.id, {
            app_metadata: { must_change_password: false, temp_password_expires_at: null },
          });
          if (clearError) {
            logger.error("Error limpiando el cambio obligatorio tras la recuperación:", clearError);
          }
        }
      }
    }

    let descripcion = "";
    if (accion === "LOGIN_RECHAZADO") {
      descripcion = "Inicio de sesión rechazado tras validar el perfil de la cuenta";
    } else if (accion === "RECUPERACION_PASSWORD") {
      descripcion = "Contraseña restablecida exitosamente mediante flujo de recuperación";
    } else {
      descripcion = "Cierre de sesión finalizado por el usuario";
    }

    await registrarBitacora(
      {
        persona_id: idPersona,
        auth_user_id: user.id,
        usuario_email: userEmail,
        usuario_rol: userRol,
        modulo: "AUTENTICACION",
        accion,
        descripcion,
        detalles_json: detalles ?? (razon ? { razon } : null),
      },
      req
    );

    return res.status(200).json({ success: true });
  } catch (err: unknown) {
    logger.error("Error registrando evento de autenticación en bitácora:", err);
    return res.status(500).json({ error: "Error al registrar evento de auditoría" });
  }
}
