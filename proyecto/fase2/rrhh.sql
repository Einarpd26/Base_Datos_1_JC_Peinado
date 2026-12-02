-- ============================================================
-- rrhh.sql
-- Proyecto Final INF-312 Base de Datos I — UAGRM
-- Sistema de gestión de RRHH — Fábrica de Caramelos y Mermeladas Watts Casal S.R.L.
-- Docente: Ing. Msc. Juan Carlos Peinado Pereira
-- Estudiante: Einar Padilla Delgadillo
-- Fecha: 2026-12-01
--
-- Requisitos del motor: PostgreSQL 15+ (UNIQUE NULLS NOT DISTINCT)
-- Fuentes: ADR-001, ADR-002, proyecto/fase1/diagrama.dbml,
--          supabase/migrations/20261020135934_rrhh_schema_inicial.sql,
--          supabase/migrations/20261120120100_rrhh_vistas_reportes.sql y
--          supabase/seed.sql (secciones 1 a 5).
-- Nota: Los privilegios RLS exclusivos de Supabase (service_role, anon, authenticated)
--       se administran en la migración homóloga de supabase/migrations/.
-- ============================================================

-- ============================================================
-- DDL: CREAR ESQUEMA, TABLAS, RESTRICCIONES, ÍNDICES Y TRIGGERS
-- ============================================================
drop schema if exists rrhh cascade;
create schema rrhh;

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
  constraint personas_nro_documento_limpio_chk
    check (nro_documento ~ '^\S+$'),
  constraint personas_ci_complemento_limpio_chk
    check (ci_complemento is null
           or (ci_complemento ~ '^\S+$' and ci_complemento = upper(ci_complemento))),
  constraint personas_ci_campos_coherencia_chk
    check (tipo_documento_identidad = 'ci' or (ci_complemento is null and ci_expedicion is null)),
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
  storage_path   text not null unique,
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
  tipo_relacion     text not null default 'dependiente'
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
  constraint asignaciones_area_departamento_fk
    foreign key (area_id, departamento_id) references rrhh.areas (id, departamento_id)
    on delete restrict,
  constraint asignaciones_fechas_chk check (fecha_fin is null or fecha_fin >= fecha_inicio),
  constraint asignaciones_motivo_fin_chk check (motivo_fin is null or fecha_fin is not null),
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
  anulado_por           uuid,
  created_at            timestamptz not null default now(),
  constraint compensaciones_sueldo_chk  check (sueldo_base >= 0),
  constraint compensaciones_moneda_chk  check (moneda ~ '^[A-Z]{3}$'),
  constraint compensaciones_fechas_chk  check (fecha_fin is null or fecha_fin >= fecha_inicio),
  constraint compensaciones_anulacion_chk check ((anulado_en is null) = (anulado_por is null))
);
create index compensaciones_vigencia_idx
  on rrhh.compensaciones (asignacion_laboral_id, fecha_fin, anulado_en);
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
-- 7. Diccionario de datos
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

-- ============================================================
-- DML: INSERTAR DATOS DE PRUEBA (Caramelos Watts Casal S.R.L.)
-- ============================================================
-- 1. Estructura organizacional
insert into rrhh.unidades_administrativas (nombre, descripcion) values
  ('Unidad Administrativa', 'Gestión corporativa y de soporte'),
  ('Unidad Operativa',      'Producción y logística'),
  ('Unidad Comercial',      'Ventas y marketing');

insert into rrhh.departamentos (unidad_administrativa_id, nombre)
select u.id, v.depto
from (values
  ('Unidad Administrativa', 'Gerencia General'),
  ('Unidad Administrativa', 'Recursos Humanos'),
  ('Unidad Administrativa', 'Contabilidad y Finanzas'),
  ('Unidad Administrativa', 'Sistemas'),
  ('Unidad Operativa',      'Producción'),
  ('Unidad Operativa',      'Almacén y Logística'),
  ('Unidad Operativa',      'Control de Calidad'),
  ('Unidad Comercial',      'Ventas'),
  ('Unidad Comercial',      'Marketing')
) as v (unidad, depto)
join rrhh.unidades_administrativas u on u.nombre = v.unidad;

insert into rrhh.areas (departamento_id, nombre)
select d.id, v.area
from (values
  ('Recursos Humanos',        'Reclutamiento y Selección'),
  ('Recursos Humanos',        'Nómina'),
  ('Contabilidad y Finanzas', 'Cuentas por Pagar'),
  ('Producción',              'Mezclado y Cocción'),
  ('Producción',              'Envasado'),
  ('Almacén y Logística',     'Distribución'),
  ('Ventas',                  'Ventas Mayoristas'),
  ('Ventas',                  'Ventas Retail'),
  ('Ventas',                  'E-Commerce'),
  ('Marketing',               'Marca y Publicidad')
) as v (depto, area)
join rrhh.departamentos d on d.nombre = v.depto;

insert into rrhh.sucursales (nombre, ciudad, direccion) values
  ('Oficina Central',              'Santa Cruz', 'Av. San Martín, Equipetrol'),
  ('Planta Industrial 6to Anillo', 'Santa Cruz', 'Av. Roque Aguilera, 6to Anillo'),
  ('Regional La Paz',              'La Paz',     'Av. Arce, Sopocachi'),
  ('Regional Cochabamba',          'Cochabamba', 'Av. América, Cala Cala'),
  ('Almacén El Alto',              'El Alto',    'Av. 6 de Marzo, Zona Ceja');

-- 2. Catálogo de puestos
insert into rrhh.tipos_cargo (nombre) values
  ('Directivo'), ('Administrativo'), ('Operativo'), ('Comercial');

insert into rrhh.cargos (tipo_cargo_id, nombre)
select t.id, v.cargo
from (values
  ('Directivo',      'Gerente General'),
  ('Directivo',      'Jefe de Departamento'),
  ('Administrativo', 'Analista de RRHH'),
  ('Administrativo', 'Contador'),
  ('Administrativo', 'Auxiliar Contable'),
  ('Administrativo', 'Desarrollador de Software'),
  ('Operativo',      'Operario de Producción'),
  ('Operativo',      'Supervisor de Planta'),
  ('Operativo',      'Encargado de Almacén'),
  ('Operativo',      'Chofer Repartidor'),
  ('Operativo',      'Analista de Calidad'),
  ('Comercial',      'Ejecutivo de Ventas'),
  ('Comercial',      'Vendedor Mayorista'),
  ('Comercial',      'Community Manager')
) as v (tipo, cargo)
join rrhh.tipos_cargo t on t.nombre = v.tipo;

