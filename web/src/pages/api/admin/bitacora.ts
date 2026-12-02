import type { NextApiRequest, NextApiResponse } from "next";
import { requireCallerAuth } from "@/utils/requireCallerAuth";
import { createAdminClient } from "@/lib/supabase/server";
import { sanitizarTerminoBusqueda } from "@/utils/bitacoraUtils";
import { logger } from "@/lib/logger";

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== "GET") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const caller = await requireCallerAuth(req, res, "bitacora:consultar");
  if (!caller) return;

  const page = Math.max(1, parseInt(typeof req.query.page === "string" ? req.query.page : "1", 10) || 1);
  const limit = Math.min(100, Math.max(5, parseInt(typeof req.query.limit === "string" ? req.query.limit : "20", 10) || 20));
  const offset = (page - 1) * limit;

  const modulo = typeof req.query.modulo === "string" ? req.query.modulo.trim() : null;
  const accion = typeof req.query.accion === "string" ? req.query.accion.trim() : null;
  const search = typeof req.query.search === "string" ? req.query.search.trim() : null;
  const fechaDesde = typeof req.query.fecha_desde === "string" ? req.query.fecha_desde.trim() : null;
  const fechaHasta = typeof req.query.fecha_hasta === "string" ? req.query.fecha_hasta.trim() : null;

  const supabase = createAdminClient();
  let query = supabase.from("bitacora").select("*", { count: "exact" });

  if (modulo && modulo !== "TODOS") {
    query = query.eq("modulo", modulo);
  }
  if (accion && accion !== "TODAS") {
    query = query.eq("accion", accion);
  }

  const termino = search ? sanitizarTerminoBusqueda(search) : null;
  if (termino) {
    query = query.or(`usuario_email.ilike.%${termino}%,descripcion.ilike.%${termino}%`);
  }

  if (fechaDesde && DATE_RE.test(fechaDesde)) {
    query = query.gte("created_at", `${fechaDesde}T00:00:00.000Z`);
  }
  if (fechaHasta && DATE_RE.test(fechaHasta)) {
    query = query.lte("created_at", `${fechaHasta}T23:59:59.999Z`);
  }

  query = query.order("created_at", { ascending: false }).range(offset, offset + limit - 1);

  const { data, count, error } = await query;
  if (error) {
    logger.error("Error consultando bitácora:", error);
    return res.status(500).json({ error: "Error al consultar la bitácora de auditoría" });
  }

  const total = count ?? 0;
  const totalPages = Math.ceil(total / limit) || 1;

  return res.status(200).json({
    data: data ?? [],
    pagination: { page, limit, total, totalPages },
  });
}
