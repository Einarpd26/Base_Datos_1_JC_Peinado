import type { createRrhhAdminClient } from "@/lib/supabase/server";
import type { CatalogoConfig } from "./catalogosConfig";
import { trimOrNull } from "./catalogosConfig";

type RrhhClient = ReturnType<typeof createRrhhAdminClient>;

export async function listCatalogoRows(supabase: RrhhClient, config: CatalogoConfig) {
  switch (config.slug) {
    case "unidades":
      return supabase.from("unidades_administrativas").select("*").order("nombre");
    case "departamentos":
      return supabase.from("departamentos").select("*").order("nombre");
    case "areas":
      return supabase.from("areas").select("*").order("nombre");
    case "sucursales":
      return supabase.from("sucursales").select("*").order("nombre");
    case "tipos-cargo":
      return supabase.from("tipos_cargo").select("*").order("nombre");
    case "cargos":
      return supabase.from("cargos").select("*").order("nombre");
  }
}

export async function insertCatalogoRow(
  supabase: RrhhClient,
  config: CatalogoConfig,
  body: Record<string, unknown>
): Promise<{ data: { id: number } | null; error: unknown; validationError?: string }> {
  const nombre = trimOrNull(body.nombre);
  if (!nombre) return { data: null, error: null, validationError: "El nombre es obligatorio." };

  const activo = typeof body.activo === "boolean" ? body.activo : true;
  const descripcion = trimOrNull(body.descripcion);

  switch (config.slug) {
    case "unidades":
      return supabase.from("unidades_administrativas").insert({ nombre, descripcion, activo }).select("*").single();
    case "tipos-cargo":
      return supabase.from("tipos_cargo").insert({ nombre, descripcion, activo }).select("*").single();
    case "departamentos": {
      const fk = Number(body.unidad_administrativa_id);
      if (!Number.isInteger(fk) || fk <= 0) {
        return { data: null, error: null, validationError: "Debés seleccionar una Unidad Administrativa." };
      }
      return supabase
        .from("departamentos")
        .insert({ unidad_administrativa_id: fk, nombre, descripcion, activo })
        .select("*")
        .single();
    }
    case "areas": {
      const fk = Number(body.departamento_id);
      if (!Number.isInteger(fk) || fk <= 0) {
        return { data: null, error: null, validationError: "Debés seleccionar un Departamento." };
      }
      return supabase.from("areas").insert({ departamento_id: fk, nombre, descripcion, activo }).select("*").single();
    }
    case "cargos": {
      const fk = Number(body.tipo_cargo_id);
      if (!Number.isInteger(fk) || fk <= 0) {
        return { data: null, error: null, validationError: "Debés seleccionar un Tipo de Cargo." };
      }
      return supabase.from("cargos").insert({ tipo_cargo_id: fk, nombre, descripcion, activo }).select("*").single();
    }
    case "sucursales": {
      const ciudad = trimOrNull(body.ciudad);
      if (!ciudad) return { data: null, error: null, validationError: "La ciudad es obligatoria." };
      return supabase
        .from("sucursales")
        .insert({ nombre, ciudad, direccion: trimOrNull(body.direccion), activo })
        .select("*")
        .single();
    }
  }
}

