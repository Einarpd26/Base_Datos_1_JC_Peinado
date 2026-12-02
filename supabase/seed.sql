-- ============================================================
-- Seed: datos de prueba RRHH (Caramelos Watts Casal S.R.L.)
-- Todos los datos son ficticios. Se carga con `supabase db reset`.
--
-- Casos que cubre (para la demo y las consultas de la materia):
--   * Estructura de 3 niveles (unidad > departamento > área) y departamentos sin áreas
--   * 30 personas: CI con y sin complemento, carnet de extranjería y pasaporte
--   * Una persona registrada sin asignación (22) y un pasante (23)
--   * Historial laboral: ascenso con asignación cerrada (6789012), jubilación,
--     despido, renuncia y fin de contrato
--   * Dependiente + freelance a la vez (8123456)
--   * Historial salarial: incrementos con cierre de vigencia y una compensación
--     anulada por error de carga (7012345)
-- Orden de carga: las asignaciones antes que sus compensaciones, y las
-- compensaciones dentro de la vigencia de su asignación (lo exigen los triggers).
-- ============================================================

-- ------------------------------------------------------------
-- 1. Estructura organizacional
-- ------------------------------------------------------------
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

-- ------------------------------------------------------------
-- 2. Catálogo de puestos
-- ------------------------------------------------------------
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

-- ------------------------------------------------------------
-- 3. Personas (30)
-- ------------------------------------------------------------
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

-- ------------------------------------------------------------
-- 4. Asignaciones laborales
--    (documento, cargo, sucursal, departamento, área, tipo de relación, jornada,
--     modalidad, frecuencia de pago, inicio, fin, motivo de fin, nota de fin)
--    estado se deriva de fecha_fin: 'inactivo' si la asignación terminó.
-- ------------------------------------------------------------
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
  -- Historial: ascenso (la asignación anterior se cierra, la nueva ya está arriba)
  ('6789012', 'Ejecutivo de Ventas',       'Oficina Central',              'Ventas',                  'Ventas Retail',             'dependiente', 'tiempo_completo', 'presencial', 'quincenal', '2015-03-02', '2019-09-30', 'otro', 'Ascenso a Jefe de Departamento'),
  -- Historial: bajas
  ('3890123', 'Contador',                  'Oficina Central',              'Contabilidad y Finanzas', null,                        'dependiente', 'tiempo_completo', 'presencial', 'mensual',   '2005-02-01', '2026-06-30', 'jubilacion',   null),
  ('6456789', 'Vendedor Mayorista',        'Regional La Paz',              'Ventas',                  'Ventas Mayoristas',         'dependiente', 'tiempo_completo', 'presencial', 'quincenal', '2021-02-01', '2024-08-31', 'despido',      null),
  ('7567890', 'Auxiliar Contable',         'Oficina Central',              'Contabilidad y Finanzas', 'Cuentas por Pagar',         'dependiente', 'tiempo_completo', 'presencial', 'mensual',   '2022-09-01', '2026-03-31', 'renuncia',     null),
  ('5456789', 'Operario de Producción',    'Planta Industrial 6to Anillo', 'Producción',              'Envasado',                  'contrato_servicio', 'tiempo_completo', 'presencial', 'mensual', '2025-01-06', '2025-12-31', 'fin_contrato', null)
) as v (doc, cargo, sucursal, depto, area, tipo_relacion, jornada, modalidad, frecuencia, inicio, fin, motivo, nota)
join rrhh.personas     p on p.nro_documento = v.doc
join rrhh.cargos       c on c.nombre = v.cargo
join rrhh.sucursales   s on s.nombre = v.sucursal
join rrhh.departamentos d on d.nombre = v.depto
left join rrhh.areas   a on a.nombre = v.area and a.departamento_id = d.id;

