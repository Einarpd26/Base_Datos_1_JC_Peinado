import type { NextApiRequest, NextApiResponse } from "next";
import { requireCallerAuth } from "@/utils/requireCallerAuth";
import { createRrhhAdminClient } from "@/lib/supabase/server";
import { trimOrNull } from "@/lib/catalogosConfig";
import { mapPgError } from "@/utils/pgErrors";
import { registrarBitacoraDesdeSesion } from "@/lib/bitacora";
import { logger } from "@/lib/logger";

function previousDayIso(dateStr: string): string {
  const dt = new Date(`${dateStr}T00:00:00Z`);
  dt.setUTCDate(dt.getUTCDate() - 1);
  return dt.toISOString().slice(0, 10);
}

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
      const { data: asignaciones, error: aErr } = await supabaseRrhh
        .from("asignaciones_laborales")
        .select("id")
        .eq("persona_id", personaId);
      if (aErr) throw aErr;

      const ids = (asignaciones ?? []).map((a) => a.id);
      if (ids.length === 0) return res.status(200).json([]);

      const { data, error } = await supabaseRrhh
        .from("compensaciones")
        .select("*")
        .in("asignacion_laboral_id", ids)
        .order("fecha_inicio", { ascending: false })
        .order("id", { ascending: false });
      if (error) throw error;

      return res.status(200).json(data ?? []);
    } catch (err: unknown) {
      logger.error("Error en GET /api/rrhh/compensaciones:", err);
      return res.status(500).json({ error: "Error al obtener compensaciones" });
    }
  }

  if (req.method === "POST") {
    const caller = await requireCallerAuth(req, res, "compensaciones:gestionar");
    if (!caller) return;

    const body = (req.body ?? {}) as Record<string, unknown>;
    const asignacionId = Number(body.asignacion_laboral_id);
    const sueldoBase = Number(body.sueldo_base);
    const moneda = trimOrNull(body.moneda)?.toUpperCase() ?? "BOB";
    const tipoPago = typeof body.tipo_pago === "string" ? body.tipo_pago : "fijo";
    const fechaInicio = trimOrNull(body.fecha_inicio);
    const fechaFin = trimOrNull(body.fecha_fin);
    const motivoCambio = trimOrNull(body.motivo_cambio);
    const reemplazarVigente = body.reemplazar_vigente === true;

    if (!Number.isInteger(asignacionId) || Number.isNaN(sueldoBase) || !fechaInicio) {
      return res.status(422).json({
        error: "Asignación laboral, sueldo base y fecha de inicio son obligatorios.",
      });
    }

    // Si se marca `reemplazar_vigente`, cerramos la compensación abierta antes de insertar el nuevo tramo
    if (reemplazarVigente) {
      const { data: vigente } = await supabaseRrhh
        .from("compensaciones")
        .select("id, fecha_inicio")
        .eq("asignacion_laboral_id", asignacionId)
        .is("fecha_fin", null)
        .is("anulado_en", null)
        .maybeSingle();

      if (vigente) {
        const cierreDate =
          fechaInicio > vigente.fecha_inicio ? previousDayIso(fechaInicio) : vigente.fecha_inicio;
        const { error: closeErr } = await supabaseRrhh
          .from("compensaciones")
          .update({ fecha_fin: cierreDate })
          .eq("id", vigente.id);

        if (closeErr) {
          const mapped = mapPgError(closeErr, "Error al cerrar la compensación vigente previa");
          return res.status(mapped.status).json({ error: mapped.error, sqlRule: mapped.sqlRule });
        }
      }
    }

    const { data, error } = await supabaseRrhh
      .from("compensaciones")
      .insert({
        asignacion_laboral_id: asignacionId,
        sueldo_base: sueldoBase,
        moneda,
        tipo_pago: tipoPago,
        fecha_inicio: fechaInicio,
        fecha_fin: fechaFin,
        motivo_cambio: motivoCambio,
      })
      .select("*")
      .single();

    if (error) {
      const mapped = mapPgError(error, "Error al registrar la compensación");
      return res.status(mapped.status).json({ error: mapped.error, sqlRule: mapped.sqlRule });
    }

    await registrarBitacoraDesdeSesion(
      caller,
      "COMPENSACIONES",
      "CREAR_COMPENSACION",
      `Compensación #${data.id} registrada (${sueldoBase} ${moneda}) en asignación #${asignacionId}`,
      req,
      { compensacion_id: data.id, asignacion_laboral_id: asignacionId, sueldo_base: sueldoBase, moneda }
    );

    return res.status(201).json(data);
  }

  return res.status(405).json({ error: "Method not allowed" });
}
