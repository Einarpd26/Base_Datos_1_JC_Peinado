-- ============================================================
-- Migration 0003: Vistas SQL Académicas y Operativas del Esquema RRHH
-- Propósito: Demostrar JOINs multi-tabla, funciones de agregación (COUNT,
--            SUM, AVG, MIN, MAX), GROUP BY y trazabilidad histórica en
--            Base de Datos I (INF-312).
-- ============================================================

-- 1. Vista: Personal con asignación laboral vigente y compensación actual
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

comment on view rrhh.v_personal_activo is 'Nómina vigente: cruza personas, asignación vigente, estructura organizacional y sueldo base actual.';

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

comment on view rrhh.v_resumen_por_sucursal is 'Indicadores de dotación y masa salarial vigente agrupados por sucursal.';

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

comment on view rrhh.v_resumen_por_departamento is 'Dotación y rangos salariales vigentes agrupados por unidad administrativa y departamento.';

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

comment on view rrhh.v_historial_laboral_completo is 'Trazabilidad histórica completa de asignaciones laborales y conteo de tramos/anulaciones salariales.';

-- Privilegios mínimos: solo el backend (service_role) consulta estas vistas
revoke all on rrhh.v_personal_activo, rrhh.v_resumen_por_sucursal, rrhh.v_resumen_por_departamento, rrhh.v_historial_laboral_completo from anon, authenticated;
grant select on rrhh.v_personal_activo, rrhh.v_resumen_por_sucursal, rrhh.v_resumen_por_departamento, rrhh.v_historial_laboral_completo to service_role;
