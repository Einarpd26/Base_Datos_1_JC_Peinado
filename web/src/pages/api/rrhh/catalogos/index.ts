import type { NextApiRequest, NextApiResponse } from "next";
import { requireCallerAuth } from "@/utils/requireCallerAuth";
import { createRrhhAdminClient } from "@/lib/supabase/server";
import { logger } from "@/lib/logger";

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== "GET") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const caller = await requireCallerAuth(req, res);
  if (!caller) return;

  try {
    const supabaseRrhh = createRrhhAdminClient();
    const [unidadesRes, departamentosRes, areasRes, sucursalesRes, tiposCargoRes, cargosRes] =
      await Promise.all([
        supabaseRrhh.from("unidades_administrativas").select("*").order("nombre"),
        supabaseRrhh.from("departamentos").select("*").order("nombre"),
        supabaseRrhh.from("areas").select("*").order("nombre"),
        supabaseRrhh.from("sucursales").select("*").order("ciudad").order("nombre"),
        supabaseRrhh.from("tipos_cargo").select("*").order("nombre"),
        supabaseRrhh.from("cargos").select("*").order("nombre"),
      ]);

    const firstErr =
      unidadesRes.error ||
      departamentosRes.error ||
      areasRes.error ||
      sucursalesRes.error ||
      tiposCargoRes.error ||
      cargosRes.error;
    if (firstErr) throw firstErr;

    const unidades = unidadesRes.data ?? [];
    const departamentos = departamentosRes.data ?? [];
    const tiposCargo = tiposCargoRes.data ?? [];

    const unidadesMap = new Map(unidades.map((u) => [u.id, u.nombre]));
    const deptosMap = new Map(departamentos.map((d) => [d.id, d.nombre]));
    const tiposMap = new Map(tiposCargo.map((t) => [t.id, t.nombre]));

    return res.status(200).json({
      unidades,
      departamentos: departamentos.map((d) => ({
        ...d,
        unidad_nombre: unidadesMap.get(d.unidad_administrativa_id) ?? null,
      })),
      areas: (areasRes.data ?? []).map((a) => ({
        ...a,
        departamento_nombre: deptosMap.get(a.departamento_id) ?? null,
      })),
      sucursales: sucursalesRes.data ?? [],
      tiposCargo,
      cargos: (cargosRes.data ?? []).map((c) => ({
        ...c,
        tipo_cargo_nombre: tiposMap.get(c.tipo_cargo_id) ?? null,
      })),
    });
  } catch (err: unknown) {
    logger.error("Error en GET /api/rrhh/catalogos:", err);
    return res.status(500).json({ error: "Error al obtener los catálogos de RRHH" });
  }
}
