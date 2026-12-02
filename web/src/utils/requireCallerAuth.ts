import type { NextApiRequest, NextApiResponse } from "next";
import {
  createAdminClient,
  createRrhhAdminClient,
  createServerClientForReqRes,
} from "@/lib/supabase/server";
import {
  getPasswordChangeState,
  PASSWORD_CHANGE_REQUIRED,
  TEMP_PASSWORD_EXPIRED,
} from "@/utils/passwordChange";
import type { AlcanceTipo, RolActivo, UserSession } from "@/types";

interface UsuarioRolRow {
  id: number;
  rol_id: number;
  alcance_tipo: string;
  sucursal_id: number | null;
  roles:
    | { id: number; codigo: string; nombre: string; permisos: string[] }
    | { id: number; codigo: string; nombre: string; permisos: string[] }[]
    | null;
}

/**
 * Resuelve la sesión completa de un usuario autenticado cruzando:
 * 1) auth.users (cookie HttpOnly)
 * 2) rrhh.personas (por usuario_id, usando createRrhhAdminClient)
 * 3) public.usuario_roles + public.roles (por persona_id, usando createAdminClient)
 *
 * Se consultan los esquemas por separado para no depender de joins cross-schema en PostgREST.
 */
export async function resolveUserSessionByAuthUser(
  authUserId: string,
  authEmail: string
): Promise<UserSession | null> {
  const supabaseRrhh = createRrhhAdminClient();
  const supabaseAdmin = createAdminClient();

  const { data: persona, error: personaError } = await supabaseRrhh
    .from("personas")
    .select("id, nro_documento, primer_nombre, apellido_paterno, nombre_completo, email_personal")
    .eq("usuario_id", authUserId)
    .maybeSingle();

  if (personaError || !persona) {
    return null;
  }

  const { data: rolesRows, error: rolesError } = await supabaseAdmin
    .from("usuario_roles")
    .select("id, rol_id, alcance_tipo, sucursal_id, roles ( id, codigo, nombre, permisos )")
    .eq("persona_id", persona.id);

  if (rolesError || !rolesRows || rolesRows.length === 0) {
    return null;
  }

  const typedRows = rolesRows as unknown as UsuarioRolRow[];
  const roles: RolActivo[] = typedRows.map((row) => {
    const roleObj = Array.isArray(row.roles) ? row.roles[0] : row.roles;
    return {
      id_rol: roleObj?.id ?? row.rol_id,
      codigo: roleObj?.codigo ?? "SIN_ROL",
      nombre: roleObj?.nombre ?? "Sin Rol",
      permisos: roleObj?.permisos ?? [],
      alcance_tipo: (row.alcance_tipo === "SUCURSAL" ? "SUCURSAL" : "GLOBAL") as AlcanceTipo,
      sucursal_id: row.sucursal_id ?? null,
    };
  });

  const allPermisos = [...new Set(roles.flatMap((r) => r.permisos))];
  const primaryRole = roles[0];

  return {
    id_persona: persona.id,
    auth_user_id: authUserId,
    nro_documento: persona.nro_documento,
    nombres: persona.primer_nombre,
    apellidos: persona.apellido_paterno,
    nombre_completo: persona.nombre_completo ?? `${persona.primer_nombre} ${persona.apellido_paterno}`,
    email: authEmail || persona.email_personal || "",
    rol_codigo: primaryRole.codigo,
    rol_nombre: primaryRole.nombre,
    alcance_tipo: primaryRole.alcance_tipo,
    sucursal_id: primaryRole.sucursal_id,
    permisos: allPermisos,
    roles,
  };
}

export async function requireCallerAuth(
  req: NextApiRequest,
  res: NextApiResponse,
  requiredPermission?: string
): Promise<UserSession | null> {
  const supabase = createServerClientForReqRes(req, res);
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    res.status(401).json({ error: "No autenticado" });
    return null;
  }

  const pwState = getPasswordChangeState(user.app_metadata);
  if (pwState === "expired") {
    res.status(403).json({ error: "La contraseña temporal expiró", code: TEMP_PASSWORD_EXPIRED });
    return null;
  }
  if (pwState === "required") {
    res.status(403).json({ error: "Debés cambiar tu contraseña temporal", code: PASSWORD_CHANGE_REQUIRED });
    return null;
  }

  const session = await resolveUserSessionByAuthUser(user.id, user.email ?? "");
  if (!session) {
    res.status(403).json({ error: "Usuario sin perfil o rol asignado" });
    return null;
  }

  if (requiredPermission && !session.permisos.includes(requiredPermission)) {
    res.status(403).json({ error: `Sin permiso suficiente (${requiredPermission})` });
    return null;
  }

  return session;
}
