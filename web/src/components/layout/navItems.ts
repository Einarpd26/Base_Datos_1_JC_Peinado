export interface NavItem {
  href: string;
  label: string;
  permission?: string;
}

export const OPERATION_GROUP_LABEL = "Gestión RRHH";
export const MANAGEMENT_GROUP_LABEL = "Administración";

export const OPERATION_GROUP: NavItem[] = [
  { href: "/", label: "Inicio" },
  { href: "/personas", label: "Personal", permission: "personas:ver" },
  { href: "/reportes", label: "Reportes SQL", permission: "reportes:ver" },
];

export const MANAGEMENT_GROUP: NavItem[] = [
  { href: "/catalogos", label: "Catálogos", permission: "catalogos:gestionar" },
  { href: "/admin/usuarios", label: "Usuarios", permission: "usuarios:gestionar" },
  { href: "/admin/bitacora", label: "Bitácora", permission: "bitacora:consultar" },
];

export function hasNavPermission(permisos: string[], item: NavItem): boolean {
  if (!item.permission) return true;
  return permisos.includes(item.permission);
}
