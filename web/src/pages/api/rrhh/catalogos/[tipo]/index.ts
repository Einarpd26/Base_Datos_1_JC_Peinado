import type { NextApiRequest, NextApiResponse } from "next";
import { requireCallerAuth } from "@/utils/requireCallerAuth";
import { createRrhhAdminClient } from "@/lib/supabase/server";
import { parseCatalogoTipo, trimOrNull } from "@/lib/catalogosConfig";
import { insertCatalogoRow, listCatalogoRows } from "@/lib/catalogosRepo";
import { mapPgError } from "@/utils/pgErrors";
import { registrarBitacoraDesdeSesion } from "@/lib/bitacora";
import { logger } from "@/lib/logger";

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  const config = parseCatalogoTipo(req.query.tipo);
  if (!config) {
    return res.status(404).json({ error: "Catálogo no reconocido" });
  }

  const supabaseRrhh = createRrhhAdminClient();

  if (req.method === "GET") {
    const caller = await requireCallerAuth(req, res);
    if (!caller) return;

    const { data, error } = await listCatalogoRows(supabaseRrhh, config);
    if (error) {
      logger.error(`Error listando ${config.table}:`, error);
      return res.status(500).json({ error: `Error al obtener ${config.labelPlural}` });
    }
    return res.status(200).json(data ?? []);
  }

  if (req.method === "POST") {
    const caller = await requireCallerAuth(req, res, "catalogos:gestionar");
    if (!caller) return;

    const body = (req.body ?? {}) as Record<string, unknown>;
    const result = await insertCatalogoRow(supabaseRrhh, config, body);

    if (result.validationError) {
      return res.status(422).json({ error: result.validationError });
    }
    if (result.error || !result.data) {
      const mapped = mapPgError(result.error, `Error al crear ${config.labelSingular}`);
      return res.status(mapped.status).json({ error: mapped.error, sqlRule: mapped.sqlRule });
    }

    await registrarBitacoraDesdeSesion(
      caller,
      "CATALOGOS",
      "CREAR_CATALOGO",
      `${config.labelSingular} creado(a): ${trimOrNull(body.nombre) ?? result.data.id}`,
      req,
      { tabla: config.table, id: result.data.id }
    );

    return res.status(201).json(result.data);
  }

  return res.status(405).json({ error: "Method not allowed" });
}
