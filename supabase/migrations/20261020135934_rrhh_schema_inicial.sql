-- ============================================================
-- Migration 0001: esquema inicial RRHH (Caramelos Watts)
-- Fuente: ADR-001, ADR-002 (incl. §3.H), proyecto/fase1/diagrama.dbml
-- Requiere PostgreSQL 15+ (UNIQUE NULLS NOT DISTINCT)
-- Texto como text; dominios cerrados modelados con text + CHECK (sin tipos enum)
-- Fuera de dominio: turnos y control de asistencia (ADR-003 descartado)
-- ============================================================

create schema if not exists rrhh;

-- ------------------------------------------------------------
-- 1. Estructura organizacional
-- ------------------------------------------------------------
create table rrhh.unidades_administrativas (
  id          bigint generated always as identity primary key,
  nombre      text not null unique
    check (nombre ~ '^\S(.*\S)?$'),
  descripcion text,
  activo      boolean not null default true,
  created_at  timestamptz not null default now()
);

create table rrhh.departamentos (
  id                       bigint generated always as identity primary key,
  unidad_administrativa_id bigint not null
    references rrhh.unidades_administrativas (id) on delete restrict,
  nombre                   text not null unique
    check (nombre ~ '^\S(.*\S)?$'),
  descripcion              text,
  activo                   boolean not null default true,
  created_at               timestamptz not null default now()
);
create index departamentos_unidad_idx on rrhh.departamentos (unidad_administrativa_id);

create table rrhh.areas (
  id              bigint generated always as identity primary key,
  departamento_id bigint not null
    references rrhh.departamentos (id) on delete cascade,
  nombre          text not null
    check (nombre ~ '^\S(.*\S)?$'),
  descripcion     text,
  activo          boolean not null default true,
  created_at      timestamptz not null default now(),
  constraint areas_departamento_nombre_key unique (departamento_id, nombre),
  -- destino de la FK compuesta de asignaciones_laborales: ata el área a su departamento
  constraint areas_id_departamento_key unique (id, departamento_id)
);

create table rrhh.sucursales (
  id         bigint generated always as identity primary key,
  nombre     text not null
    check (nombre ~ '^\S(.*\S)?$'),
  ciudad     text not null
    check (ciudad ~ '^\S(.*\S)?$'),
  direccion  text,
  activo     boolean not null default true,
  created_at timestamptz not null default now(),
  constraint sucursales_ciudad_nombre_key unique (ciudad, nombre)
);

-- ------------------------------------------------------------
-- 2. Catálogo de puestos
-- ------------------------------------------------------------
create table rrhh.tipos_cargo (
  id          bigint generated always as identity primary key,
  nombre      text not null unique
    check (nombre ~ '^\S(.*\S)?$'),
  descripcion text,
  activo      boolean not null default true,
  created_at  timestamptz not null default now()
);

create table rrhh.cargos (
  id            bigint generated always as identity primary key,
  tipo_cargo_id bigint not null
    references rrhh.tipos_cargo (id) on delete restrict,
  nombre        text not null unique
    check (nombre ~ '^\S(.*\S)?$'),
  descripcion   text,
  activo        boolean not null default true,
  created_at    timestamptz not null default now()
);
create index cargos_tipo_cargo_idx on rrhh.cargos (tipo_cargo_id);

