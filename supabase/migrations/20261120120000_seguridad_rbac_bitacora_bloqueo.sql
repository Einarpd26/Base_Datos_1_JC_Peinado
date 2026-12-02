-- ============================================================
-- Migration 0002: Capa de Seguridad (RBAC, Bitácora UTC 0 y Bloqueo Escalonado)
-- Adaptado de Portal Watts para el proyecto INF-312 Base de Datos I.
-- Se ubica en el esquema `public` para mantener el esquema `rrhh`
-- 100% enfocado en el modelo relacional 3FN del departamento de RRHH.
-- ============================================================

-- 1. Catálogo de roles con permisos atómicos (recurso:accion)
create table if not exists public.roles (
  id          bigint generated always as identity primary key,
  codigo      text not null unique,
  nombre      text not null,
  descripcion text,
  permisos    text[] not null default '{}',
  created_at  timestamptz not null default now()
);

comment on table public.roles is 'Catálogo de roles RBAC con permisos atómicos en formato recurso:accion.';

-- 2. Asignación de roles a personas del esquema rrhh con alcance territorial
create table if not exists public.usuario_roles (
  id           bigint generated always as identity primary key,
  persona_id   bigint not null references rrhh.personas (id) on delete cascade,
  rol_id       bigint not null references public.roles (id) on delete restrict,
  alcance_tipo text not null default 'GLOBAL'
    check (alcance_tipo in ('GLOBAL', 'SUCURSAL')),
  sucursal_id  bigint references rrhh.sucursales (id) on delete restrict,
  created_at   timestamptz not null default now(),
  constraint chk_usuario_roles_alcance_sucursal check (
    (alcance_tipo = 'GLOBAL' and sucursal_id is null) or
    (alcance_tipo = 'SUCURSAL' and sucursal_id is not null)
  )
);

comment on table public.usuario_roles is 'Relación entre rrhh.personas y public.roles con delimitación de alcance GLOBAL o SUCURSAL.';

create unique index if not exists unique_usuario_roles_global_idx
  on public.usuario_roles (persona_id, rol_id)
  where (sucursal_id is null);

create unique index if not exists unique_usuario_roles_sucursal_idx
  on public.usuario_roles (persona_id, rol_id, sucursal_id)
  where (sucursal_id is not null);

create index if not exists usuario_roles_persona_idx on public.usuario_roles (persona_id);
create index if not exists usuario_roles_rol_idx     on public.usuario_roles (rol_id);

-- 3. Bitácora central de transacciones y auditoría (UTC 0)
create table if not exists public.bitacora (
  id            bigint generated always as identity primary key,
  persona_id    bigint references rrhh.personas (id) on delete set null,
  auth_user_id  uuid references auth.users (id) on delete set null,
  usuario_email text not null,
  usuario_rol   text,
  modulo        text not null,
  accion        text not null,
  descripcion   text not null,
  direccion_ip  text,
  user_agent    text,
  detalles_json jsonb not null default '{}'::jsonb,
  created_at    timestamptz not null default timezone('utc', now())
);

comment on table public.bitacora is 'Bitácora inmutable de auditoría de seguridad y operaciones CRUD en UTC 0.';

create index if not exists idx_bitacora_created_at    on public.bitacora (created_at desc);
create index if not exists idx_bitacora_modulo        on public.bitacora (modulo);
create index if not exists idx_bitacora_accion        on public.bitacora (accion);
create index if not exists idx_bitacora_usuario_email on public.bitacora (usuario_email);
create index if not exists idx_bitacora_persona_id    on public.bitacora (persona_id);

-- 4. Control de intentos fallidos y bloqueo escalonado por par (email, ip)
create table if not exists public.intentos_login (
  id                  bigint generated always as identity primary key,
  email               text not null,
  ip                  text not null default 'desconocida',
  intentos_fallidos   integer not null default 0,
  bloqueos_acumulados integer not null default 0,
  bloqueado_hasta     timestamptz,
  es_permanente       boolean not null default false,
  ultimo_intento      timestamptz not null default timezone('utc', now()),
  ultimo_desbloqueo   timestamptz,
  desbloqueado_por    text,
  created_at          timestamptz not null default timezone('utc', now()),
  constraint intentos_login_email_ip_key unique (email, ip)
);

comment on table public.intentos_login is 'Control de intentos fallidos por (email, ip): 15 min, 1 hora y bloqueo permanente.';

create index if not exists idx_intentos_login_email           on public.intentos_login (email);
create index if not exists idx_intentos_login_bloqueado_hasta on public.intentos_login (bloqueado_hasta);

-- 5. Seguridad: RLS activo sin políticas públicas; solo service_role accede desde API Routes
alter table public.roles           enable row level security;
alter table public.usuario_roles   enable row level security;
alter table public.bitacora        enable row level security;
alter table public.intentos_login  enable row level security;

revoke all on table public.roles, public.usuario_roles, public.bitacora, public.intentos_login from anon, authenticated;
grant all on table public.roles, public.usuario_roles, public.bitacora, public.intentos_login to service_role;
grant usage, select on all sequences in schema public to service_role;
