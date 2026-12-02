import type { NextApiRequest, NextApiResponse } from "next";
import { requireCallerAuth } from "@/utils/requireCallerAuth";
import { createRrhhAdminClient } from "@/lib/supabase/server";
import { trimOrNull } from "@/lib/catalogosConfig";
import { mapPgError } from "@/utils/pgErrors";
import { registrarBitacoraDesdeSesion } from "@/lib/bitacora";
import { logger } from "@/lib/logger";
import type { Database } from "@/types/database";

type PersonaInsert = Database["rrhh"]["Tables"]["personas"]["Insert"];

export function parsePersonaPayload(
  body: Record<string, unknown>
): { ok: true; data: PersonaInsert } | { ok: false; error: string } {
  const primerNombre = trimOrNull(body.primer_nombre);
  const apellidoPaterno = trimOrNull(body.apellido_paterno);
  const rawNroDoc = typeof body.nro_documento === "string" ? body.nro_documento.trim() : "";

  if (!primerNombre || !apellidoPaterno || !rawNroDoc) {
    return {
      ok: false,
      error: "Primer nombre, apellido paterno y número de documento son obligatorios.",
    };
  }

  const tipoDoc = typeof body.tipo_documento_identidad === "string" ? body.tipo_documento_identidad : "ci";
  const isCi = tipoDoc === "ci";
  const rawComplemento = trimOrNull(body.ci_complemento);
  const rawExpedicion = trimOrNull(body.ci_expedicion);

  return {
    ok: true,
    data: {
      primer_nombre: primerNombre,
      segundo_nombre: trimOrNull(body.segundo_nombre),
      apellido_paterno: apellidoPaterno,
      apellido_materno: trimOrNull(body.apellido_materno),
      tipo_documento_identidad: tipoDoc,
      nro_documento: rawNroDoc,
      ci_complemento: isCi && rawComplemento ? rawComplemento.toUpperCase() : null,
      ci_expedicion: isCi ? rawExpedicion : null,
      nacionalidad: trimOrNull(body.nacionalidad) ?? "boliviana",
      fecha_nacimiento: trimOrNull(body.fecha_nacimiento),
      genero: typeof body.genero === "string" ? body.genero : "M",
      celular: trimOrNull(body.celular),
      celular_alternativo: trimOrNull(body.celular_alternativo),
      email_personal: trimOrNull(body.email_personal)?.toLowerCase() ?? null,
      direccion: trimOrNull(body.direccion),
      banco: trimOrNull(body.banco),
      nro_cuenta: trimOrNull(body.nro_cuenta),
      tipo_cuenta: trimOrNull(body.tipo_cuenta),
      emergencia_nombre: trimOrNull(body.emergencia_nombre),
      emergencia_celular: trimOrNull(body.emergencia_celular),
      emergencia_parentesco: trimOrNull(body.emergencia_parentesco),
    },
  };
}

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  const supabaseRrhh = createRrhhAdminClient();

  if (req.method === "GET") {
    const caller = await requireCallerAuth(req, res, "personas:ver");
    if (!caller) return;

    try {
      const search = typeof req.query.search === "string" ? req.query.search.trim().toLowerCase() : "";
      const sucursalId = Number(req.query.sucursal_id) || null;
      const departamentoId = Number(req.query.departamento_id) || null;
      const cargoId = Number(req.query.cargo_id) || null;
      const estadoLaboral = typeof req.query.estado_laboral === "string" ? req.query.estado_laboral : "todos";

      const [personasRes, asignacionesRes, cargosRes, deptosRes, areasRes, sucursalesRes] =
        await Promise.all([
          supabaseRrhh
            .from("personas")
            .select("*")
            .order("apellido_paterno", { ascending: true })
            .order("primer_nombre", { ascending: true }),
          supabaseRrhh
            .from("asignaciones_laborales")
            .select("*")
            .is("fecha_fin", null)
            .eq("estado", "activo")
            .order("fecha_inicio", { ascending: false }),
          supabaseRrhh.from("cargos").select("id, nombre"),
          supabaseRrhh.from("departamentos").select("id, nombre"),
          supabaseRrhh.from("areas").select("id, nombre"),
          supabaseRrhh.from("sucursales").select("id, nombre"),
        ]);

      if (personasRes.error) throw personasRes.error;
      if (asignacionesRes.error) throw asignacionesRes.error;

      const cargosMap = new Map((cargosRes.data ?? []).map((c) => [c.id, c.nombre]));
      const deptosMap = new Map((deptosRes.data ?? []).map((d) => [d.id, d.nombre]));
      const areasMap = new Map((areasRes.data ?? []).map((a) => [a.id, a.nombre]));
      const sucursalesMap = new Map((sucursalesRes.data ?? []).map((s) => [s.id, s.nombre]));

      const asigPorPersona = new Map<number, typeof asignacionesRes.data>();
      for (const a of asignacionesRes.data ?? []) {
        const list = asigPorPersona.get(a.persona_id) ?? [];
        list.push(a);
        asigPorPersona.set(a.persona_id, list);
      }

      const items = (personasRes.data ?? [])
        .map((p) => {
          const vigentes = asigPorPersona.get(p.id) ?? [];
          const principal = vigentes[0] ?? null;
          return {
            ...p,
            asignaciones_vigentes_count: vigentes.length,
            asignacion_vigente: principal
              ? {
                  id: principal.id,
                  cargo_id: principal.cargo_id,
                  cargo_nombre: cargosMap.get(principal.cargo_id) ?? "",
                  departamento_id: principal.departamento_id,
                  departamento_nombre: deptosMap.get(principal.departamento_id) ?? "",
                  area_id: principal.area_id,
                  area_nombre: principal.area_id ? areasMap.get(principal.area_id) ?? null : null,
                  sucursal_id: principal.sucursal_id,
                  sucursal_nombre: sucursalesMap.get(principal.sucursal_id) ?? "",
                  tipo_relacion: principal.tipo_relacion,
                  modalidad_trabajo: principal.modalidad_trabajo,
                  fecha_inicio: principal.fecha_inicio,
                }
              : null,
          };
        })
        .filter((item) => {
          if (search) {
            const matchNombre = (item.nombre_completo ?? "").toLowerCase().includes(search);
            const matchDoc = item.nro_documento.toLowerCase().includes(search);
            if (!matchNombre && !matchDoc) return false;
          }
          if (estadoLaboral === "con_asignacion" && item.asignaciones_vigentes_count === 0) return false;
          if (estadoLaboral === "sin_asignacion" && item.asignaciones_vigentes_count > 0) return false;
          if (sucursalId && item.asignacion_vigente?.sucursal_id !== sucursalId) return false;
          if (departamentoId && item.asignacion_vigente?.departamento_id !== departamentoId) return false;
          if (cargoId && item.asignacion_vigente?.cargo_id !== cargoId) return false;
          return true;
        });

      return res.status(200).json({ items, total: items.length });
    } catch (err: unknown) {
      logger.error("Error en GET /api/rrhh/personas:", err);
      return res.status(500).json({ error: "Error al listar las personas" });
    }
  }

  if (req.method === "POST") {
    const caller = await requireCallerAuth(req, res, "personas:gestionar");
    if (!caller) return;

    const parsed = parsePersonaPayload((req.body ?? {}) as Record<string, unknown>);
    if (!parsed.ok) {
      return res.status(422).json({ error: parsed.error });
    }

    // Nunca se envía `nombre_completo` porque PostgreSQL la calcula como GENERATED ALWAYS AS (...) STORED
    const { data, error } = await supabaseRrhh.from("personas").insert(parsed.data).select("*").single();
    if (error) {
      const mapped = mapPgError(error, "Error al registrar la persona");
      return res.status(mapped.status).json({ error: mapped.error, sqlRule: mapped.sqlRule });
    }

    await registrarBitacoraDesdeSesion(
      caller,
      "PERSONAS",
      "CREAR_PERSONA",
      `Persona registrada: ${data.nombre_completo} (Doc: ${data.nro_documento})`,
      req,
      { persona_id: data.id }
    );

    return res.status(201).json(data);
  }

  return res.status(405).json({ error: "Method not allowed" });
}