-- 3. Personas (30 colaboradores ficticios)
insert into rrhh.personas (
  primer_nombre, segundo_nombre, apellido_paterno, apellido_materno,
  tipo_documento_identidad, nro_documento, ci_complemento, ci_expedicion,
  nacionalidad, fecha_nacimiento, genero, celular, email_personal,
  banco, nro_cuenta, tipo_cuenta,
  emergencia_nombre, emergencia_celular, emergencia_parentesco
) values
  ('Carlos',    'Alberto',   'Mamani',     'Quispe',   'ci', '4521873', null, 'SC', 'boliviana', '1985-03-14', 'M', '71234501', 'carlos.mamani@example.com',   'Banco Unión',    '10000123456', 'ahorro',    'Rosa Quispe',      '71234599', 'madre'),
  ('María',     'Elena',     'Rojas',      'Vaca',     'ci', '5123456', null, 'SC', 'boliviana', '1988-07-22', 'F', '71234502', 'maria.rojas@example.com',     'BNB',            '20000234567', 'corriente', 'Pedro Rojas',      '71234598', 'padre'),
  ('José',      'Luis',      'Cuéllar',    'Parada',   'ci', '6234567', '1A', 'SC', 'boliviana', '1990-01-09', 'M', '71234503', 'jose.cuellar@example.com',    'Banco Ganadero', '30000345678', 'ahorro',    null, null, null),
  ('Ana',       'Lucía',     'Flores',     'Suárez',   'ci', '7345678', null, 'SC', 'boliviana', '1992-11-30', 'F', '71234504', 'ana.flores@example.com',      'BNB',            '20000456789', 'ahorro',    'Mario Flores',     '71234597', 'hermano'),
  ('Luis',      'Fernando',  'Gutiérrez',  'Añez',     'ci', '3456789', null, 'CB', 'boliviana', '1979-05-18', 'M', '71234505', null,                          'Banco Unión',    '10000567890', 'corriente', 'Elena Añez',       '71234596', 'esposa'),
  ('Patricia',  'Rocío',     'Montaño',    'Egüez',    'ci', '4567890', null, 'LP', 'boliviana', '1983-09-02', 'F', '71234506', 'patricia.montano@example.com', null, null, null, null, null, null),
  ('Jorge',     'Daniel',    'Salvatierra','Roca',     'ci', '8123456', null, 'SC', 'boliviana', '1995-02-27', 'M', '71234507', 'jorge.salvatierra@example.com', 'BNB',        '20000678901', 'ahorro',    null, null, null),
  ('Verónica',  'Beatriz',   'Justiniano', 'Chávez',   'ci', '5678901', null, 'SC', 'boliviana', '1987-12-12', 'F', '71234508', 'veronica.justiniano@example.com', null, null, null, null, null, null),
  ('Miguel',    'Ángel',     'Terrazas',   'Ribera',   'ci', '6789012', '2B', 'SC', 'boliviana', '1991-06-05', 'M', '71234509', 'miguel.terrazas@example.com', 'Banco Ganadero', '30000789012', 'corriente', 'Lidia Ribera', '71234595', 'madre'),
  ('Daniela',   'Alejandra', 'Pinto',      'Soliz',    'ci', '9012345', null, 'SC', 'boliviana', '1998-04-16', 'F', '71234510', 'daniela.pinto@example.com',   null, null, null, null, null, null),
  ('Roberto',   'Carlos',    'Vargas',     'Limpias',  'ci', '4890123', null, 'TJ', 'boliviana', '1984-08-08', 'M', '71234511', null,                          'Banco Unión',    '10000890123', 'ahorro',    null, null, null),
  ('Sandra',    'Milenka',   'Ortiz',      'Cabrera',  'ci', '7012345', null, 'SC', 'boliviana', '1993-10-21', 'F', '71234512', 'sandra.ortiz@example.com',    'BNB',            '20000901234', 'ahorro',    'Juan Ortiz',       '71234594', 'padre'),
  ('Fernando',  'Javier',    'Paz',        'Zambrana', 'ci', '5901234', null, 'CB', 'boliviana', '1986-03-03', 'M', '71234513', null,                          null, null, null, null, null, null),
  ('Gabriela',  'Noemí',     'Camacho',    'Roca',     'ci', '8234567', null, 'SC', 'boliviana', '1996-01-25', 'F', '71234514', 'gabriela.camacho@example.com', 'Banco Ganadero', '30000012345', 'ahorro', null, null, null),
  ('Héctor',    'Hugo',      'Antelo',     'Moreno',   'ci', '3678901', null, 'BE', 'boliviana', '1977-07-07', 'M', '71234515', null,                          null, null, null, 'Marta Moreno', '71234593', 'madre'),
  ('Lucía',     'Fernanda',  'Barba',      'Saucedo',  'ci', '9123456', null, 'SC', 'boliviana', '1999-09-19', 'F', '71234516', 'lucia.barba@example.com',     'BNB',            '20000123450', 'ahorro',    null, null, null),
  ('Óscar',     'Iván',      'Mendoza',    'Peña',     'ci', '6012345', null, 'OR', 'boliviana', '1989-05-29', 'M', '71234517', null,                          null, null, null, null, null, null),
  ('Rosa',      'Elvira',    'Choque',     'Condori',  'ci', '4234567', null, 'LP', 'boliviana', '1982-02-14', 'F', '71234518', null,                          'Banco Unión',    '10000234561', 'ahorro',    'Ernesto Choque',   '71234592', 'esposo'),
  ('Pablo',     'Andrés',    'Suárez',     'Vaca',     'ci', '8345678', null, 'SC', 'boliviana', '1994-12-01', 'M', '71234519', 'pablo.suarez@example.com',     null, null, null, null, null, null),
  ('Karen',     'Tatiana',   'Roca',       'Leigue',   'ci', '9234567', null, 'SC', 'boliviana', '1997-06-17', 'F', '71234520', 'karen.roca@example.com',       'BNB',            '20000345672', 'ahorro',    null, null, null),
  ('Javier',    'Marcelo',   'Aguilera',   'Claure',   'ci', '5345678', null, 'CB', 'boliviana', '1985-10-10', 'M', '71234521', null,                          null, null, null, null, null, null),
  ('Natalia',   'Andrea',    'Lara',       'Dorado',   'ci', '9345678', null, 'SC', 'boliviana', '2000-03-23', 'F', '71234522', 'natalia.lara@example.com',     null, null, null, null, null, null),
  ('Diego',     'Armando',   'Vaca',       'Díez',     'ci', '9456789', '3C', 'SC', 'boliviana', '2001-08-30', 'M', '71234523', 'diego.vaca@example.com',       null, null, null, null, null, null),
  ('Julia',     'Mabel',     'Quiroga',    'Arias',    'ci', '3890123', null, 'CH', 'boliviana', '1961-11-11', 'F', '71234524', null,                          'Banco Unión',    '10000456783', 'ahorro',    'Carmen Arias',     '71234591', 'hermana'),
  ('Andrés',    'Felipe',    'Mercado',    'Ruiz',     'ci', '6456789', null, 'PT', 'boliviana', '1990-04-04', 'M', '71234525', null,                          null, null, null, null, null, null),
  ('Silvia',    'Carolina',  'Eguez',      'Parada',   'ci', '7567890', null, 'SC', 'boliviana', '1992-07-13', 'F', '71234526', 'silvia.eguez@example.com',     null, null, null, null, null, null),
  ('Wilson',    'Ramiro',    'Apaza',      'Ticona',   'ci', '5456789', null, 'LP', 'boliviana', '1988-09-09', 'M', '71234527', null,                          null, null, null, null, null, null),
  ('Juan',      'Carlos',    'Quispe',     'Huamán',   'carnet_extranjeria', 'E1234567', null, null, 'peruana',    '1987-01-20', 'M', '71234528', 'juan.quispe@example.com',   'BNB', '20000567894', 'ahorro', null, null, null),
  ('Valentina', 'Sofía',     'Ríos',       null,       'carnet_extranjeria', 'E7654321', null, null, 'argentina',  '1994-05-05', 'F', '71234529', 'valentina.rios@example.com', null, null, null, null, null, null),
  ('Camila',    'Andrea',    'Restrepo',   'Gil',      'pasaporte',          'AT123456', null, null, 'colombiana', '1993-08-18', 'F', '71234530', 'camila.restrepo@example.com', null, null, null, null, null, null);

