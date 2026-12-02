import type { NextApiRequest, NextApiResponse } from "next";
import { createServerClientForReqRes } from "@/lib/supabase/server";
import { getPasswordChangeState, TEMP_PASSWORD_EXPIRED } from "@/utils/passwordChange";
import { resolveUserSessionByAuthUser } from "@/utils/requireCallerAuth";
import { logger } from "@/lib/logger";

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== "GET") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  try {
    const supabase = createServerClientForReqRes(req, res);
    const {
      data: { user },
      error,
    } = await supabase.auth.getUser();

    if (error || !user) {
      return res.status(401).json({ error: "No autenticado" });
    }

    if (getPasswordChangeState(user.app_metadata) === "expired") {
      return res.status(403).json({ error: "La contraseña temporal expiró", code: TEMP_PASSWORD_EXPIRED });
    }

    const userSession = await resolveUserSessionByAuthUser(user.id, user.email ?? "");
    if (!userSession) {
      return res.status(403).json({ error: "Usuario sin perfil asignado" });
    }

    return res.status(200).json({ user: userSession });
  } catch (err: unknown) {
    logger.error("Error en /api/auth/me:", err);
    return res.status(500).json({ error: "Error interno del servidor" });
  }
}
