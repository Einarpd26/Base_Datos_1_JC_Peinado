import type { NextApiRequest, NextApiResponse } from "next";
import { requireCallerAuth } from "@/utils/requireCallerAuth";
import { createRrhhAdminClient } from "@/lib/supabase/server";
import { parseCatalogoTipo } from "@/lib/catalogosConfig";
import { deleteCatalogoRow, updateCatalogoRow } from "@/lib/catalogosRepo";
import { mapPgError } from "@/utils/pgErrors";
import { registrarBitacoraDesdeSesion } from "@/lib/bitacora";

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== "PATCH" && req.method !== "DELETE") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const caller = await requireCallerAuth(req, res, "catalogos:gestionar");
  if (!caller) return;

  const config = parseCatalogoTipo(req.query.tipo);
  if (!config) {
    return res.status(404).json({ error: "Catálogo no reconocido" });
  }

  const id = Number(req.query.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ error: "ID inválido" });
  }

  const supabaseRrhh = createRrhhAdminClient();

  if (req.method === "PATCH") {
    const body = (req.body ?? {}) as Record<string, unknown>;
    const result = await updateCatalogoRow(supabaseRrhh, config, id, body);

    if (result.validationError) {
      return res.status(400).json({ error: result.validationError });
    }
    if (result.error) {
      const mapped = mapPgError(result.error, `Error al actualizar ${config.labelSingular}`);
      return res.status(mapped.status).json({ error: mapped.error, sqlRule: mapped.sqlRule });
    }

    await registrarBitacoraDesdeSesion(
      caller,
      "CATALOGOS",
      "EDITAR_CATALOGO",
      `${config.labelSingular} #${id} actualizado(a)`,
      req,
      { tabla: config.table, id, body }
    );

    return res.status(200).json(result.data);
  }

  // DELETE: Respeta ON DELETE RESTRICT / ON DELETE CASCADE definido en la migración
  const { error } = await deleteCatalogoRow(supabaseRrhh, config, id);
  if (error) {
    const mapped = mapPgError(error, `Error al eliminar ${config.labelSingular}`);
    return res.status(mapped.status).json({ error: mapped.error, sqlRule: mapped.sqlRule });
  }

  await registrarBitacoraDesdeSesion(
    caller,
    "CATALOGOS",
    "ELIMINAR_CATALOGO",
    `${config.labelSingular} #${id} eliminado(a)`,
    req,
    { tabla: config.table, id }
  );

  return res.status(200).json({ success: true });
}