-- 4. Asignaciones laborales (vigentes, multi-vínculo, ascenso y bajas)
insert into rrhh.asignaciones_laborales (
  persona_id, cargo_id, sucursal_id, departamento_id, area_id,
  tipo_relacion, tipo_jornada, modalidad_trabajo, frecuencia_pago,
  fecha_inicio, fecha_fin, motivo_fin, nota_fin, estado
)
select
  p.id, c.id, s.id, d.id, a.id,
  v.tipo_relacion, v.jornada, v.modalidad, v.frecuencia,
  v.inicio::date, v.fin::date, v.motivo, v.nota,
  case when v.fin is null then 'activo' else 'inactivo' end
from (values
  -- Vigentes: dependientes
  ('4521873', 'Gerente General',           'Oficina Central',              'Gerencia General',        null,                        'dependiente', 'tiempo_completo', 'presencial', 'mensual',   '2019-01-02', null, null, null),
  ('5123456', 'Jefe de Departamento',      'Oficina Central',              'Recursos Humanos',        null,                        'dependiente', 'tiempo_completo', 'presencial', 'mensual',   '2020-02-03', null, null, null),
  ('6234567', 'Contador',                  'Oficina Central',              'Contabilidad y Finanzas', 'Cuentas por Pagar',         'dependiente', 'tiempo_completo', 'presencial', 'mensual',   '2021-03-01', null, null, null),
  ('7345678', 'Analista de RRHH',          'Oficina Central',              'Recursos Humanos',        'Reclutamiento y Selección', 'dependiente', 'tiempo_completo', 'hibrido',    'mensual',   '2022-06-01', null, null, null),
  ('3456789', 'Supervisor de Planta',      'Planta Industrial 6to Anillo', 'Producción',              'Mezclado y Cocción',        'dependiente', 'tiempo_completo', 'presencial', 'mensual',   '2018-05-14', null, null, null),
  ('4567890', 'Encargado de Almacén',      'Almacén El Alto',              'Almacén y Logística',     'Distribución',              'dependiente', 'tiempo_completo', 'presencial', 'mensual',   '2020-09-01', null, null, null),
  ('8123456', 'Desarrollador de Software', 'Oficina Central',              'Sistemas',                null,                        'dependiente', 'tiempo_completo', 'remoto',     'mensual',   '2023-02-01', null, null, null),
  ('5678901', 'Analista de Calidad',       'Planta Industrial 6to Anillo', 'Control de Calidad',      null,                        'dependiente', 'tiempo_completo', 'presencial', 'mensual',   '2021-08-16', null, null, null),
  ('6789012', 'Jefe de Departamento',      'Oficina Central',              'Ventas',                  null,                        'dependiente', 'tiempo_completo', 'presencial', 'mensual',   '2019-10-01', null, null, null),
  ('9012345', 'Community Manager',         'Oficina Central',              'Marketing',               'Marca y Publicidad',        'dependiente', 'tiempo_completo', 'hibrido',    'mensual',   '2024-01-15', null, null, null),
  ('4890123', 'Vendedor Mayorista',        'Regional Cochabamba',          'Ventas',                  'Ventas Mayoristas',         'dependiente', 'tiempo_completo', 'presencial', 'quincenal', '2022-03-01', null, null, null),
  ('7012345', 'Ejecutivo de Ventas',       'Oficina Central',              'Ventas',                  'Ventas Retail',             'dependiente', 'tiempo_completo', 'presencial', 'quincenal', '2023-05-02', null, null, null),
  ('5901234', 'Vendedor Mayorista',        'Regional Cochabamba',          'Ventas',                  'Ventas Mayoristas',         'dependiente', 'tiempo_completo', 'presencial', 'quincenal', '2021-11-08', null, null, null),
  ('8234567', 'Ejecutivo de Ventas',       'Oficina Central',              'Ventas',                  'E-Commerce',                'dependiente', 'tiempo_completo', 'remoto',     'quincenal', '2024-03-01', null, null, null),
  ('3678901', 'Chofer Repartidor',         'Almacén El Alto',              'Almacén y Logística',     'Distribución',              'dependiente', 'tiempo_completo', 'presencial', 'mensual',   '2017-04-03', null, null, null),
  ('9123456', 'Auxiliar Contable',         'Oficina Central',              'Contabilidad y Finanzas', 'Cuentas por Pagar',         'dependiente', 'medio_tiempo',    'presencial', 'mensual',   '2025-02-03', null, null, null),
  ('6012345', 'Operario de Producción',    'Planta Industrial 6to Anillo', 'Producción',              'Envasado',                  'dependiente', 'tiempo_completo', 'presencial', 'mensual',   '2022-01-10', null, null, null),
  ('4234567', 'Operario de Producción',    'Planta Industrial 6to Anillo', 'Producción',              'Envasado',                  'dependiente', 'tiempo_completo', 'presencial', 'mensual',   '2019-07-01', null, null, null),
  ('8345678', 'Operario de Producción',    'Planta Industrial 6to Anillo', 'Producción',              'Mezclado y Cocción',        'dependiente', 'tiempo_completo', 'presencial', 'mensual',   '2023-09-04', null, null, null),
  ('9234567', 'Analista de RRHH',          'Oficina Central',              'Recursos Humanos',        'Nómina',                    'dependiente', 'tiempo_completo', 'presencial', 'mensual',   '2025-03-03', null, null, null),
  ('5345678', 'Chofer Repartidor',         'Regional Cochabamba',          'Almacén y Logística',     'Distribución',              'dependiente', 'tiempo_completo', 'presencial', 'mensual',   '2020-01-13', null, null, null),
  ('E1234567','Analista de Calidad',       'Planta Industrial 6to Anillo', 'Control de Calidad',      null,                        'dependiente', 'tiempo_completo', 'presencial', 'mensual',   '2024-06-03', null, null, null),
  ('E7654321','Ejecutivo de Ventas',       'Regional La Paz',              'Ventas',                  'Ventas Retail',             'dependiente', 'tiempo_completo', 'presencial', 'quincenal', '2025-09-01', null, null, null),
  -- Vigentes: otras relaciones
  ('8123456', 'Desarrollador de Software', 'Oficina Central',              'Sistemas',                null,                        'freelance',   'por_horas',       'remoto',     'mensual',   '2025-06-02', null, null, null),
  ('AT123456','Community Manager',         'Oficina Central',              'Marketing',               'Marca y Publicidad',        'freelance',   'por_horas',       'remoto',     'mensual',   '2026-02-02', null, null, null),
  ('9456789', 'Desarrollador de Software', 'Oficina Central',              'Sistemas',                null,                        'pasantia',    'medio_tiempo',    'presencial', 'mensual',   '2026-08-03', null, null, null),
  -- Historial: ascenso
  ('6789012', 'Ejecutivo de Ventas',       'Oficina Central',              'Ventas',                  'Ventas Retail',             'dependiente', 'tiempo_completo', 'presencial', 'quincenal', '2015-03-02', '2019-09-30', 'otro', 'Ascenso a Jefe de Departamento'),
  -- Historial: bajas
  ('3890123', 'Contador',                  'Oficina Central',              'Contabilidad y Finanzas', null,                        'dependiente', 'tiempo_completo', 'presencial', 'mensual',   '2005-02-01', '2026-06-30', 'jubilacion',   null),
  ('6456789', 'Vendedor Mayorista',        'Regional La Paz',              'Ventas',                  'Ventas Mayoristas',         'dependiente', 'tiempo_completo', 'presencial', 'quincenal', '2021-02-01', '2024-08-31', 'despido',      null),
  ('7567890', 'Auxiliar Contable',         'Oficina Central',              'Contabilidad y Finanzas', 'Cuentas por Pagar',         'dependiente', 'tiempo_completo', 'presencial', 'mensual',   '2022-09-01', '2026-03-31', 'renuncia',     null),
  ('5456789', 'Operario de Producción',    'Planta Industrial 6to Anillo', 'Producción',              'Envasado',                  'contrato_servicio', 'tiempo_completo', 'presencial', 'mensual', '2025-01-06', '2025-12-31', 'fin_contrato', null)
) as v (doc, cargo, sucursal, depto, area, tipo_relacion, jornada, modalidad, frecuencia, inicio, fin, motivo, nota)
join rrhh.personas      p on p.nro_documento = v.doc
join rrhh.cargos        c on c.nombre = v.cargo
join rrhh.sucursales    s on s.nombre = v.sucursal
join rrhh.departamentos d on d.nombre = v.depto
left join rrhh.areas    a on a.nombre = v.area and a.departamento_id = d.id;

