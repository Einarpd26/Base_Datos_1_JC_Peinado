import type { NextApiRequest, NextApiResponse } from "next";
import { requireCallerAuth } from "@/utils/requireCallerAuth";
import { createRrhhAdminClient } from "@/lib/supabase/server";
import { trimOrNull } from "@/lib/catalogosConfig";
import { mapPgError } from "@/utils/pgErrors";
import { registrarBitacoraDesdeSesion } from "@/lib/bitacora";
import type { Database } from "@/types/database";

type CompensacionUpdate = Database["rrhh"]["Tables"]["compensaciones"]["Update"];

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== "PATCH" && req.method !== "DELETE") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const id = Number(req.query.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ error: "ID de compensación inválido" });
  }

  const supabaseRrhh = createRrhhAdminClient();

  if (req.method === "DELETE") {
    // Anulación lógica (ADR-002): nunca DELETE físico sobre historial salarial
    const caller = await requireCallerAuth(req, res, "compensaciones:anular");
    if (!caller) return;

    const motivoAnulacion = trimOrNull((req.body ?? {}).motivo_cambio);
    const updates: CompensacionUpdate = {
      anulado_en: new Date().toISOString(),
      anulado_por: caller.auth_user_id,
    };
    if (motivoAnulacion) {
      updates.motivo_cambio = motivoAnulacion;
    }

    const { data, error } = await supabaseRrhh
      .from("compensaciones")
      .update(updates)
      .eq("id", id)
      .select("*")
      .single();

    if (error) {
      const mapped = mapPgError(error, "Error al anular la compensación");
      return res.status(mapped.status).json({ error: mapped.error, sqlRule: mapped.sqlRule });
    }

    await registrarBitacoraDesdeSesion(
      caller,
      "COMPENSACIONES",
      "ANULAR_COMPENSACION",
      `Compensación #${id} anulada lógicamente`,
      req,
      { compensacion_id: id, motivo: motivoAnulacion }
    );

    return res.status(200).json(data);
  }

  const caller = await requireCallerAuth(req, res, "compensaciones:gestionar");
  if (!caller) return;

  const body = (req.body ?? {}) as Record<string, unknown>;
  const updates: CompensacionUpdate = {};
  if (body.fecha_fin !== undefined) updates.fecha_fin = trimOrNull(body.fecha_fin);
  if (body.motivo_cambio !== undefined) updates.motivo_cambio = trimOrNull(body.motivo_cambio);
  // Si el cliente intenta enviar campos inmutables, el trigger `compensaciones_historial_inmutable` los rechazará
  if (body.sueldo_base !== undefined) updates.sueldo_base = Number(body.sueldo_base);
  if (typeof body.moneda === "string") updates.moneda = body.moneda;
  if (typeof body.tipo_pago === "string") updates.tipo_pago = body.tipo_pago;
  if (typeof body.fecha_inicio === "string") updates.fecha_inicio = body.fecha_inicio;

  if (Object.keys(updates).length === 0) {
    return res.status(400).json({ error: "No hay campos para actualizar" });
  }

  const { data, error } = await supabaseRrhh
    .from("compensaciones")
    .update(updates)
    .eq("id", id)
    .select("*")
    .single();

  if (error) {
    const mapped = mapPgError(error, "Error al actualizar la compensación");
    return res.status(mapped.status).json({ error: mapped.error, sqlRule: mapped.sqlRule });
  }

  await registrarBitacoraDesdeSesion(
    caller,
    "COMPENSACIONES",
    "CERRAR_COMPENSACION",
    `Compensación #${id} actualizada (fecha_fin: ${data.fecha_fin ?? "abierta"})`,
    req,
    { compensacion_id: id, fecha_fin: data.fecha_fin }
  );

  return res.status(200).json(data);
}
