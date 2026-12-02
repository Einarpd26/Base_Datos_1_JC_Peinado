import type { NextApiRequest, NextApiResponse } from "next";
import { requireCallerAuth } from "@/utils/requireCallerAuth";
import { createRrhhAdminClient } from "@/lib/supabase/server";
import { parsePersonaPayload } from "./index";
import { mapPgError } from "@/utils/pgErrors";
import { registrarBitacoraDesdeSesion } from "@/lib/bitacora";
import { logger } from "@/lib/logger";

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  const id = Number(req.query.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ error: "ID de persona inválido" });
  }

  const supabaseRrhh = createRrhhAdminClient();

  if (req.method === "GET") {
    const caller = await requireCallerAuth(req, res, "personas:ver");
    if (!caller) return;

    try {
      const [personaRes, asignacionesRes, cargosRes, deptosRes, areasRes, sucursalesRes] =
        await Promise.all([
          supabaseRrhh.from("personas").select("*").eq("id", id).maybeSingle(),
          supabaseRrhh
            .from("asignaciones_laborales")
            .select("*")
            .eq("persona_id", id)
            .order("fecha_inicio", { ascending: false })
            .order("id", { ascending: false }),
          supabaseRrhh.from("cargos").select("id, nombre"),
          supabaseRrhh.from("departamentos").select("id, nombre"),
          supabaseRrhh.from("areas").select("id, nombre"),
          supabaseRrhh.from("sucursales").select("id, nombre"),
        ]);

      if (personaRes.error) throw personaRes.error;
      if (!personaRes.data) {
        return res.status(404).json({ error: "Persona no encontrada" });
      }
      if (asignacionesRes.error) throw asignacionesRes.error;

      const cargosMap = new Map((cargosRes.data ?? []).map((c) => [c.id, c.nombre]));
      const deptosMap = new Map((deptosRes.data ?? []).map((d) => [d.id, d.nombre]));
      const areasMap = new Map((areasRes.data ?? []).map((a) => [a.id, a.nombre]));
      const sucursalesMap = new Map((sucursalesRes.data ?? []).map((s) => [s.id, s.nombre]));

      const asignaciones = (asignacionesRes.data ?? []).map((a) => ({
        ...a,
        cargo_nombre: cargosMap.get(a.cargo_id) ?? "",
        departamento_nombre: deptosMap.get(a.departamento_id) ?? "",
        area_nombre: a.area_id ? areasMap.get(a.area_id) ?? null : null,
        sucursal_nombre: sucursalesMap.get(a.sucursal_id) ?? "",
      }));

      const asigIds = asignaciones.map((a) => a.id);
      let compensaciones: unknown[] = [];
      if (asigIds.length > 0) {
        const compRes = await supabaseRrhh
          .from("compensaciones")
          .select("*")
          .in("asignacion_laboral_id", asigIds)
          .order("fecha_inicio", { ascending: false })
          .order("id", { ascending: false });
        if (compRes.error) throw compRes.error;
        compensaciones = compRes.data ?? [];
      }

      return res.status(200).json({
        persona: personaRes.data,
        asignaciones,
        compensaciones,
      });
    } catch (err: unknown) {
      logger.error("Error en GET /api/rrhh/personas/[id]:", err);
      return res.status(500).json({ error: "Error al cargar el legajo de la persona" });
    }
  }

  if (req.method === "PATCH") {
    const caller = await requireCallerAuth(req, res, "personas:gestionar");
    if (!caller) return;

    const parsed = parsePersonaPayload((req.body ?? {}) as Record<string, unknown>);
    if (!parsed.ok) {
      return res.status(422).json({ error: parsed.error });
    }

    const { data, error } = await supabaseRrhh
      .from("personas")
      .update(parsed.data)
      .eq("id", id)
      .select("*")
      .single();

    if (error) {
      const mapped = mapPgError(error, "Error al actualizar los datos de la persona");
      return res.status(mapped.status).json({ error: mapped.error, sqlRule: mapped.sqlRule });
    }

    await registrarBitacoraDesdeSesion(
      caller,
      "PERSONAS",
      "EDITAR_PERSONA",
      `Legajo actualizado: ${data.nombre_completo}`,
      req,
      { persona_id: id }
    );

    return res.status(200).json(data);
  }

  if (req.method === "DELETE") {
    const caller = await requireCallerAuth(req, res, "personas:gestionar");
    if (!caller) return;

    const { error } = await supabaseRrhh.from("personas").delete().eq("id", id);
    if (error) {
      const mapped = mapPgError(error, "Error al eliminar la persona");
      return res.status(mapped.status).json({ error: mapped.error, sqlRule: mapped.sqlRule });
    }

    await registrarBitacoraDesdeSesion(
      caller,
      "PERSONAS",
      "ELIMINAR_PERSONA",
      `Persona #${id} eliminada del registro`,
      req,
      { persona_id: id }
    );

    return res.status(200).json({ success: true });
  }

  return res.status(405).json({ error: "Method not allowed" });
}