-- 5. Compensaciones
insert into rrhh.compensaciones (
  asignacion_laboral_id, sueldo_base, tipo_pago, fecha_inicio, fecha_fin, motivo_cambio
)
select al.id, v.sueldo, v.tipo_pago, v.inicio::date, v.fin::date, v.motivo
from (values
  ('4521873', 'dependiente', '2019-01-02', 15000, 'fijo', '2019-01-02', '2023-12-31', 'Ingreso inicial'),
  ('4521873', 'dependiente', '2019-01-02', 18000, 'fijo', '2024-01-01', null,         'Incremento por desempeño'),
  ('5123456', 'dependiente', '2020-02-03', 10500, 'fijo', '2020-02-03', '2024-12-31', 'Ingreso inicial'),
  ('5123456', 'dependiente', '2020-02-03', 11500, 'fijo', '2025-01-01', null,         'Incremento salarial 2025'),
  ('6234567', 'dependiente', '2021-03-01',  9000, 'fijo', '2021-03-01', null,         'Ingreso inicial'),
  ('7345678', 'dependiente', '2022-06-01',  6800, 'fijo', '2022-06-01', '2024-12-31', 'Ingreso inicial'),
  ('7345678', 'dependiente', '2022-06-01',  7500, 'fijo', '2025-01-01', null,         'Incremento salarial 2025'),
  ('3456789', 'dependiente', '2018-05-14',  7500, 'fijo', '2018-05-14', '2024-12-31', 'Ingreso inicial'),
  ('3456789', 'dependiente', '2018-05-14',  8800, 'fijo', '2025-01-01', null,         'Incremento salarial 2025'),
  ('4567890', 'dependiente', '2020-09-01',  7800, 'fijo', '2020-09-01', null,         'Ingreso inicial'),
  ('8123456', 'dependiente', '2023-02-01', 11000, 'fijo', '2023-02-01', null,         'Ingreso inicial'),
  ('5678901', 'dependiente', '2021-08-16',  6800, 'fijo', '2021-08-16', null,         'Ingreso inicial'),
  ('6789012', 'dependiente', '2015-03-02',  4200, 'fijo', '2015-03-02', '2019-09-30', 'Ingreso inicial'),
  ('6789012', 'dependiente', '2019-10-01', 12500, 'fijo', '2019-10-01', '2024-12-31', 'Ascenso a Jefe de Departamento'),
  ('6789012', 'dependiente', '2019-10-01', 13500, 'fijo', '2025-01-01', null,         'Incremento salarial 2025'),
  ('9012345', 'dependiente', '2024-01-15',  5200, 'fijo', '2024-01-15', null,         'Ingreso inicial'),
  ('3678901', 'dependiente', '2017-04-03',  4800, 'fijo', '2017-04-03', '2024-12-31', 'Ingreso inicial'),
  ('3678901', 'dependiente', '2017-04-03',  5400, 'fijo', '2025-01-01', null,         'Incremento salarial 2025'),
  ('9123456', 'dependiente', '2025-02-03',  3200, 'fijo', '2025-02-03', null,         'Ingreso inicial (medio tiempo)'),
  ('6012345', 'dependiente', '2022-01-10',  3500, 'fijo', '2022-01-10', '2024-12-31', 'Ingreso inicial'),
  ('6012345', 'dependiente', '2022-01-10',  3900, 'fijo', '2025-01-01', null,         'Incremento salarial 2025'),
  ('4234567', 'dependiente', '2019-07-01',  3400, 'fijo', '2019-07-01', '2024-12-31', 'Ingreso inicial'),
  ('4234567', 'dependiente', '2019-07-01',  3800, 'fijo', '2025-01-01', null,         'Incremento salarial 2025'),
  ('8345678', 'dependiente', '2023-09-04',  3600, 'fijo', '2023-09-04', null,         'Ingreso inicial'),
  ('9234567', 'dependiente', '2025-03-03',  6900, 'fijo', '2025-03-03', null,         'Ingreso inicial'),
  ('5345678', 'dependiente', '2020-01-13',  4600, 'fijo', '2020-01-13', null,         'Ingreso inicial'),
  ('E1234567','dependiente', '2024-06-03',  6900, 'fijo', '2024-06-03', null,         'Ingreso inicial'),
  ('4890123', 'dependiente', '2022-03-01',  2500, 'mixto',        '2022-03-01', null, 'Ingreso inicial'),
  ('7012345', 'dependiente', '2023-05-02',  3000, 'mixto',        '2023-05-02', null, 'Ingreso inicial'),
  ('5901234', 'dependiente', '2021-11-08',  2200, 'comisionista', '2021-11-08', null, 'Ingreso inicial'),
  ('8234567', 'dependiente', '2024-03-01',  3200, 'mixto',        '2024-03-01', null, 'Ingreso inicial'),
  ('E7654321','dependiente', '2025-09-01',  3100, 'mixto',        '2025-09-01', null, 'Ingreso inicial'),
  ('8123456', 'freelance',   '2025-06-02',  2000, 'fijo', '2025-06-02', null, 'Contrato por proyecto'),
  ('AT123456','freelance',   '2026-02-02',  2800, 'fijo', '2026-02-02', null, 'Contrato por proyecto'),
  ('9456789', 'pasantia',    '2026-08-03',  1500, 'fijo', '2026-08-03', null, 'Beca de pasantía'),
  ('3890123', 'dependiente', '2005-02-01',  3500, 'fijo', '2005-02-01', '2018-12-31', 'Ingreso inicial'),
  ('3890123', 'dependiente', '2005-02-01',  9800, 'fijo', '2019-01-01', '2026-06-30', 'Incremento por antigüedad'),
  ('6456789', 'dependiente', '2021-02-01',  2500, 'mixto','2021-02-01', '2024-08-31', 'Ingreso inicial'),
  ('7567890', 'dependiente', '2022-09-01',  3000, 'fijo', '2022-09-01', '2024-12-31', 'Ingreso inicial'),
  ('7567890', 'dependiente', '2022-09-01',  3300, 'fijo', '2025-01-01', '2026-03-31', 'Incremento salarial 2025'),
  ('5456789', 'contrato_servicio', '2025-01-06', 3700, 'fijo', '2025-01-06', '2025-12-31', 'Contrato a plazo fijo')
) as v (doc, tipo_relacion, asig_inicio, sueldo, tipo_pago, inicio, fin, motivo)
join rrhh.personas p on p.nro_documento = v.doc
join rrhh.asignaciones_laborales al
  on al.persona_id = p.id
 and al.tipo_relacion = v.tipo_relacion
 and al.fecha_inicio = v.asig_inicio::date;