-- ------------------------------------------------------------
-- 3. Identidad y legajo personal
-- ------------------------------------------------------------
create table rrhh.personas (
  id                       bigint generated always as identity primary key,
  usuario_id               uuid unique,  -- referencia lógica a auth.users, sin FK física (ADR-002 §3.H)
  primer_nombre            text not null
    check (primer_nombre ~ '^\S(.*\S)?$'),
  segundo_nombre           text
    check (segundo_nombre ~ '^\S(.*\S)?$'),
  apellido_paterno         text not null
    check (apellido_paterno ~ '^\S(.*\S)?$'),
  apellido_materno         text
    check (apellido_materno ~ '^\S(.*\S)?$'),
  tipo_documento_identidad text not null default 'ci'
    check (tipo_documento_identidad in ('ci', 'carnet_extranjeria', 'pasaporte')),
  nro_documento            text not null,
  ci_complemento           text,
  ci_expedicion            text
    check (ci_expedicion in ('SC', 'LP', 'CB', 'OR', 'PT', 'TJ', 'CH', 'BE', 'PD', 'EXT')),
  nacionalidad             text not null default 'boliviana',
  fecha_nacimiento         date,
  genero                   text not null
    check (genero in ('M', 'F', 'otro')),
  nombre_completo          text generated always as (
    primer_nombre
    || coalesce(' ' || segundo_nombre, '')
    || ' ' || apellido_paterno
    || coalesce(' ' || apellido_materno, '')
  ) stored,
  celular                  text,
  celular_alternativo      text,
  email_personal           text,
  direccion                text,
  banco                    text,
  nro_cuenta               text,
  tipo_cuenta              text
    check (tipo_cuenta in ('ahorro', 'corriente')),
  emergencia_nombre        text,
  emergencia_celular       text,
  emergencia_parentesco    text,
  created_at               timestamptz not null default now(),
  updated_at               timestamptz not null default now(),
  constraint personas_identidad_unique
    unique nulls not distinct (tipo_documento_identidad, nro_documento, ci_complemento),
  -- el UNIQUE no valida contenido: sin esto '123' y '123 ' (o NULL y '') serían documentos distintos.
  -- \S+ y no btrim: btrim solo quita espacios y dejaría pasar tabs o saltos de línea al copiar y pegar.
  constraint personas_nro_documento_limpio_chk
    check (nro_documento ~ '^\S+$'),
  constraint personas_ci_complemento_limpio_chk
    check (ci_complemento is null
           or (ci_complemento ~ '^\S+$' and ci_complemento = upper(ci_complemento))),
  -- complemento SEGIP y expedición solo existen en el CI; un pasaporte o carnet de extranjería no los tiene
  constraint personas_ci_campos_coherencia_chk
    check (tipo_documento_identidad = 'ci' or (ci_complemento is null and ci_expedicion is null)),
  -- datos bancarios: banco y número van juntos, y el tipo de cuenta no existe sin cuenta
  constraint personas_cuenta_bancaria_chk
    check ((banco is null) = (nro_cuenta is null) and (tipo_cuenta is null or nro_cuenta is not null))
);

create table rrhh.personas_documentos (
  id             bigint generated always as identity primary key,
  persona_id     bigint not null
    references rrhh.personas (id) on delete cascade,
  tipo           text not null
    check (tipo in ('cv', 'contrato', 'otro')),
  nombre_archivo text not null,
  storage_path   text not null unique,  -- ruta relativa al bucket; la URL se resuelve en runtime (agnóstico al proveedor)
  created_at     timestamptz not null default now()
);
create index personas_documentos_persona_idx on rrhh.personas_documentos (persona_id, created_at);

