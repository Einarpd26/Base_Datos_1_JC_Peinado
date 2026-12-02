import { createClient as createGenericClient } from "@supabase/supabase-js";
import { createServerClient, serializeCookieHeader } from "@supabase/ssr";
import type { NextApiRequest, NextApiResponse, GetServerSidePropsContext } from "next";
import { NOMBRE_COOKIE_SESION } from "./cookie";
import type { Database } from "@/types/database";

function getAdminEnv() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!supabaseUrl || !serviceRoleKey) {
    throw new Error(
      "Faltan variables de entorno de servidor: NEXT_PUBLIC_SUPABASE_URL o SUPABASE_SERVICE_ROLE_KEY"
    );
  }
  return { supabaseUrl, serviceRoleKey };
}

/**
 * Cliente administrativo (service_role) sobre el esquema `public` (roles, usuario_roles, bitacora, intentos_login, auth.admin).
 * SOLO debe usarse en el servidor (API Routes). Nunca en el navegador.
 */
export function createAdminClient() {
  const { supabaseUrl, serviceRoleKey } = getAdminEnv();
  return createGenericClient<Database>(supabaseUrl, serviceRoleKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });
}

/**
 * Cliente administrativo (service_role) apuntando explícitamente al esquema `rrhh`.
 * El esquema `rrhh` tiene RLS habilitado sin políticas públicas: solo el backend accede.
 */
export function createRrhhAdminClient() {
  const { supabaseUrl, serviceRoleKey } = getAdminEnv();
  return createGenericClient<Database, "rrhh">(supabaseUrl, serviceRoleKey, {
    db: { schema: "rrhh" },
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });
}

/**
 * Cliente SSR con lectura/escritura de cookies HttpOnly para autenticar peticiones HTTP.
 */
export function createServerClientForReqRes(
  req: NextApiRequest | GetServerSidePropsContext["req"],
  res: NextApiResponse | GetServerSidePropsContext["res"]
) {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!supabaseUrl || !supabaseAnonKey) {
    throw new Error("Faltan variables de entorno públicas de Supabase");
  }

  return createServerClient<Database>(supabaseUrl, supabaseAnonKey, {
    cookieOptions: { name: NOMBRE_COOKIE_SESION },
    cookies: {
      getAll() {
        return Object.entries(req.cookies).map(([name, value]) => ({
          name,
          value: value ?? "",
        }));
      },
      setAll(cookiesToSet) {
        const newHeaders = cookiesToSet.map(({ name, value, options }) =>
          serializeCookieHeader(name, value, {
            ...options,
            secure: options?.secure ?? process.env.NODE_ENV === "production",
          })
        );

        const existing = res.getHeader("Set-Cookie");
        const existingHeaders = Array.isArray(existing)
          ? existing.map(String)
          : existing != null
            ? [String(existing)]
            : [];

        res.setHeader("Set-Cookie", [...existingHeaders, ...newHeaders]);
      },
    },
  });
}