-- Compensación cargada por error y anulada lógicamente (ADR-002 §3.H)
insert into rrhh.compensaciones (
  asignacion_laboral_id, sueldo_base, tipo_pago, fecha_inicio, motivo_cambio, anulado_en, anulado_por
)
select al.id, 30000, 'mixto', '2023-05-02', 'Carga errónea: monto con un cero de más',
       '2023-05-03 10:15:00-04', gen_random_uuid()
from rrhh.asignaciones_laborales al
join rrhh.personas p on p.id = al.persona_id
where p.nro_documento = '7012345' and al.tipo_relacion = 'dependiente';

-- ============================================================
-- VISTAS (CREATE VIEW)
-- ============================================================
-- 1. Vista: Nómina vigente con estructura organizacional y sueldo actual
create or replace view rrhh.v_personal_activo as
select
  p.id as persona_id,
  p.nombre_completo,
  p.tipo_documento_identidad,
  p.nro_documento,
  p.ci_complemento,
  p.ci_expedicion,
  p.genero,
  p.celular,
  p.email_personal,
  al.id as asignacion_id,
  al.tipo_relacion,
  al.tipo_jornada,
  al.modalidad_trabajo,
  al.frecuencia_pago,
  al.fecha_inicio as asignacion_fecha_inicio,
  c.nombre as cargo,
  tc.nombre as tipo_cargo,
  u.nombre as unidad_administrativa,
  d.nombre as departamento,
  a.nombre as area,
  s.nombre as sucursal,
  s.ciudad as sucursal_ciudad,
  comp.id as compensacion_id,
  comp.sueldo_base,
  comp.moneda,
  comp.tipo_pago,
  comp.fecha_inicio as compensacion_fecha_inicio
from rrhh.asignaciones_laborales al
join rrhh.personas p on p.id = al.persona_id
join rrhh.cargos c on c.id = al.cargo_id
join rrhh.tipos_cargo tc on tc.id = c.tipo_cargo_id
join rrhh.departamentos d on d.id = al.departamento_id
join rrhh.unidades_administrativas u on u.id = d.unidad_administrativa_id
left join rrhh.areas a on a.id = al.area_id
join rrhh.sucursales s on s.id = al.sucursal_id
left join rrhh.compensaciones comp
  on comp.asignacion_laboral_id = al.id
 and comp.fecha_fin is null
 and comp.anulado_en is null
where al.fecha_fin is null
  and al.estado = 'activo';

comment on view rrhh.v_personal_activo is
  'Nómina vigente: cruza personas, asignación vigente, estructura organizacional y sueldo base actual.';