-- ------------------------------------------------------------
-- 5. Compensaciones
--    Se identifica la asignación por (documento, tipo de relación, inicio).
--    Cada tramo cierra donde empieza el siguiente; el último queda vigente
--    salvo que la asignación haya terminado.
-- ------------------------------------------------------------
insert into rrhh.compensaciones (
  asignacion_laboral_id, sueldo_base, tipo_pago, fecha_inicio, fecha_fin, motivo_cambio
)
select al.id, v.sueldo, v.tipo_pago, v.inicio::date, v.fin::date, v.motivo
from (values
  -- Dependientes vigentes con incrementos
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
  -- Comisionistas y mixtos (el sueldo_base es el piso garantizado)
  ('4890123', 'dependiente', '2022-03-01',  2500, 'mixto',        '2022-03-01', null, 'Ingreso inicial'),
  ('7012345', 'dependiente', '2023-05-02',  3000, 'mixto',        '2023-05-02', null, 'Ingreso inicial'),
  ('5901234', 'dependiente', '2021-11-08',  2200, 'comisionista', '2021-11-08', null, 'Ingreso inicial'),
  ('8234567', 'dependiente', '2024-03-01',  3200, 'mixto',        '2024-03-01', null, 'Ingreso inicial'),
  ('E7654321','dependiente', '2025-09-01',  3100, 'mixto',        '2025-09-01', null, 'Ingreso inicial'),
  -- Freelance y pasantía
  ('8123456', 'freelance',   '2025-06-02',  2000, 'fijo', '2025-06-02', null, 'Contrato por proyecto'),
  ('AT123456','freelance',   '2026-02-02',  2800, 'fijo', '2026-02-02', null, 'Contrato por proyecto'),
  ('9456789', 'pasantia',    '2026-08-03',  1500, 'fijo', '2026-08-03', null, 'Beca de pasantía'),
  -- Asignaciones terminadas: todas las compensaciones cierran a más tardar con la asignación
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

-- Compensación cargada por error y anulada (no es un hecho salarial: ver comment on column anulado_en).
-- El monto correcto es el de 3000 ya registrado arriba.
insert into rrhh.compensaciones (
  asignacion_laboral_id, sueldo_base, tipo_pago, fecha_inicio, motivo_cambio, anulado_en, anulado_por
)
select al.id, 30000, 'mixto', '2023-05-02', 'Carga errónea: monto con un cero de más',
       '2023-05-03 10:15:00-04', gen_random_uuid()
from rrhh.asignaciones_laborales al
join rrhh.personas p on p.id = al.persona_id
where p.nro_documento = '7012345' and al.tipo_relacion = 'dependiente';


-- ------------------------------------------------------------
-- 6. Roles RBAC y Cuentas Web de Prueba (Supabase Auth + public.roles)
--    Contraseña estándar de desarrollo para todas las cuentas: Password123!
-- ------------------------------------------------------------
insert into public.roles (codigo, nombre, descripcion, permisos) values
  (
    'GERENCIA_GENERAL',
    'Gerencia General',
    'Acceso total a estructura organizacional, personal, asignaciones, compensaciones, usuarios y bitácora.',
    array[
      'personas:ver',
      'personas:gestionar',
      'asignaciones:gestionar',
      'compensaciones:gestionar',
      'compensaciones:anular',
      'catalogos:gestionar',
      'reportes:ver',
      'usuarios:gestionar',
      'bitacora:consultar'
    ]
  ),
  (
    'JEFE_RRHH',
    'Jefe de RRHH',
    'Gestión integral del módulo RRHH, altas/bajas, salarios, usuarios y auditoría.',
    array[
      'personas:ver',
      'personas:gestionar',
      'asignaciones:gestionar',
      'compensaciones:gestionar',
      'compensaciones:anular',
      'catalogos:gestionar',
      'reportes:ver',
      'usuarios:gestionar',
      'bitacora:consultar'
    ]
  ),
  (
    'ASISTENTE_RRHH',
    'Asistente de RRHH',
    'Registro de personas, asignaciones laborales, catálogos y consulta de reportes.',
    array[
      'personas:ver',
      'personas:gestionar',
      'asignaciones:gestionar',
      'catalogos:gestionar',
      'reportes:ver'
    ]
  ),
  (
    'COLABORADOR',
    'Colaborador',
    'Consulta de directorio y reportes generales de RRHH sin permisos de escritura.',
    array[
      'personas:ver',
      'reportes:ver'
    ]
  )
on conflict (codigo) do update set
  nombre = excluded.nombre,
  descripcion = excluded.descripcion,
  permisos = excluded.permisos;

do $$
declare
  pwd_hash text := extensions.crypt('Password123!', extensions.gen_salt('bf'));

  u_gerencia    uuid := '10000000-0000-0000-0000-000000000001';
  u_jefe_rrhh   uuid := '10000000-0000-0000-0000-000000000002';
  u_asistente   uuid := '10000000-0000-0000-0000-000000000003';
  u_colaborador uuid := '10000000-0000-0000-0000-000000000004';
begin
  -- Las columnas token/change de auth.users deben ser '' y nunca NULL (GoTrue las escanea como string no-nulo).
  insert into auth.users (
    id, instance_id, email, encrypted_password, email_confirmed_at,
    raw_app_meta_data, raw_user_meta_data, aud, role, created_at, updated_at,
    confirmation_token, recovery_token, email_change_token_new, email_change,
    email_change_token_current, phone_change_token, phone_change, reauthentication_token
  )
  values
    (u_gerencia,    '00000000-0000-0000-0000-000000000000', 'gerencia@carameloswatts.com',    pwd_hash, now(), '{"provider":"email","providers":["email"]}', '{"email_verified":true}', 'authenticated', 'authenticated', now(), now(), '', '', '', '', '', '', '', ''),
    (u_jefe_rrhh,   '00000000-0000-0000-0000-000000000000', 'rrhh@carameloswatts.com',        pwd_hash, now(), '{"provider":"email","providers":["email"]}', '{"email_verified":true}', 'authenticated', 'authenticated', now(), now(), '', '', '', '', '', '', '', ''),
    (u_asistente,   '00000000-0000-0000-0000-000000000000', 'asistente@carameloswatts.com',   pwd_hash, now(), '{"provider":"email","providers":["email"]}', '{"email_verified":true}', 'authenticated', 'authenticated', now(), now(), '', '', '', '', '', '', '', ''),
    (u_colaborador, '00000000-0000-0000-0000-000000000000', 'colaborador@carameloswatts.com', pwd_hash, now(), '{"provider":"email","providers":["email"]}', '{"email_verified":true}', 'authenticated', 'authenticated', now(), now(), '', '', '', '', '', '', '', '')
  on conflict (id) do update set
    encrypted_password = excluded.encrypted_password,
    email_confirmed_at = excluded.email_confirmed_at;

  insert into auth.identities (
    id, user_id, identity_data, provider, provider_id, last_sign_in_at, created_at, updated_at
  )
  values
    (gen_random_uuid(), u_gerencia,    jsonb_build_object('sub', u_gerencia::text,    'email', 'gerencia@carameloswatts.com'),    'email', u_gerencia::text,    now(), now(), now()),
    (gen_random_uuid(), u_jefe_rrhh,   jsonb_build_object('sub', u_jefe_rrhh::text,   'email', 'rrhh@carameloswatts.com'),        'email', u_jefe_rrhh::text,   now(), now(), now()),
    (gen_random_uuid(), u_asistente,   jsonb_build_object('sub', u_asistente::text,   'email', 'asistente@carameloswatts.com'),   'email', u_asistente::text,   now(), now(), now()),
    (gen_random_uuid(), u_colaborador, jsonb_build_object('sub', u_colaborador::text, 'email', 'colaborador@carameloswatts.com'), 'email', u_colaborador::text, now(), now(), now())
  on conflict (provider_id, provider) do nothing;

  -- Vincular usuario_id y alinear email_personal en rrhh.personas
  update rrhh.personas set usuario_id = u_gerencia,    email_personal = 'gerencia@carameloswatts.com'    where nro_documento = '4521873';
  update rrhh.personas set usuario_id = u_jefe_rrhh,   email_personal = 'rrhh@carameloswatts.com'        where nro_documento = '5123456';
  update rrhh.personas set usuario_id = u_asistente,   email_personal = 'asistente@carameloswatts.com'   where nro_documento = '7345678';
  update rrhh.personas set usuario_id = u_colaborador, email_personal = 'colaborador@carameloswatts.com' where nro_documento = '8123456';

  -- Asignar roles en public.usuario_roles
  insert into public.usuario_roles (persona_id, rol_id, alcance_tipo, sucursal_id)
  select p.id, r.id, 'GLOBAL', null
  from rrhh.personas p
  join public.roles r on r.codigo = 'GERENCIA_GENERAL'
  where p.nro_documento = '4521873'
  on conflict do nothing;

  insert into public.usuario_roles (persona_id, rol_id, alcance_tipo, sucursal_id)
  select p.id, r.id, 'GLOBAL', null
  from rrhh.personas p
  join public.roles r on r.codigo = 'JEFE_RRHH'
  where p.nro_documento = '5123456'
  on conflict do nothing;

  insert into public.usuario_roles (persona_id, rol_id, alcance_tipo, sucursal_id)
  select p.id, r.id, 'GLOBAL', null
  from rrhh.personas p
  join public.roles r on r.codigo = 'ASISTENTE_RRHH'
  where p.nro_documento = '7345678'
  on conflict do nothing;

  insert into public.usuario_roles (persona_id, rol_id, alcance_tipo, sucursal_id)
  select p.id, r.id, 'SUCURSAL', s.id
  from rrhh.personas p
  cross join public.roles r
  cross join rrhh.sucursales s
  where p.nro_documento = '8123456'
    and r.codigo = 'COLABORADOR'
    and s.nombre = 'Oficina Central'
  on conflict do nothing;
end $$;
