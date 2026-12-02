import type { IncomingMessage } from "node:http";

export function getClientIp(
  req: IncomingMessage & { headers: Record<string, string | string[] | undefined> },
  trustedHops: number = Number.parseInt(process.env.TRUSTED_PROXY_HOPS ?? "0", 10) || 0
): string {
  if (trustedHops > 0) {
    const raw = req.headers["x-forwarded-for"];
    const chain = (Array.isArray(raw) ? raw.join(",") : raw ?? "")
      .split(",")
      .map((ip) => ip.trim())
      .filter(Boolean);
    const candidate = chain[chain.length - trustedHops];
    if (candidate) return candidate;
  }
  return req.socket?.remoteAddress || "desconocida";
}

export function getClientUserAgent(
  req: IncomingMessage & { headers: Record<string, string | string[] | undefined> }
): string {
  const ua = req.headers["user-agent"];
  return typeof ua === "string" ? ua : "Desconocido";
}

export function formatToUtcString(dateInput?: string | Date | null): string {
  if (!dateInput) return "N/A";
  const d = typeof dateInput === "string" ? new Date(dateInput) : dateInput;
  if (isNaN(d.getTime())) return "Fecha inválida";

  const pad = (n: number) => n.toString().padStart(2, "0");
  const year = d.getUTCFullYear();
  const month = pad(d.getUTCMonth() + 1);
  const day = pad(d.getUTCDate());
  const hours = pad(d.getUTCHours());
  const minutes = pad(d.getUTCMinutes());
  const seconds = pad(d.getUTCSeconds());

  return `${year}-${month}-${day} ${hours}:${minutes}:${seconds} UTC`;
}

export function sanitizarTerminoBusqueda(termino: string): string | null {
  const limpio = termino.replace(/[,()"\\%_*]/g, "").trim();
  return limpio.length > 0 ? limpio : null;
}

export const MODULOS_BITACORA = [
  "AUTENTICACION",
  "ACCESOS",
  "CATALOGOS",
  "PERSONAS",
  "ASIGNACIONES",
  "COMPENSACIONES",
] as const;

export const ACCIONES_BITACORA = [
  "INICIO_SESION",
  "CIERRE_SESION",
  "LOGIN_FALLIDO",
  "LOGIN_RECHAZADO",
  "BLOQUEO_TEMPORAL_15M",
  "BLOQUEO_TEMPORAL_1H",
  "BLOQUEO_PERMANENTE",
  "DESBLOQUEO_CUENTA",
  "ALERTA_ATAQUE_DISTRIBUIDO",
  "SOLICITUD_RECUPERACION_PASSWORD",
  "RECUPERACION_PASSWORD",
  "CAMBIO_PASSWORD",
  "INVITAR_USUARIO",
  "ACTUALIZAR_ROL_USUARIO",
  "REVOCAR_ACCESO",
  "CREAR_CATALOGO",
  "EDITAR_CATALOGO",
  "ELIMINAR_CATALOGO",
  "CREAR_PERSONA",
  "EDITAR_PERSONA",
  "ELIMINAR_PERSONA",
  "CREAR_ASIGNACION",
  "EDITAR_ASIGNACION",
  "FINALIZAR_ASIGNACION",
  "CREAR_COMPENSACION",
  "CERRAR_COMPENSACION",
  "ANULAR_COMPENSACION",
] as const;

export interface BitacoraRow {
  id: number;
  persona_id: number | null;
  auth_user_id: string | null;
  usuario_email: string;
  usuario_rol: string | null;
  modulo: string;
  accion: string;
  descripcion: string;
  direccion_ip: string | null;
  user_agent: string | null;
  detalles_json: Record<string, unknown> | null;
  created_at: string;
}

export function getModuloBadgeClasses(modulo: string): string {
  switch (modulo) {
    case "AUTENTICACION":
      return "bg-blue-50 text-blue-700 border-blue-200";
    case "ACCESOS":
      return "bg-purple-50 text-purple-700 border-purple-200";
    case "CATALOGOS":
      return "bg-amber-50 text-amber-700 border-amber-200";
    case "PERSONAS":
      return "bg-emerald-50 text-emerald-700 border-emerald-200";
    case "ASIGNACIONES":
      return "bg-cyan-50 text-cyan-700 border-cyan-200";
    case "COMPENSACIONES":
      return "bg-indigo-50 text-indigo-700 border-indigo-200";
    default:
      return "bg-gray-100 text-gray-700 border-gray-200";
  }
}

export function getAccionBadgeClasses(accion: string): string {
  if (accion === "INICIO_SESION") return "bg-emerald-100 text-emerald-800";
  if (accion === "CIERRE_SESION") return "bg-slate-100 text-slate-700";
  if (accion.includes("FALLIDO") || accion.includes("RECHAZADO")) return "bg-red-100 text-red-800";
  if (accion.includes("BLOQUEO") || accion.includes("ALERTA")) return "bg-orange-100 text-orange-800";
  if (accion.includes("DESBLOQUEO") || accion.includes("RECUPERACION")) return "bg-violet-100 text-violet-800";
  if (accion.startsWith("CREAR") || accion === "INVITAR_USUARIO") return "bg-sky-100 text-sky-800";
  if (accion.startsWith("EDITAR") || accion.startsWith("ACTUALIZAR") || accion === "CAMBIO_PASSWORD" || accion === "CERRAR_COMPENSACION") {
    return "bg-amber-100 text-amber-800";
  }
  if (accion.startsWith("ELIMINAR") || accion.startsWith("FINALIZAR") || accion.startsWith("ANULAR") || accion === "REVOCAR_ACCESO") {
    return "bg-rose-100 text-rose-800";
  }
  return "bg-gray-100 text-gray-700";
}