-- 2. Vista: Resumen de dotación y masa salarial por sucursal
create or replace view rrhh.v_resumen_por_sucursal as
select
  s.id as sucursal_id,
  s.nombre as sucursal,
  s.ciudad,
  s.activo,
  count(distinct al.persona_id)::integer as total_personas,
  count(al.id)::integer as total_asignaciones_vigentes,
  coalesce(sum(comp.sueldo_base), 0)::numeric(12,2) as masa_salarial_vigente,
  coalesce(round(avg(comp.sueldo_base), 2), 0)::numeric(12,2) as sueldo_promedio
from rrhh.sucursales s
left join rrhh.asignaciones_laborales al
  on al.sucursal_id = s.id
 and al.fecha_fin is null
 and al.estado = 'activo'
left join rrhh.compensaciones comp
  on comp.asignacion_laboral_id = al.id
 and comp.fecha_fin is null
 and comp.anulado_en is null
group by s.id, s.nombre, s.ciudad, s.activo
order by total_asignaciones_vigentes desc, s.nombre asc;

comment on view rrhh.v_resumen_por_sucursal is
  'Indicadores de dotación y masa salarial vigente agrupados por sucursal.';

-- 3. Vista: Resumen de dotación y masa salarial por departamento
create or replace view rrhh.v_resumen_por_departamento as
select
  d.id as departamento_id,
  u.nombre as unidad_administrativa,
  d.nombre as departamento,
  d.activo,
  count(distinct al.persona_id)::integer as total_personas,
  count(al.id)::integer as total_asignaciones_vigentes,
  coalesce(sum(comp.sueldo_base), 0)::numeric(12,2) as masa_salarial_vigente,
  coalesce(min(comp.sueldo_base), 0)::numeric(12,2) as sueldo_minimo,
  coalesce(max(comp.sueldo_base), 0)::numeric(12,2) as sueldo_maximo
from rrhh.departamentos d
join rrhh.unidades_administrativas u on u.id = d.unidad_administrativa_id
left join rrhh.asignaciones_laborales al
  on al.departamento_id = d.id
 and al.fecha_fin is null
 and al.estado = 'activo'
left join rrhh.compensaciones comp
  on comp.asignacion_laboral_id = al.id
 and comp.fecha_fin is null
 and comp.anulado_en is null
group by d.id, u.nombre, d.nombre, d.activo
order by u.nombre asc, d.nombre asc;

comment on view rrhh.v_resumen_por_departamento is
  'Dotación y rangos salariales vigentes agrupados por unidad administrativa y departamento.';

-- 4. Vista: Historial laboral completo (vigentes + cerradas) con trazabilidad salarial
create or replace view rrhh.v_historial_laboral_completo as
select
  al.id as asignacion_id,
  p.id as persona_id,
  p.nombre_completo,
  p.nro_documento,
  c.nombre as cargo,
  d.nombre as departamento,
  a.nombre as area,
  s.nombre as sucursal,
  al.tipo_relacion,
  al.tipo_jornada,
  al.modalidad_trabajo,
  al.fecha_inicio,
  al.fecha_fin,
  al.motivo_fin,
  al.nota_fin,
  al.estado,
  (
    select comp.sueldo_base
    from rrhh.compensaciones comp
    where comp.asignacion_laboral_id = al.id
      and comp.anulado_en is null
    order by comp.fecha_inicio desc, comp.id desc
    limit 1
  ) as ultimo_sueldo_valido,
  (
    select count(*)::integer
    from rrhh.compensaciones comp
    where comp.asignacion_laboral_id = al.id
      and comp.anulado_en is null
  ) as cantidad_tramos_salariales,
  (
    select count(*)::integer
    from rrhh.compensaciones comp
    where comp.asignacion_laboral_id = al.id
      and comp.anulado_en is not null
  ) as cantidad_anulaciones
from rrhh.asignaciones_laborales al
join rrhh.personas p on p.id = al.persona_id
join rrhh.cargos c on c.id = al.cargo_id
join rrhh.departamentos d on d.id = al.departamento_id
left join rrhh.areas a on a.id = al.area_id
join rrhh.sucursales s on s.id = al.sucursal_id
order by al.fecha_inicio desc, al.id desc;

comment on view rrhh.v_historial_laboral_completo is
  'Trazabilidad histórica completa de asignaciones laborales y conteo de tramos/anulaciones salariales.';

-- ============================================================
-- CONSULTAS REQUERIDAS (15 CONSULTAS COMENTADAS)
-- ============================================================

-- Consulta 1: Listar toda la nómina activa con su cargo, unidad, departamento,
--             área opcional (LEFT JOIN), sucursal y sueldo base vigente, ordenada por apellido.
-- Conceptos: INNER JOIN multi-tabla, LEFT JOIN para relaciones opcionales, ORDER BY.
select
  p.id,
  p.nombre_completo,
  p.nro_documento,
  c.nombre as cargo,
  u.nombre as unidad_administrativa,
  d.nombre as departamento,
  coalesce(a.nombre, 'Sin área') as area,
  s.nombre as sucursal,
  al.tipo_relacion,
  comp.sueldo_base,
  comp.moneda
from rrhh.asignaciones_laborales al
join rrhh.personas p                 on p.id = al.persona_id
join rrhh.cargos c                   on c.id = al.cargo_id
join rrhh.departamentos d            on d.id = al.departamento_id
join rrhh.unidades_administrativas u on u.id = d.unidad_administrativa_id
left join rrhh.areas a               on a.id = al.area_id
join rrhh.sucursales s               on s.id = al.sucursal_id
left join rrhh.compensaciones comp   on comp.asignacion_laboral_id = al.id
                                    and comp.fecha_fin is null
                                    and comp.anulado_en is null
where al.fecha_fin is null
  and al.estado = 'activo'
order by p.apellido_paterno asc, p.primer_nombre asc, al.tipo_relacion asc;

-- Consulta 2: Listar colaboradores con documento extranjero (carnet de extranjería o pasaporte)
--             o con CI que posea complemento alfanumérico SEGIP.
-- Conceptos: Filtro compuesto con IN, IS NOT NULL y operadores lógicos OR.
select
  p.id,
  p.nombre_completo,
  p.tipo_documento_identidad,
  p.nro_documento,
  p.ci_complemento,
  p.ci_expedicion,
  p.nacionalidad
from rrhh.personas p
where p.tipo_documento_identidad in ('carnet_extranjeria', 'pasaporte')
   or p.ci_complemento is not null
order by p.tipo_documento_identidad, p.apellido_paterno;

-- Consulta 3: Encontrar personas registradas en el legajo que NO tienen ninguna
--             asignación laboral vigente actualmente (caso candidatos / ex-colaboradores).
-- Conceptos: Anti-join con NOT EXISTS y subconsulta de historial previo.
select
  p.id,
  p.nombre_completo,
  p.nro_documento,
  p.email_personal,
  (
    select count(*)
    from rrhh.asignaciones_laborales hist
    where hist.persona_id = p.id
  ) as asignaciones_historicas
