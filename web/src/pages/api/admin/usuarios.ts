import type { NextApiRequest, NextApiResponse } from "next";
import { requireCallerAuth } from "@/utils/requireCallerAuth";
import { createAdminClient, createRrhhAdminClient } from "@/lib/supabase/server";
import { registrarBitacoraDesdeSesion } from "@/lib/bitacora";
import { generateTempPassword, tempPasswordExpiry } from "@/utils/tempPassword";
import { evaluarEstadoBloqueo, type IntentosLoginRecord } from "@/utils/lockoutUtils";
import { logger } from "@/lib/logger";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  const caller = await requireCallerAuth(req, res, "usuarios:gestionar");
  if (!caller) return;

  const supabaseAdmin = createAdminClient();
  const supabaseRrhh = createRrhhAdminClient();

  if (req.method === "GET") {
    try {
      const [rolesRes, personasRes, userRolesRes, sucursalesRes, intentosRes, authUsersRes] = await Promise.all([
        supabaseAdmin.from("roles").select("id, codigo, nombre, descripcion, permisos").order("id"),
        supabaseRrhh
          .from("personas")
          .select("id, usuario_id, nombre_completo, nro_documento, email_personal, primer_nombre, apellido_paterno")
          .order("apellido_paterno", { ascending: true })
          .order("primer_nombre", { ascending: true }),
        supabaseAdmin.from("usuario_roles").select("id, persona_id, rol_id, alcance_tipo, sucursal_id"),
        supabaseRrhh.from("sucursales").select("id, nombre, ciudad").eq("activo", true).order("nombre"),
        supabaseAdmin.from("intentos_login").select("*"),
        supabaseAdmin.auth.admin.listUsers({ perPage: 200 }),
      ]);

      if (rolesRes.error) throw rolesRes.error;
      if (personasRes.error) throw personasRes.error;
      if (userRolesRes.error) throw userRolesRes.error;
      if (sucursalesRes.error) throw sucursalesRes.error;

      const roles = rolesRes.data ?? [];
      const rolesMap = new Map(roles.map((r) => [r.id, r]));
      const sucursales = sucursalesRes.data ?? [];
      const sucursalesMap = new Map(sucursales.map((s) => [s.id, s]));
      const authEmailMap = new Map(
        (authUsersRes.data?.users ?? []).map((u) => [u.id, u.email ?? ""])
      );

      // Agrupar intentos de login por email para detectar si la cuenta tiene algún bloqueo activo
      const intentosByEmail = new Map<string, IntentosLoginRecord[]>();
      for (const row of (intentosRes.data ?? []) as IntentosLoginRecord[]) {
        const key = row.email.toLowerCase();
        const list = intentosByEmail.get(key) ?? [];
        list.push(row);
        intentosByEmail.set(key, list);
      }

      const cuentas = [];
      const sinCuenta = [];

      for (const persona of personasRes.data ?? []) {
        if (!persona.usuario_id) {
          sinCuenta.push({
            id: persona.id,
            nombre_completo: persona.nombre_completo,
            nro_documento: persona.nro_documento,
            email_personal: persona.email_personal,
          });
          continue;
        }

        const emailCuenta = (authEmailMap.get(persona.usuario_id) || persona.email_personal || "").toLowerCase();
        const asignacionesRol = (userRolesRes.data ?? []).filter((ur) => ur.persona_id === persona.id);
        const rolPrincipal = asignacionesRol[0];
        const rolObj = rolPrincipal ? rolesMap.get(rolPrincipal.rol_id) : null;
        const sucObj = rolPrincipal?.sucursal_id ? sucursalesMap.get(rolPrincipal.sucursal_id) : null;

        const intentos = emailCuenta ? intentosByEmail.get(emailCuenta) ?? [] : [];
        let bloqueado = false;
        let estadoBloqueo: "LIBRE" | "BLOQUEO_TEMPORAL" | "BLOQUEO_PERMANENTE" = "LIBRE";
        let mensajeBloqueo: string | null = null;
        for (const intento of intentos) {
          const evalRes = evaluarEstadoBloqueo(intento);
          if (evalRes.bloqueado) {
            bloqueado = true;
            estadoBloqueo = evalRes.estado;
            mensajeBloqueo = evalRes.mensaje;
            break;
          }
        }

        cuentas.push({
          persona_id: persona.id,
          usuario_id: persona.usuario_id,
          nombre_completo: persona.nombre_completo,
          nro_documento: persona.nro_documento,
          email: emailCuenta,
          rol_id: rolPrincipal?.rol_id ?? null,
          rol_codigo: rolObj?.codigo ?? "SIN_ROL",
          rol_nombre: rolObj?.nombre ?? "Sin rol",
          alcance_tipo: rolPrincipal?.alcance_tipo ?? "GLOBAL",
          sucursal_id: rolPrincipal?.sucursal_id ?? null,
          sucursal_nombre: sucObj?.nombre ?? null,
          bloqueado,
          estado_bloqueo: estadoBloqueo,
          mensaje_bloqueo: mensajeBloqueo,
        });
      }

      return res.status(200).json({ roles, sucursales, cuentas, sinCuenta });
    } catch (err: unknown) {
      logger.error("Error en GET /api/admin/usuarios:", err);
      return res.status(500).json({ error: "Error al cargar cuentas y roles" });
    }
  }

  if (req.method === "POST") {
    try {
      const { persona_id, email, rol_id, alcance_tipo, sucursal_id } = (req.body ?? {}) as {
        persona_id?: number;
        email?: string;
        rol_id?: number;
        alcance_tipo?: "GLOBAL" | "SUCURSAL";
        sucursal_id?: number | null;
      };

      const cleanEmail = typeof email === "string" ? email.trim().toLowerCase() : "";
      if (!persona_id || !Number.isInteger(persona_id)) {
        return res.status(400).json({ error: "Debés seleccionar una persona válida." });
      }
      if (!EMAIL_RE.test(cleanEmail)) {
        return res.status(400).json({ error: "El correo electrónico no es válido." });
      }
      if (!rol_id || !Number.isInteger(rol_id)) {
        return res.status(400).json({ error: "Debés seleccionar un rol." });
      }

      const alcance = alcance_tipo === "SUCURSAL" ? "SUCURSAL" : "GLOBAL";
      const finalSucursalId = alcance === "SUCURSAL" ? Number(sucursal_id) || null : null;
      if (alcance === "SUCURSAL" && !finalSucursalId) {
        return res.status(400).json({ error: "El alcance SUCURSAL requiere seleccionar una sucursal." });
      }

      const { data: persona, error: pErr } = await supabaseRrhh
        .from("personas")
        .select("id, usuario_id, nombre_completo, email_personal")
        .eq("id", persona_id)
        .maybeSingle();

      if (pErr || !persona) {
        return res.status(404).json({ error: "Persona no encontrada." });
      }
      if (persona.usuario_id) {
        return res.status(409).json({ error: "Esta persona ya tiene una cuenta de acceso." });
      }

      const tempPassword = generateTempPassword();
      const expiresAt = tempPasswordExpiry();

      const { data: createdAuth, error: authErr } = await supabaseAdmin.auth.admin.createUser({
        email: cleanEmail,
        password: tempPassword,
        email_confirm: true,
        app_metadata: {
          must_change_password: true,
          temp_password_expires_at: expiresAt,
        },
      });

      if (authErr || !createdAuth.user) {
        logger.error("Error creando usuario en auth.users:", authErr);
        return res.status(409).json({
          error: authErr?.message?.includes("already")
            ? "Ese correo ya está registrado en el sistema de autenticación."
            : "No se pudo crear la cuenta en Supabase Auth.",
        });
      }

      const newAuthId = createdAuth.user.id;
      const { error: updatePersonaErr } = await supabaseRrhh
        .from("personas")
        .update({
          usuario_id: newAuthId,
          email_personal: persona.email_personal || cleanEmail,
        })
        .eq("id", persona.id);

      if (updatePersonaErr) {
        await supabaseAdmin.auth.admin.deleteUser(newAuthId);
        return res.status(500).json({ error: "No se pudo vincular la cuenta a la persona." });
      }

      const { error: roleErr } = await supabaseAdmin.from("usuario_roles").insert({
        persona_id: persona.id,
        rol_id,
        alcance_tipo: alcance,
        sucursal_id: finalSucursalId,
      });

      if (roleErr) {
        await supabaseRrhh.from("personas").update({ usuario_id: null }).eq("id", persona.id);
        await supabaseAdmin.auth.admin.deleteUser(newAuthId);
        return res.status(500).json({ error: "No se pudo asignar el rol al usuario." });
      }

      await registrarBitacoraDesdeSesion(
        caller,
        "ACCESOS",
        "INVITAR_USUARIO",
        `Acceso creado para ${persona.nombre_completo} (${cleanEmail})`,
        req,
        { persona_id: persona.id, email: cleanEmail, rol_id, alcance_tipo: alcance, sucursal_id: finalSucursalId }
      );

      return res.status(201).json({
        success: true,
        email: cleanEmail,
        tempPassword,
        expiresAt,
      });
    } catch (err: unknown) {
      logger.error("Error en POST /api/admin/usuarios:", err);
      return res.status(500).json({ error: "Error interno creando cuenta de usuario." });
    }
  }

  if (req.method === "PATCH") {
    try {
      const { persona_id, accion, rol_id, alcance_tipo, sucursal_id } = (req.body ?? {}) as {
        persona_id?: number;
        accion?: "cambiar_rol" | "revocar";
        rol_id?: number;
        alcance_tipo?: "GLOBAL" | "SUCURSAL";
        sucursal_id?: number | null;
      };

      if (!persona_id || !Number.isInteger(persona_id)) {
        return res.status(400).json({ error: "persona_id inválido" });
      }

      const { data: persona, error: pErr } = await supabaseRrhh
        .from("personas")
        .select("id, usuario_id, nombre_completo, email_personal")
        .eq("id", persona_id)
        .maybeSingle();

      if (pErr || !persona || !persona.usuario_id) {
        return res.status(404).json({ error: "Cuenta no encontrada." });
      }

      if (accion === "revocar") {
        if (persona.id === caller.id_persona) {
          return res.status(400).json({ error: "No podés revocar tu propio acceso mientras estás conectado." });
        }

        await supabaseAdmin.from("usuario_roles").delete().eq("persona_id", persona.id);
        await supabaseRrhh.from("personas").update({ usuario_id: null }).eq("id", persona.id);
        await supabaseAdmin.auth.admin.deleteUser(persona.usuario_id);

        await registrarBitacoraDesdeSesion(
          caller,
          "ACCESOS",
          "REVOCAR_ACCESO",
          `Acceso web revocado para ${persona.nombre_completo}`,
          req,
          { persona_id: persona.id }
        );

        return res.status(200).json({ success: true });
      }

      if (!rol_id || !Number.isInteger(rol_id)) {
        return res.status(400).json({ error: "rol_id es requerido para cambiar el rol." });
      }
      const alcance = alcance_tipo === "SUCURSAL" ? "SUCURSAL" : "GLOBAL";
      const finalSucursalId = alcance === "SUCURSAL" ? Number(sucursal_id) || null : null;
      if (alcance === "SUCURSAL" && !finalSucursalId) {
        return res.status(400).json({ error: "El alcance SUCURSAL requiere seleccionar una sucursal." });
      }

      await supabaseAdmin.from("usuario_roles").delete().eq("persona_id", persona.id);
      const { error: insertErr } = await supabaseAdmin.from("usuario_roles").insert({
        persona_id: persona.id,
        rol_id,
        alcance_tipo: alcance,
        sucursal_id: finalSucursalId,
      });

      if (insertErr) {
        return res.status(500).json({ error: "No se pudo actualizar el rol." });
      }

      await registrarBitacoraDesdeSesion(
        caller,
        "ACCESOS",
        "ACTUALIZAR_ROL_USUARIO",
        `Rol actualizado para ${persona.nombre_completo}`,
        req,
        { persona_id: persona.id, rol_id, alcance_tipo: alcance, sucursal_id: finalSucursalId }
      );

      return res.status(200).json({ success: true });
    } catch (err: unknown) {
      logger.error("Error en PATCH /api/admin/usuarios:", err);
      return res.status(500).json({ error: "Error actualizando usuario." });
    }
  }

  return res.status(405).json({ error: "Method not allowed" });
}
