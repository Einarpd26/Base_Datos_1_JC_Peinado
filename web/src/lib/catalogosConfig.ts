export type CatalogoTipoSlug =
  | "unidades"
  | "departamentos"
  | "areas"
  | "sucursales"
  | "tipos-cargo"
  | "cargos";

export interface CatalogoConfig {
  slug: CatalogoTipoSlug;
  table: string;
  labelSingular: string;
  labelPlural: string;
  fkField?: "unidad_administrativa_id" | "departamento_id" | "tipo_cargo_id";
  fkLabel?: string;
  hasCiudad?: boolean;
  hasDireccion?: boolean;
  hasDescripcion?: boolean;
}

export const CATALOGO_CONFIGS: Record<CatalogoTipoSlug, CatalogoConfig> = {
  unidades: {
    slug: "unidades",
    table: "unidades_administrativas",
    labelSingular: "Unidad Administrativa",
    labelPlural: "Unidades Administrativas",
    hasDescripcion: true,
  },
  departamentos: {
    slug: "departamentos",
    table: "departamentos",
    labelSingular: "Departamento",
    labelPlural: "Departamentos",
    fkField: "unidad_administrativa_id",
    fkLabel: "Unidad Administrativa",
    hasDescripcion: true,
  },
  areas: {
    slug: "areas",
    table: "areas",
    labelSingular: "Área",
    labelPlural: "Áreas",
    fkField: "departamento_id",
    fkLabel: "Departamento",
    hasDescripcion: true,
  },
  sucursales: {
    slug: "sucursales",
    table: "sucursales",
    labelSingular: "Sucursal",
    labelPlural: "Sucursales",
    hasCiudad: true,
    hasDireccion: true,
  },
  "tipos-cargo": {
    slug: "tipos-cargo",
    table: "tipos_cargo",
    labelSingular: "Tipo de Cargo",
    labelPlural: "Tipos de Cargo",
    hasDescripcion: true,
  },
  cargos: {
    slug: "cargos",
    table: "cargos",
    labelSingular: "Cargo",
    labelPlural: "Cargos",
    fkField: "tipo_cargo_id",
    fkLabel: "Tipo de Cargo",
    hasDescripcion: true,
  },
};

export function parseCatalogoTipo(raw: unknown): CatalogoConfig | null {
  if (typeof raw !== "string") return null;
  return CATALOGO_CONFIGS[raw as CatalogoTipoSlug] ?? null;
}

export function trimOrNull(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}
