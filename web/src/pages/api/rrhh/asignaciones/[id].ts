import type { NextApiRequest, NextApiResponse } from "next";
import { requireCallerAuth } from "@/utils/requireCallerAuth";
import { createRrhhAdminClient } from "@/lib/supabase/server";
import { trimOrNull } from "@/lib/catalogosConfig";
import { mapPgError } from "@/utils/pgErrors";
import { registrarBitacoraDesdeSesion } from "@/lib/bitacora";
import type { Database } from "@/types/database";

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== "PATCH") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const caller = await requireCallerAuth(req, res, "asignaciones:gestionar");
  if (!caller) return;

  const id = Number(req.query.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ error: "ID de asignación inválido" });
  }

  const body = (req.body ?? {}) as Record<string, unknown>;
  const supabaseRrhh = createRrhhAdminClient();

  // Caso 1: Finalizar / cerrar asignación laboral
  if (body.accion === "finalizar") {
    const fechaFin = trimOrNull(body.fecha_fin);
    const motivoFin = trimOrNull(body.motivo_fin);
    const notaFin = trimOrNull(body.nota_fin);

    if (!fechaFin || !motivoFin) {
      return res.status(422).json({
        error: "La fecha de fin y el motivo de fin son obligatorios para finalizar una asignación.",
      });
    }

    // Si el usuario indicó cerrar automáticamente la compensación abierta, la cerramos primero
    // para respetar el trigger `asignaciones_compensaciones_chk`.
    if (body.cerrar_compensacion_vigente === true) {
      const { error: compErr } = await supabaseRrhh
        .from("compensaciones")
        .update({ fecha_fin: fechaFin })
        .eq("asignacion_laboral_id", id)
        .is("fecha_fin", null)
        .is("anulado_en", null);

      if (compErr) {
        const mapped = mapPgError(compErr, "Error al cerrar la compensación vigente de la asignación");
        return res.status(mapped.status).json({ error: mapped.error, sqlRule: mapped.sqlRule });
      }
    }

    const { data, error } = await supabaseRrhh
      .from("asignaciones_laborales")
      .update({
        fecha_fin: fechaFin,
        motivo_fin: motivoFin,
        nota_fin: notaFin,
        estado: "inactivo",
      })
      .eq("id", id)
      .select("*")
      .single();

    if (error) {
      const mapped = mapPgError(error, "Error al finalizar la asignación laboral");
      return res.status(mapped.status).json({ error: mapped.error, sqlRule: mapped.sqlRule });
    }

    await registrarBitacoraDesdeSesion(
      caller,
      "ASIGNACIONES",
      "FINALIZAR_ASIGNACION",
      `Asignación laboral #${id} finalizada (${motivoFin})`,
      req,
      { asignacion_id: id, fecha_fin: fechaFin, motivo_fin: motivoFin }
    );

    return res.status(200).json(data);
  }

  // Caso 2: Edición de campos de la asignación
  const updates: Database["rrhh"]["Tables"]["asignaciones_laborales"]["Update"] = {};
  if (body.cargo_id !== undefined) updates.cargo_id = Number(body.cargo_id);
  if (body.sucursal_id !== undefined) updates.sucursal_id = Number(body.sucursal_id);
  if (body.departamento_id !== undefined) updates.departamento_id = Number(body.departamento_id);
  if (body.area_id !== undefined) updates.area_id = body.area_id ? Number(body.area_id) : null;
  if (typeof body.tipo_jornada === "string") updates.tipo_jornada = body.tipo_jornada;
  if (typeof body.modalidad_trabajo === "string") updates.modalidad_trabajo = body.modalidad_trabajo;
  if (typeof body.frecuencia_pago === "string") updates.frecuencia_pago = body.frecuencia_pago;

  if (Object.keys(updates).length === 0) {
    return res.status(400).json({ error: "No hay cambios para aplicar" });
  }

  const { data, error } = await supabaseRrhh
    .from("asignaciones_laborales")
    .update(updates)
    .eq("id", id)
    .select("*")
    .single();

  if (error) {
    const mapped = mapPgError(error, "Error al actualizar la asignación laboral");
    return res.status(mapped.status).json({ error: mapped.error, sqlRule: mapped.sqlRule });
  }

  await registrarBitacoraDesdeSesion(
    caller,
    "ASIGNACIONES",
    "EDITAR_ASIGNACION",
    `Asignación laboral #${id} actualizada`,
    req,
    { asignacion_id: id, updates }
  );

  return res.status(200).json(data);
}