from rrhh.personas p
where not exists (
  select 1
  from rrhh.asignaciones_laborales al
  where al.persona_id = p.id
    and al.fecha_fin is null
)
order by p.apellido_paterno, p.primer_nombre;

-- Consulta 4: Calcular cantidad de personas únicas, asignaciones vigentes, masa salarial
--             y sueldo promedio por cada sucursal.
-- Conceptos: LEFT JOIN conservando sedes sin personal, COUNT(DISTINCT), SUM, AVG, GROUP BY.
select
  s.nombre as sucursal,
  s.ciudad,
  count(distinct al.persona_id) as personas_unicas,
  count(al.id) as asignaciones_vigentes,
  coalesce(sum(comp.sueldo_base), 0)::numeric(12,2) as masa_salarial_bob,
  coalesce(round(avg(comp.sueldo_base), 2), 0)::numeric(12,2) as sueldo_promedio_bob
from rrhh.sucursales s
left join rrhh.asignaciones_laborales al
  on al.sucursal_id = s.id
 and al.fecha_fin is null
 and al.estado = 'activo'
left join rrhh.compensaciones comp
  on comp.asignacion_laboral_id = al.id
 and comp.fecha_fin is null
 and comp.anulado_en is null
group by s.id, s.nombre, s.ciudad
order by masa_salarial_bob desc, s.nombre asc;

-- Consulta 5: Obtener estadísticas salariales (mínimo, promedio, máximo y masa salarial)
--             por unidad administrativa y departamento.
-- Conceptos: Agregación multi-nivel con MIN, MAX, AVG, SUM y GROUP BY.
select
  u.nombre as unidad_administrativa,
  d.nombre as departamento,
  count(al.id) as colaboradores_activos,
  coalesce(min(comp.sueldo_base), 0)::numeric(12,2) as sueldo_minimo,
  coalesce(round(avg(comp.sueldo_base), 2), 0)::numeric(12,2) as sueldo_promedio,
  coalesce(max(comp.sueldo_base), 0)::numeric(12,2) as sueldo_maximo,
  coalesce(sum(comp.sueldo_base), 0)::numeric(12,2) as masa_salarial
from rrhh.departamentos d
join rrhh.unidades_administrativas u on u.id = d.unidad_administrativa_id
left join rrhh.asignaciones_laborales al
  on al.departamento_id = d.id
 and al.fecha_fin is null
 and al.estado = 'activo'
left join rrhh.compensaciones comp
  on comp.asignacion_laboral_id = al.id
 and comp.fecha_fin is null
 and comp.anulado_en is null
group by u.nombre, d.id, d.nombre
order by u.nombre asc, masa_salarial desc;

-- Consulta 6: Listar únicamente los departamentos que cuentan con más de 2 asignaciones
--             laborales vigentes.
-- Conceptos: Filtrado sobre grupos agregados mediante HAVING.
select
  d.nombre as departamento,
  count(al.id) as total_asignaciones_vigentes
from rrhh.departamentos d
join rrhh.asignaciones_laborales al on al.departamento_id = d.id
where al.fecha_fin is null
  and al.estado = 'activo'
group by d.id, d.nombre
having count(al.id) > 2
order by total_asignaciones_vigentes desc, d.nombre asc;

-- Consulta 7: Listar el Top 5 de colaboradores con mayor sueldo base vigente en la empresa.
-- Conceptos: Ordenamiento descendente y limitación de resultados con LIMIT.
select
  p.nombre_completo,
  c.nombre as cargo,
  d.nombre as departamento,
  s.nombre as sucursal,
  comp.sueldo_base,
  comp.moneda
from rrhh.compensaciones comp
join rrhh.asignaciones_laborales al on al.id = comp.asignacion_laboral_id
join rrhh.personas p               on p.id = al.persona_id
join rrhh.cargos c                 on c.id = al.cargo_id
join rrhh.departamentos d          on d.id = al.departamento_id
join rrhh.sucursales s             on s.id = al.sucursal_id
where al.fecha_fin is null
  and comp.fecha_fin is null
  and comp.anulado_en is null
order by comp.sueldo_base desc, p.nombre_completo asc
limit 5;

-- Consulta 8: Mostrar la trazabilidad laboral y evolución salarial completa de un
--             colaborador ascendido (CI 6789012 - Miguel Ángel Terrazas Ribera).
-- Conceptos: Seguimiento histórico 1:N (persona -> asignaciones -> compensaciones).
select
  p.nombre_completo,
  c.nombre as cargo,
  d.nombre as departamento,
  al.fecha_inicio as inicio_asignacion,
  al.fecha_fin as fin_asignacion,
  al.motivo_fin,
  al.nota_fin,
  comp.sueldo_base,
  comp.fecha_inicio as inicio_sueldo,
  comp.fecha_fin as fin_sueldo,
  comp.motivo_cambio
from rrhh.personas p
join rrhh.asignaciones_laborales al on al.persona_id = p.id
join rrhh.cargos c                 on c.id = al.cargo_id
join rrhh.departamentos d          on d.id = al.departamento_id
join rrhh.compensaciones comp      on comp.asignacion_laboral_id = al.id
where p.nro_documento = '6789012'
  and comp.anulado_en is null
order by al.fecha_inicio asc, comp.fecha_inicio asc;

-- Consulta 9: Identificar colaboradores que mantienen más de una asignación laboral vigente
--             de manera simultánea (ej. dependiente + freelance).
-- Conceptos: STRING_AGG + GROUP BY + HAVING COUNT(*) > 1 sobre índice parcial.
select
  p.id,
  p.nombre_completo,
  p.nro_documento,
  count(al.id) as cantidad_vinculos_vigentes,
  string_agg(c.nombre || ' (' || al.tipo_relacion || ')', ', ' order by al.fecha_inicio) as detalle_vinculos
from rrhh.personas p
join rrhh.asignaciones_laborales al on al.persona_id = p.id
join rrhh.cargos c                 on c.id = al.cargo_id
where al.fecha_fin is null
  and al.estado = 'activo'
group by p.id, p.nombre_completo, p.nro_documento
having count(al.id) > 1
order by p.nombre_completo;

-- Consulta 10: Listar colaboradores activos que trabajan en modalidad remota o híbrida,
--              mostrando su tipo de relación, jornada y departamento.
-- Conceptos: Filtrado categórico con IN sobre dominios CHECK.
select
  p.nombre_completo,
  c.nombre as cargo,
  d.nombre as departamento,
  al.modalidad_trabajo,
  al.tipo_relacion,
  al.tipo_jornada