-- ------------------------------------------------------------
-- 4. Asignación laboral (placement / contrato)
-- ------------------------------------------------------------
create table rrhh.asignaciones_laborales (
  id                bigint generated always as identity primary key,
  persona_id        bigint not null
    references rrhh.personas (id) on delete restrict,
  cargo_id          bigint not null
    references rrhh.cargos (id) on delete restrict,
  sucursal_id       bigint not null
    references rrhh.sucursales (id) on delete restrict,
  departamento_id   bigint not null
    references rrhh.departamentos (id) on delete restrict,
  area_id           bigint,
  tipo_relacion    text not null default 'dependiente'
    check (tipo_relacion in ('dependiente', 'freelance', 'contrato_servicio', 'pasantia')),
  tipo_jornada      text not null default 'tiempo_completo'
    check (tipo_jornada in ('tiempo_completo', 'medio_tiempo', 'por_horas')),
  modalidad_trabajo text not null default 'presencial'
    check (modalidad_trabajo in ('presencial', 'remoto', 'hibrido')),
  frecuencia_pago   text not null default 'mensual'
    check (frecuencia_pago in ('mensual', 'quincenal')),
  fecha_inicio      date not null,
  fecha_fin         date,
  motivo_fin        text
    check (motivo_fin in ('renuncia', 'despido', 'fin_contrato', 'jubilacion', 'mutuo_acuerdo', 'abandono', 'otro')),
  nota_fin          text,
  estado            text not null default 'activo'
    check (estado in ('activo', 'inactivo')),
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now(),
  -- area_id debe pertenecer a departamento_id (ADR-001). Con area_id nulo la FK no se evalúa (MATCH SIMPLE).
  -- Cubre también el otro lado: mover un área de departamento falla mientras haya asignaciones que la usen.
  constraint asignaciones_area_departamento_fk
    foreign key (area_id, departamento_id) references rrhh.areas (id, departamento_id)
    on delete restrict,
  constraint asignaciones_fechas_chk check (fecha_fin is null or fecha_fin >= fecha_inicio),
  -- el motivo de fin solo tiene sentido si la asignación tiene fecha de fin
  constraint asignaciones_motivo_fin_chk check (motivo_fin is null or fecha_fin is not null),
  -- la nota explica el motivo: no existe sin motivo, es obligatoria si el motivo es 'otro' y llega limpia
  constraint asignaciones_nota_fin_chk check (
    (nota_fin is null or (nota_fin <> '' and nota_fin = btrim(nota_fin) and motivo_fin is not null))
    and (motivo_fin is distinct from 'otro' or nota_fin is not null)
  )
);
create index asignaciones_sucursal_idx     on rrhh.asignaciones_laborales (sucursal_id);
create index asignaciones_persona_fin_idx  on rrhh.asignaciones_laborales (persona_id, fecha_fin);
create index asignaciones_cargo_idx        on rrhh.asignaciones_laborales (cargo_id);
create index asignaciones_departamento_idx on rrhh.asignaciones_laborales (departamento_id);
create index asignaciones_area_idx         on rrhh.asignaciones_laborales (area_id);
-- A lo sumo una asignación vigente por persona y tipo de relación (dependiente + freelance a la vez sí es válido)
create unique index asignaciones_vigente_uidx
  on rrhh.asignaciones_laborales (persona_id, tipo_relacion)
  where fecha_fin is null;

-- ------------------------------------------------------------
-- 5. Compensaciones (historial económico)
-- ------------------------------------------------------------
create table rrhh.compensaciones (
  id                    bigint generated always as identity primary key,
  asignacion_laboral_id bigint not null
    references rrhh.asignaciones_laborales (id) on delete restrict,
  sueldo_base           numeric(12,2) not null,
  moneda                text not null default 'BOB',
  tipo_pago             text not null default 'fijo'
    check (tipo_pago in ('fijo', 'comisionista', 'mixto')),
  fecha_inicio          date not null,
  fecha_fin             date,
  motivo_cambio         text,
  anulado_en            timestamptz,
  anulado_por           uuid,  -- referencia lógica a auth.users, sin FK física (ADR-002 §3.H)
  created_at            timestamptz not null default now(),
  constraint compensaciones_sueldo_chk  check (sueldo_base >= 0),
  constraint compensaciones_moneda_chk  check (moneda ~ '^[A-Z]{3}$'),
  constraint compensaciones_fechas_chk  check (fecha_fin is null or fecha_fin >= fecha_inicio),
  constraint compensaciones_anulacion_chk check ((anulado_en is null) = (anulado_por is null))
);
create index compensaciones_vigencia_idx
  on rrhh.compensaciones (asignacion_laboral_id, fecha_fin, anulado_en);
-- A lo sumo una compensación vigente y no anulada por asignación (ADR-002 §5.1)
create unique index compensaciones_vigente_uidx
  on rrhh.compensaciones (asignacion_laboral_id)
  where fecha_fin is null and anulado_en is null;

