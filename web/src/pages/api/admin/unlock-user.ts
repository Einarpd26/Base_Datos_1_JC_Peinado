import type { NextApiRequest, NextApiResponse } from "next";
import { requireCallerAuth } from "@/utils/requireCallerAuth";
import { desbloquearCuentaAdmin } from "@/lib/lockout";
import { logger } from "@/lib/logger";

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const caller = await requireCallerAuth(req, res, "usuarios:gestionar");
  if (!caller) return;

  const { email } = (req.body ?? {}) as { email?: unknown };
  if (typeof email !== "string" || !email.trim()) {
    return res.status(400).json({ error: "El correo electrónico a desbloquear es requerido" });
  }

  try {
    const ok = await desbloquearCuentaAdmin(email, caller, req);
    if (!ok) {
      return res.status(500).json({ error: "No fue posible desbloquear la cuenta" });
    }

    return res.status(200).json({
      success: true,
      message: `La cuenta ${email.trim().toLowerCase()} fue desbloqueada exitosamente`,
    });
  } catch (err: unknown) {
    logger.error("Error en /api/admin/unlock-user:", err);
    return res.status(500).json({ error: "Error interno al desbloquear usuario" });
  }
}