export async function updateCatalogoRow(
  supabase: RrhhClient,
  config: CatalogoConfig,
  id: number,
  body: Record<string, unknown>
): Promise<{ data: unknown; error: unknown; validationError?: string }> {
  const base: { nombre?: string; activo?: boolean } = {};
  if (body.nombre !== undefined) {
    const nombre = trimOrNull(body.nombre);
    if (!nombre) return { data: null, error: null, validationError: "El nombre no puede estar vacío." };
    base.nombre = nombre;
  }
  if (typeof body.activo === "boolean") base.activo = body.activo;

  switch (config.slug) {
    case "unidades": {
      const updates = { ...base, ...(body.descripcion !== undefined ? { descripcion: trimOrNull(body.descripcion) } : {}) };
      if (Object.keys(updates).length === 0) return { data: null, error: null, validationError: "No hay campos para actualizar" };
      return supabase.from("unidades_administrativas").update(updates).eq("id", id).select("*").single();
    }
    case "tipos-cargo": {
      const updates = { ...base, ...(body.descripcion !== undefined ? { descripcion: trimOrNull(body.descripcion) } : {}) };
      if (Object.keys(updates).length === 0) return { data: null, error: null, validationError: "No hay campos para actualizar" };
      return supabase.from("tipos_cargo").update(updates).eq("id", id).select("*").single();
    }
    case "departamentos": {
      const updates: { nombre?: string; activo?: boolean; descripcion?: string | null; unidad_administrativa_id?: number } = {
        ...base,
        ...(body.descripcion !== undefined ? { descripcion: trimOrNull(body.descripcion) } : {}),
      };
      if (body.unidad_administrativa_id !== undefined) {
        const fk = Number(body.unidad_administrativa_id);
        if (!Number.isInteger(fk) || fk <= 0) return { data: null, error: null, validationError: "Debés seleccionar una Unidad Administrativa." };
        updates.unidad_administrativa_id = fk;
      }
      if (Object.keys(updates).length === 0) return { data: null, error: null, validationError: "No hay campos para actualizar" };
      return supabase.from("departamentos").update(updates).eq("id", id).select("*").single();
    }
    case "areas": {
      const updates: { nombre?: string; activo?: boolean; descripcion?: string | null; departamento_id?: number } = {
        ...base,
        ...(body.descripcion !== undefined ? { descripcion: trimOrNull(body.descripcion) } : {}),
      };
      if (body.departamento_id !== undefined) {
        const fk = Number(body.departamento_id);
        if (!Number.isInteger(fk) || fk <= 0) return { data: null, error: null, validationError: "Debés seleccionar un Departamento." };
        updates.departamento_id = fk;
      }
      if (Object.keys(updates).length === 0) return { data: null, error: null, validationError: "No hay campos para actualizar" };
      return supabase.from("areas").update(updates).eq("id", id).select("*").single();
    }
    case "cargos": {
      const updates: { nombre?: string; activo?: boolean; descripcion?: string | null; tipo_cargo_id?: number } = {
        ...base,
        ...(body.descripcion !== undefined ? { descripcion: trimOrNull(body.descripcion) } : {}),
      };
      if (body.tipo_cargo_id !== undefined) {
        const fk = Number(body.tipo_cargo_id);
        if (!Number.isInteger(fk) || fk <= 0) return { data: null, error: null, validationError: "Debés seleccionar un Tipo de Cargo." };
        updates.tipo_cargo_id = fk;
      }
      if (Object.keys(updates).length === 0) return { data: null, error: null, validationError: "No hay campos para actualizar" };
      return supabase.from("cargos").update(updates).eq("id", id).select("*").single();
    }
    case "sucursales": {
      const updates: { nombre?: string; activo?: boolean; ciudad?: string; direccion?: string | null } = { ...base };
      if (body.ciudad !== undefined) {
        const ciudad = trimOrNull(body.ciudad);
        if (!ciudad) return { data: null, error: null, validationError: "La ciudad no puede estar vacía." };
        updates.ciudad = ciudad;
      }
      if (body.direccion !== undefined) updates.direccion = trimOrNull(body.direccion);
      if (Object.keys(updates).length === 0) return { data: null, error: null, validationError: "No hay campos para actualizar" };
      return supabase.from("sucursales").update(updates).eq("id", id).select("*").single();
    }
  }
}

export async function deleteCatalogoRow(supabase: RrhhClient, config: CatalogoConfig, id: number) {
  switch (config.slug) {
    case "unidades":
      return supabase.from("unidades_administrativas").delete().eq("id", id);
    case "departamentos":
      return supabase.from("departamentos").delete().eq("id", id);
    case "areas":
      return supabase.from("areas").delete().eq("id", id);
    case "sucursales":
      return supabase.from("sucursales").delete().eq("id", id);
    case "tipos-cargo":
      return supabase.from("tipos_cargo").delete().eq("id", id);
    case "cargos":
      return supabase.from("cargos").delete().eq("id", id);
  }
}