-- ------------------------------------------------------------
-- 6. Triggers de integridad
-- ------------------------------------------------------------
create function rrhh.set_updated_at() returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create trigger personas_set_updated_at
  before update on rrhh.personas
  for each row execute function rrhh.set_updated_at();

create trigger asignaciones_set_updated_at
  before update on rrhh.asignaciones_laborales
  for each row execute function rrhh.set_updated_at();

-- La compensación (no anulada) queda dentro de la vigencia de su asignación (ADR-002 §5.2):
-- inicia en o después de fecha_inicio y, si la asignación terminó, termina en o antes de su fecha_fin.
-- Se valida desde los dos lados: al tocar la compensación y al mover las fechas de la asignación.
create function rrhh.check_compensacion_vigencia() returns trigger
language plpgsql
set search_path = ''
as $$
declare
  v_inicio date;
  v_fin    date;
begin
  if new.anulado_en is not null then
    return new;
  end if;
  select al.fecha_inicio, al.fecha_fin into v_inicio, v_fin
  from rrhh.asignaciones_laborales al
  where al.id = new.asignacion_laboral_id;

  if new.fecha_inicio < v_inicio then
    raise exception 'La compensacion no puede iniciar antes de la asignacion laboral %', new.asignacion_laboral_id
      using errcode = 'check_violation';
  end if;
  if v_fin is not null
     and (new.fecha_inicio > v_fin or new.fecha_fin is null or new.fecha_fin > v_fin) then
    raise exception 'La compensacion debe terminar a mas tardar al cierre (%) de la asignacion laboral %', v_fin, new.asignacion_laboral_id
      using errcode = 'check_violation';
  end if;
  return new;
end;
$$;

create trigger compensaciones_vigencia_chk
  before insert or update of asignacion_laboral_id, fecha_inicio, fecha_fin, anulado_en on rrhh.compensaciones
  for each row execute function rrhh.check_compensacion_vigencia();

create function rrhh.check_asignacion_compensaciones() returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if exists (
    select 1 from rrhh.compensaciones c
    where c.asignacion_laboral_id = new.id
      and c.anulado_en is null
      and (c.fecha_inicio < new.fecha_inicio
           or (new.fecha_fin is not null
               and (c.fecha_inicio > new.fecha_fin or c.fecha_fin is null or c.fecha_fin > new.fecha_fin)))
  ) then
    raise exception 'Las fechas de la asignacion laboral % dejan compensaciones fuera de su vigencia (cierre primero la compensacion)', new.id
      using errcode = 'check_violation';
  end if;
  return new;
end;
$$;

create trigger asignaciones_compensaciones_chk
  before update of fecha_inicio, fecha_fin on rrhh.asignaciones_laborales
  for each row execute function rrhh.check_asignacion_compensaciones();

-- El historial salarial no se reescribe: solo se cierra (fecha_fin), se explica (motivo_cambio) o se anula.
-- Para corregir un sueldo se anula la fila y se registra otra.
create function rrhh.protect_compensacion_historial() returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if (new.id, new.asignacion_laboral_id, new.sueldo_base, new.moneda, new.tipo_pago, new.fecha_inicio, new.created_at)
     is distinct from
     (old.id, old.asignacion_laboral_id, old.sueldo_base, old.moneda, old.tipo_pago, old.fecha_inicio, old.created_at) then
    raise exception 'La compensacion % es historial: solo se pueden cambiar fecha_fin, motivo_cambio y la anulacion', old.id
      using errcode = 'check_violation';
  end if;
  return new;
end;
$$;

create trigger compensaciones_historial_inmutable
  before update on rrhh.compensaciones
  for each row execute function rrhh.protect_compensacion_historial();

-- ------------------------------------------------------------
-- 7. Diccionario de datos (solo columnas cuyo significado no es obvio)
-- ------------------------------------------------------------
comment on column rrhh.personas.usuario_id is
  'Vínculo lógico opcional con auth.users. Sin FK física (ADR-002 §3.H).';
