import type { NextApiRequest } from "next";
import { createAdminClient } from "@/lib/supabase/server";
import type { UserSession } from "@/types";
import type { Json } from "@/types/database";
import { getClientIp, getClientUserAgent, formatToUtcString } from "@/utils/bitacoraUtils";
import { logger } from "@/lib/logger";

export { getClientIp, getClientUserAgent, formatToUtcString };

export type ModuloBitacora =
  | "AUTENTICACION"
  | "ACCESOS"
  | "CATALOGOS"
  | "PERSONAS"
  | "ASIGNACIONES"
  | "COMPENSACIONES";

export interface RegistrarBitacoraParams {
  persona_id?: number | null;
  auth_user_id?: string | null;
  usuario_email: string;
  usuario_rol?: string | null;
  modulo: ModuloBitacora;
  accion: string;
  descripcion: string;
  direccion_ip?: string | null;
  user_agent?: string | null;
  detalles_json?: Record<string, unknown> | null;
  created_at?: string;
}

export async function registrarBitacora(
  params: RegistrarBitacoraParams,
  req?: NextApiRequest
): Promise<boolean> {
  try {
    const supabase = createAdminClient();
    const direccion_ip = params.direccion_ip ?? (req ? getClientIp(req) : null);
    const user_agent = params.user_agent ?? (req ? getClientUserAgent(req) : null);
    const createdAtUtc = params.created_at ?? new Date().toISOString();

    const { error } = await supabase.from("bitacora").insert({
      persona_id: params.persona_id ?? null,
      auth_user_id: params.auth_user_id ?? null,
      usuario_email: params.usuario_email,
      usuario_rol: params.usuario_rol ?? null,
      modulo: params.modulo,
      accion: params.accion,
      descripcion: params.descripcion,
      direccion_ip,
      user_agent,
      detalles_json: (params.detalles_json ?? {}) as unknown as NonNullable<Json>,
      created_at: createdAtUtc,
    });

    if (error) {
      logger.error("Error insertando evento en bitácora:", error);
      return false;
    }

    return true;
  } catch (err: unknown) {
    logger.error("Excepción no controlada en registrarBitacora:", err);
    return false;
  }
}

export async function registrarBitacoraDesdeSesion(
  session: UserSession,
  modulo: ModuloBitacora,
  accion: string,
  descripcion: string,
  req?: NextApiRequest,
  detalles?: Record<string, unknown>
): Promise<boolean> {
  return registrarBitacora(
    {
      persona_id: session.id_persona,
      auth_user_id: session.auth_user_id,
      usuario_email: session.email,
      usuario_rol: session.rol_codigo,
      modulo,
      accion,
      descripcion,
      detalles_json: detalles,
    },
    req
  );
}
