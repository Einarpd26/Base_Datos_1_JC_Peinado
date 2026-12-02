import type { NextApiRequest, NextApiResponse } from "next";
import { requireCallerAuth } from "@/utils/requireCallerAuth";
import { createRrhhAdminClient } from "@/lib/supabase/server";
import { logger } from "@/lib/logger";

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== "GET") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const caller = await requireCallerAuth(req, res, "reportes:ver");
  if (!caller) return;

  try {
    const supabaseRrhh = createRrhhAdminClient();
    const [
      personalActivoRes,
      resumenSucursalRes,
      resumenDeptoRes,
      historialRes,
      personasCountRes,
    ] = await Promise.all([
      supabaseRrhh.from("v_personal_activo").select("*").order("nombre_completo"),
      supabaseRrhh.from("v_resumen_por_sucursal").select("*"),
      supabaseRrhh.from("v_resumen_por_departamento").select("*"),
      supabaseRrhh.from("v_historial_laboral_completo").select("*"),
      supabaseRrhh.from("personas").select("id", { count: "exact", head: true }),
    ]);

    const firstErr =
      personalActivoRes.error ||
      resumenSucursalRes.error ||
      resumenDeptoRes.error ||
      historialRes.error ||
      personasCountRes.error;
    if (firstErr) throw firstErr;

    const personalActivo = personalActivoRes.data ?? [];
    const resumenSucursal = resumenSucursalRes.data ?? [];
    const resumenDepartamento = resumenDeptoRes.data ?? [];
    const historial = historialRes.data ?? [];

    const masaSalarialTotal = resumenSucursal.reduce(
      (acc, row) => acc + Number(row.masa_salarial_vigente || 0),
      0
    );
    const personasActivasUnicas = new Set(personalActivo.map((p) => p.persona_id)).size;

    return res.status(200).json({
      kpis: {
        totalPersonasRegistradas: personasCountRes.count ?? 0,
        personasConAsignacionVigente: personasActivasUnicas,
        asignacionesVigentes: personalActivo.length,
        masaSalarialVigente: masaSalarialTotal,
      },
      v_personal_activo: personalActivo,
      v_resumen_por_sucursal: resumenSucursal,
      v_resumen_por_departamento: resumenDepartamento,
      v_historial_laboral_completo: historial,
    });
  } catch (err: unknown) {
    logger.error("Error en GET /api/rrhh/reportes:", err);
    return res.status(500).json({ error: "Error al consultar las vistas SQL de reportes" });
  }
}