comment on column rrhh.personas.nro_documento is
  'Número del documento de identidad, sin ningún espacio en blanco. Junto con el tipo y el complemento identifica a la persona.';
comment on column rrhh.personas.ci_complemento is
  'Complemento alfanumérico SEGIP del CI (ej. 1A), en mayúsculas. Nulo si no existe o el documento no es CI.';
comment on column rrhh.personas.ci_expedicion is
  'Departamento emisor del CI (o EXT). Opcional y sin default: ya no es obligatorio en Bolivia y un valor por defecto sería un dato falso.';
comment on column rrhh.personas.nombre_completo is
  'Columna generada y persistida a partir de nombres y apellidos. No se escribe.';
comment on column rrhh.personas_documentos.storage_path is
  'Ruta relativa dentro del bucket. La URL (firmada o pública) se resuelve en runtime; no se guarda.';
comment on column rrhh.asignaciones_laborales.departamento_id is
  'Obligatorio aunque haya área: desnormalización intencional (ADR-001) que evita joins con coalescencia en consultas por departamento.';
comment on column rrhh.asignaciones_laborales.area_id is
  'Opcional. Si existe debe pertenecer a departamento_id (lo valida la FK compuesta asignaciones_area_departamento_fk).';
comment on column rrhh.asignaciones_laborales.fecha_fin is
  'Nula mientras la asignación está vigente. Es el dato confiable de vigencia: estado no se recalcula solo.';
comment on column rrhh.asignaciones_laborales.motivo_fin is
  'Por qué terminó la relación (lista cerrada). Solo puede existir si hay fecha_fin.';
comment on column rrhh.asignaciones_laborales.nota_fin is
  'Detalle libre del motivo de fin. Obligatoria cuando motivo_fin es otro; no puede existir sin motivo_fin.';
comment on column rrhh.compensaciones.sueldo_base is
  'Salario contractual pactado recurrente (fijo o piso garantizado). Las comisiones se procesan en nómina.';
comment on column rrhh.compensaciones.fecha_fin is
  'Cierre real de vigencia del paquete salarial. Nula si es la compensación vigente.';
comment on column rrhh.compensaciones.anulado_en is
  'Anulación lógica: no nula si el registro se cargó por error y no representa un hecho salarial (ADR-002 §3.H).';
comment on column rrhh.compensaciones.anulado_por is
  'Usuario que anuló el registro. Referencia lógica a auth.users, sin FK física. Nulo si y solo si anulado_en es nulo.';

-- ------------------------------------------------------------
-- 8. Seguridad: RLS activo, sin políticas ni grants a anon/authenticated.
--    Solo service_role (backend) accede hasta definir políticas.
-- ------------------------------------------------------------
alter table rrhh.unidades_administrativas enable row level security;
alter table rrhh.departamentos            enable row level security;
alter table rrhh.areas                    enable row level security;
alter table rrhh.sucursales               enable row level security;
alter table rrhh.tipos_cargo              enable row level security;
alter table rrhh.cargos                   enable row level security;
alter table rrhh.personas                 enable row level security;
alter table rrhh.personas_documentos      enable row level security;
alter table rrhh.asignaciones_laborales   enable row level security;
alter table rrhh.compensaciones           enable row level security;

-- Las funciones de trigger no deben ser ejecutables por PUBLIC (el privilegio se comprueba al crear el
-- trigger, no al dispararlo, así que los triggers siguen funcionando).
revoke execute on all functions in schema rrhh from public;

grant usage on schema rrhh to service_role;
grant all on all tables    in schema rrhh to service_role;
grant all on all sequences in schema rrhh to service_role;
alter default privileges in schema rrhh grant all on tables    to service_role;
alter default privileges in schema rrhh grant all on sequences to service_role;
-- Los objetos nuevos de rrhh nacen cerrados para anon y authenticated: olvidar un GRANT falla con
-- "permission denied" en lugar de abrir datos.
alter default privileges in schema rrhh revoke all on tables    from anon, authenticated;
alter default privileges in schema rrhh revoke all on sequences from anon, authenticated;
