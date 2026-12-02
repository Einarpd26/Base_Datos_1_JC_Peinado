import type { NextApiRequest, NextApiResponse } from "next";
import { requireCallerAuth } from "@/utils/requireCallerAuth";
import { createRrhhAdminClient } from "@/lib/supabase/server";
import { trimOrNull } from "@/lib/catalogosConfig";
import { mapPgError } from "@/utils/pgErrors";
import { registrarBitacoraDesdeSesion } from "@/lib/bitacora";
import { logger } from "@/lib/logger";

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  const supabaseRrhh = createRrhhAdminClient();

  if (req.method === "GET") {
    const caller = await requireCallerAuth(req, res, "personas:ver");
    if (!caller) return;

    const personaId = Number(req.query.persona_id);
    if (!Number.isInteger(personaId) || personaId <= 0) {
      return res.status(400).json({ error: "persona_id requerido" });
    }

    try {
      const [asigRes, cargosRes, deptosRes, areasRes, sucursalesRes] = await Promise.all([
        supabaseRrhh
          .from("asignaciones_laborales")
          .select("*")
          .eq("persona_id", personaId)
          .order("fecha_inicio", { ascending: false })
          .order("id", { ascending: false }),
        supabaseRrhh.from("cargos").select("id, nombre"),
        supabaseRrhh.from("departamentos").select("id, nombre"),
        supabaseRrhh.from("areas").select("id, nombre"),
        supabaseRrhh.from("sucursales").select("id, nombre"),
      ]);

      if (asigRes.error) throw asigRes.error;

      const cargosMap = new Map((cargosRes.data ?? []).map((c) => [c.id, c.nombre]));
      const deptosMap = new Map((deptosRes.data ?? []).map((d) => [d.id, d.nombre]));
      const areasMap = new Map((areasRes.data ?? []).map((a) => [a.id, a.nombre]));
      const sucursalesMap = new Map((sucursalesRes.data ?? []).map((s) => [s.id, s.nombre]));

      const items = (asigRes.data ?? []).map((a) => ({
        ...a,
        cargo_nombre: cargosMap.get(a.cargo_id) ?? "",
        departamento_nombre: deptosMap.get(a.departamento_id) ?? "",
        area_nombre: a.area_id ? areasMap.get(a.area_id) ?? null : null,
        sucursal_nombre: sucursalesMap.get(a.sucursal_id) ?? "",
      }));

      return res.status(200).json(items);
    } catch (err: unknown) {
      logger.error("Error en GET /api/rrhh/asignaciones:", err);
      return res.status(500).json({ error: "Error al obtener asignaciones laborales" });
    }
  }

  if (req.method === "POST") {
    const caller = await requireCallerAuth(req, res, "asignaciones:gestionar");
    if (!caller) return;

    const body = (req.body ?? {}) as Record<string, unknown>;
    const personaId = Number(body.persona_id);
    const cargoId = Number(body.cargo_id);
    const sucursalId = Number(body.sucursal_id);
    const departamentoId = Number(body.departamento_id);
    const areaId = body.area_id ? Number(body.area_id) : null;
    const fechaInicio = trimOrNull(body.fecha_inicio);

    if (
      !Number.isInteger(personaId) ||
      !Number.isInteger(cargoId) ||
      !Number.isInteger(sucursalId) ||
      !Number.isInteger(departamentoId) ||
      !fechaInicio
    ) {
      return res.status(422).json({
        error: "Persona, cargo, sucursal, departamento y fecha de inicio son obligatorios.",
      });
    }

    const payload = {
      persona_id: personaId,
      cargo_id: cargoId,
      sucursal_id: sucursalId,
      departamento_id: departamentoId,
      area_id: areaId && Number.isInteger(areaId) ? areaId : null,
      tipo_relacion: typeof body.tipo_relacion === "string" ? body.tipo_relacion : "dependiente",
      tipo_jornada: typeof body.tipo_jornada === "string" ? body.tipo_jornada : "tiempo_completo",
      modalidad_trabajo: typeof body.modalidad_trabajo === "string" ? body.modalidad_trabajo : "presencial",
      frecuencia_pago: typeof body.frecuencia_pago === "string" ? body.frecuencia_pago : "mensual",
      fecha_inicio: fechaInicio,
      estado: "activo",
    };

    const { data: asignacion, error } = await supabaseRrhh
      .from("asignaciones_laborales")
      .insert(payload)
      .select("*")
      .single();

    if (error) {
      const mapped = mapPgError(error, "Error al crear la asignación laboral");
      return res.status(mapped.status).json({ error: mapped.error, sqlRule: mapped.sqlRule });
    }

    // Si se solicita registrar compensación inicial junto con la asignación
    let compensacionCreada = null;
    if (body.incluir_compensacion === true && body.sueldo_base !== undefined && body.sueldo_base !== "") {
      const { data: compData, error: compError } = await supabaseRrhh
        .from("compensaciones")
        .insert({
          asignacion_laboral_id: asignacion.id,
          sueldo_base: Number(body.sueldo_base),
          moneda: trimOrNull(body.moneda)?.toUpperCase() ?? "BOB",
          tipo_pago: typeof body.tipo_pago === "string" ? body.tipo_pago : "fijo",
          fecha_inicio: fechaInicio,
          motivo_cambio: trimOrNull(body.motivo_cambio) ?? "Ingreso inicial",
        })
        .select("*")
        .single();

      if (compError) {
        // Revertir la asignación creada para no dejar estado parcial si falló el salario
        await supabaseRrhh.from("asignaciones_laborales").delete().eq("id", asignacion.id);
        const mapped = mapPgError(compError, "Error al registrar la compensación inicial");
        return res.status(mapped.status).json({ error: mapped.error, sqlRule: mapped.sqlRule });
      }
      compensacionCreada = compData;
    }

    await registrarBitacoraDesdeSesion(
      caller,
      "ASIGNACIONES",
      "CREAR_ASIGNACION",
      `Asignación laboral #${asignacion.id} registrada para persona #${personaId}`,
      req,
      { asignacion_id: asignacion.id, persona_id: personaId, con_compensacion: Boolean(compensacionCreada) }
    );

    return res.status(201).json({ asignacion, compensacion: compensacionCreada });
  }

  return res.status(405).json({ error: "Method not allowed" });
}