from rrhh.asignaciones_laborales al
join rrhh.personas p      on p.id = al.persona_id
join rrhh.cargos c        on c.id = al.cargo_id
join rrhh.departamentos d on d.id = al.departamento_id
where al.fecha_fin is null
  and al.estado = 'activo'
  and al.modalidad_trabajo in ('remoto', 'hibrido')
order by al.modalidad_trabajo, p.apellido_paterno;

-- Consulta 11: Listar las asignaciones que registraron incrementos salariales en su historial,
--              comparando sueldo inicial vs sueldo final/actual y porcentaje de crecimiento.
-- Conceptos: Agregación sobre tramos no anulados con HAVING y cálculo porcentual seguro (NULLIF).
select
  p.nombre_completo,
  c.nombre as cargo,
  al.tipo_relacion,
  count(comp.id) as total_tramos,
  min(comp.sueldo_base) as sueldo_inicial,
  max(comp.sueldo_base) as sueldo_actual_o_final,
  round(
    ((max(comp.sueldo_base) - min(comp.sueldo_base)) / nullif(min(comp.sueldo_base), 0)) * 100,
    2
  ) as porcentaje_incremento
from rrhh.asignaciones_laborales al
join rrhh.personas p          on p.id = al.persona_id
join rrhh.cargos c            on c.id = al.cargo_id
join rrhh.compensaciones comp on comp.asignacion_laboral_id = al.id
where comp.anulado_en is null
group by al.id, p.nombre_completo, c.nombre, al.tipo_relacion
having count(comp.id) > 1
order by porcentaje_incremento desc, p.nombre_completo asc;

-- Consulta 12: Auditar compensaciones anuladas lógicamente (errores de carga) y mostrarlas
--              junto con el estado de vigencia del registro.
-- Conceptos: Auditoría de borrado lógico (anulado_en IS NOT NULL) sin pérdida de datos.
select
  comp.id as compensacion_id,
  p.nombre_completo,
  p.nro_documento,
  c.nombre as cargo,
  comp.sueldo_base,
  comp.tipo_pago,
  comp.fecha_inicio,
  comp.motivo_cambio,
  comp.anulado_en,
  case
    when comp.anulado_en is not null then 'ANULADA'
    when comp.fecha_fin is null then 'VIGENTE'
    else 'HISTÓRICA'
  end as estado_registro
from rrhh.compensaciones comp
join rrhh.asignaciones_laborales al on al.id = comp.asignacion_laboral_id
join rrhh.personas p               on p.id = al.persona_id
join rrhh.cargos c                 on c.id = al.cargo_id
where al.id in (
  select distinct c2.asignacion_laboral_id
  from rrhh.compensaciones c2
  where c2.anulado_en is not null
)
order by comp.asignacion_laboral_id, comp.created_at;

-- Consulta 13: Listar todas las asignaciones históricas cerradas/bajas con su motivo, nota
--              explicativa y antigüedad alcanzada en años/meses/días.
-- Conceptos: Cálculo de intervalos temporales con AGE(fecha_fin, fecha_inicio).
select
  p.nombre_completo,
  c.nombre as cargo,
  s.nombre as sucursal,
  al.tipo_relacion,
  al.fecha_inicio,
  al.fecha_fin,
  al.motivo_fin,
  coalesce(al.nota_fin, '—') as nota_fin,
  age(al.fecha_fin, al.fecha_inicio) as antiguedad
from rrhh.asignaciones_laborales al
join rrhh.personas p   on p.id = al.persona_id
join rrhh.cargos c     on c.id = al.cargo_id
join rrhh.sucursales s on s.id = al.sucursal_id
where al.fecha_fin is not null
order by al.fecha_fin desc;

-- Consulta 14: Identificar a los colaboradores activos cuyo sueldo base vigente supera el
--              sueldo promedio de su propio departamento (usando CTE).
-- Conceptos: Common Table Expression (CTE / WITH) + comparación contra agregado por grupo.
with nomina_vigente as (
  select
    p.nombre_completo,
    c.nombre as cargo,
    d.id as departamento_id,
    d.nombre as departamento,
    comp.sueldo_base
  from rrhh.asignaciones_laborales al
  join rrhh.personas p        on p.id = al.persona_id
  join rrhh.cargos c          on c.id = al.cargo_id
  join rrhh.departamentos d   on d.id = al.departamento_id
  join rrhh.compensaciones comp
    on comp.asignacion_laboral_id = al.id
   and comp.fecha_fin is null
   and comp.anulado_en is null
  where al.fecha_fin is null
    and al.estado = 'activo'
),
promedios_depto as (
  select
    departamento_id,
    round(avg(sueldo_base), 2) as promedio_departamento
  from nomina_vigente
  group by departamento_id
)
select
  nv.nombre_completo,
  nv.cargo,
  nv.departamento,
  nv.sueldo_base,
  pd.promedio_departamento,
  (nv.sueldo_base - pd.promedio_departamento)::numeric(12,2) as diferencia_sobre_promedio
from nomina_vigente nv
join promedios_depto pd on pd.departamento_id = nv.departamento_id
where nv.sueldo_base > pd.promedio_departamento
order by diferencia_sobre_promedio desc, nv.nombre_completo asc;

-- Consulta 15: Auditoría de legajos incompletos entre colaboradores activos: detectar quienes
--              aún no tienen cuenta bancaria o contacto de emergencia registrado.
-- Conceptos: Expresiones condicionales CASE WHEN y detección de valores NULL.
select
  p.nombre_completo,
  p.nro_documento,
  d.nombre as departamento,
  case when p.nro_cuenta is null then 'Pendiente' else p.banco || ' (' || p.tipo_cuenta || ')' end as estado_bancario,
  case when p.emergencia_nombre is null then 'Pendiente' else p.emergencia_nombre || ' - ' || p.emergencia_celular end as contacto_emergencia
from rrhh.personas p
join rrhh.asignaciones_laborales al on al.persona_id = p.id
join rrhh.departamentos d          on d.id = al.departamento_id
where al.fecha_fin is null
  and al.estado = 'activo'
  and (p.nro_cuenta is null or p.emergencia_nombre is null)
order by p.apellido_paterno, p.primer_nombre;

-- Verificación rápida de las 4 vistas creadas
select * from rrhh.v_resumen_por_sucursal;
select * from rrhh.v_resumen_por_departamento;
select count(*) as total_en_v_personal_activo from rrhh.v_personal_activo;
select count(*) as total_en_v_historial from rrhh.v_historial_laboral_completo;
