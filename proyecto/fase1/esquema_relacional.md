# Esquema Relacional — RRHH Caramelos Watts

El **esquema relacional** es la representación lógica formal de la base de datos basada en la teoría del modelo relacional de E. F. Codd. Traduce las clases y asociaciones conceptuales a un conjunto de **relaciones (tablas)**, sus **atributos (columnas)** y las **restricciones de integridad** (claves primarias, foráneas y de unicidad).

---

## Notación estándar utilizada

```text
NOMBRE_TABLA(clave_primaria {PK}, atributo_simple, clave_foranea {FK → TABLA_DESTINO.clave}, ...)
```
* `{PK}`: Clave Primaria (*Primary Key*) — garantiza la integridad de entidad.
* `{FK → ...}`: Clave Foránea (*Foreign Key*) — garantiza la integridad referencial.
* `{AK}`: Clave Alternativa / Única (*Alternate / Unique Key*).
* `[NULL]`: Atributo anulable / opcional.

---

## 1. Definición Formal de Relaciones

> Todas las relaciones residen en el esquema PostgreSQL `rrhh`. Las claves son `bigint` (identidad), salvo las referencias lógicas a usuarios del sistema (`personas.usuario_id`, `compensaciones.anulado_por`), que son `uuid`.

### Bloque: Estructura Organizacional

1. **UNIDADES_ADMINISTRATIVAS**  
   `UNIDADES_ADMINISTRATIVAS(`  
   &nbsp;&nbsp;&nbsp;&nbsp;`id {PK},`  
   &nbsp;&nbsp;&nbsp;&nbsp;`nombre {AK},`  
   &nbsp;&nbsp;&nbsp;&nbsp;`descripcion [NULL],`  
   &nbsp;&nbsp;&nbsp;&nbsp;`activo,`  
   &nbsp;&nbsp;&nbsp;&nbsp;`created_at`  
   `)`

2. **DEPARTAMENTOS**  
   `DEPARTAMENTOS(`  
   &nbsp;&nbsp;&nbsp;&nbsp;`id {PK},`  
   &nbsp;&nbsp;&nbsp;&nbsp;`unidad_administrativa_id {FK → UNIDADES_ADMINISTRATIVAS.id},`  
   &nbsp;&nbsp;&nbsp;&nbsp;`nombre {AK},`  
   &nbsp;&nbsp;&nbsp;&nbsp;`descripcion [NULL],`  
   &nbsp;&nbsp;&nbsp;&nbsp;`activo,`  
   &nbsp;&nbsp;&nbsp;&nbsp;`created_at`  
   `)`

3. **AREAS**  
   `AREAS(`  
   &nbsp;&nbsp;&nbsp;&nbsp;`id {PK},`  
   &nbsp;&nbsp;&nbsp;&nbsp;`departamento_id {FK → DEPARTAMENTOS.id},`  
   &nbsp;&nbsp;&nbsp;&nbsp;`nombre,`  
   &nbsp;&nbsp;&nbsp;&nbsp;`descripcion [NULL],`  
   &nbsp;&nbsp;&nbsp;&nbsp;`activo,`  
   &nbsp;&nbsp;&nbsp;&nbsp;`created_at`  
   `)`  
   *Restricción de unicidad compuesta:* `{AK(departamento_id, nombre)}`

4. **SUCURSALES**  
   `SUCURSALES(`  
   &nbsp;&nbsp;&nbsp;&nbsp;`id {PK},`  
   &nbsp;&nbsp;&nbsp;&nbsp;`nombre,`  
   &nbsp;&nbsp;&nbsp;&nbsp;`ciudad,`  
   &nbsp;&nbsp;&nbsp;&nbsp;`direccion [NULL],`  
   &nbsp;&nbsp;&nbsp;&nbsp;`activo,`  
   &nbsp;&nbsp;&nbsp;&nbsp;`created_at`  
   `)`  
   *Restricción de unicidad compuesta:* `{AK(ciudad, nombre)}`

---

### Bloque: Catálogo de Puestos (*Job Profile*)

5. **TIPOS_CARGO**  
   `TIPOS_CARGO(`  
   &nbsp;&nbsp;&nbsp;&nbsp;`id {PK},`  
   &nbsp;&nbsp;&nbsp;&nbsp;`nombre {AK},`  
   &nbsp;&nbsp;&nbsp;&nbsp;`descripcion [NULL],`  
   &nbsp;&nbsp;&nbsp;&nbsp;`activo,`  
   &nbsp;&nbsp;&nbsp;&nbsp;`created_at`  
   `)`

6. **CARGOS**  
   `CARGOS(`  
   &nbsp;&nbsp;&nbsp;&nbsp;`id {PK},`  
   &nbsp;&nbsp;&nbsp;&nbsp;`tipo_cargo_id {FK → TIPOS_CARGO.id},`  
   &nbsp;&nbsp;&nbsp;&nbsp;`nombre {AK},`  
   &nbsp;&nbsp;&nbsp;&nbsp;`descripcion [NULL],`  
   &nbsp;&nbsp;&nbsp;&nbsp;`activo,`  
   &nbsp;&nbsp;&nbsp;&nbsp;`created_at`  
   `)`

---

### Bloque: Identidad y Expediente Personal (*Person*)

7. **PERSONAS**  
   `PERSONAS(`  
   &nbsp;&nbsp;&nbsp;&nbsp;`id {PK},`  
   &nbsp;&nbsp;&nbsp;&nbsp;`usuario_id [NULL] {AK} (uuid, referencia lógica sin FK física),`  
   &nbsp;&nbsp;&nbsp;&nbsp;`primer_nombre,`  
   &nbsp;&nbsp;&nbsp;&nbsp;`segundo_nombre [NULL],`  
   &nbsp;&nbsp;&nbsp;&nbsp;`apellido_paterno,`  
   &nbsp;&nbsp;&nbsp;&nbsp;`apellido_materno [NULL],`  
   &nbsp;&nbsp;&nbsp;&nbsp;`tipo_documento_identidad,`  
   &nbsp;&nbsp;&nbsp;&nbsp;`nro_documento,`  
   &nbsp;&nbsp;&nbsp;&nbsp;`ci_complemento [NULL],`  
   &nbsp;&nbsp;&nbsp;&nbsp;`ci_expedicion [NULL],`  
   &nbsp;&nbsp;&nbsp;&nbsp;`nacionalidad,`  
   &nbsp;&nbsp;&nbsp;&nbsp;`fecha_nacimiento [NULL],`  
   &nbsp;&nbsp;&nbsp;&nbsp;`genero,`  
   &nbsp;&nbsp;&nbsp;&nbsp;`nombre_completo [DERIVADO],`  
   &nbsp;&nbsp;&nbsp;&nbsp;`celular [NULL],`  
   &nbsp;&nbsp;&nbsp;&nbsp;`celular_alternativo [NULL],`  
   &nbsp;&nbsp;&nbsp;&nbsp;`email_personal [NULL],`  
   &nbsp;&nbsp;&nbsp;&nbsp;`direccion [NULL],`  
   &nbsp;&nbsp;&nbsp;&nbsp;`banco [NULL],`  
   &nbsp;&nbsp;&nbsp;&nbsp;`nro_cuenta [NULL],`  
   &nbsp;&nbsp;&nbsp;&nbsp;`tipo_cuenta [NULL],`  
   &nbsp;&nbsp;&nbsp;&nbsp;`emergencia_nombre [NULL],`  
   &nbsp;&nbsp;&nbsp;&nbsp;`emergencia_celular [NULL],`  
   &nbsp;&nbsp;&nbsp;&nbsp;`emergencia_parentesco [NULL],`  
   &nbsp;&nbsp;&nbsp;&nbsp;`created_at,`  
   &nbsp;&nbsp;&nbsp;&nbsp;`updated_at`  
   `)`  
   *Restricción de unicidad compuesta:* `{AK(tipo_documento_identidad, nro_documento, ci_complemento)}` con `NULLS NOT DISTINCT` (PostgreSQL 15+, ADR-001), de modo que dos documentos sin complemento no se dupliquen. Además: `CHECK` de limpieza (`nro_documento` y `ci_complemento` sin ningún espacio en blanco, ni tabs ni saltos de línea; complemento en mayúsculas; nombres y apellidos sin vacíos ni espacios en los bordes), `CHECK` de coherencia (`tipo_documento_identidad = 'ci'` o `ci_complemento` y `ci_expedicion` nulos) y `CHECK` de datos bancarios (`banco` y `nro_cuenta` van juntos; `tipo_cuenta` no existe sin cuenta). Los nombres de los catálogos (unidades, departamentos, áreas, sucursales, tipos de cargo y cargos) también se validan sin vacíos ni espacios en los bordes.

8. **PERSONAS_DOCUMENTOS**  
   `PERSONAS_DOCUMENTOS(`  
   &nbsp;&nbsp;&nbsp;&nbsp;`id {PK},`  
   &nbsp;&nbsp;&nbsp;&nbsp;`persona_id {FK → PERSONAS.id},`  
   &nbsp;&nbsp;&nbsp;&nbsp;`tipo,`  
   &nbsp;&nbsp;&nbsp;&nbsp;`nombre_archivo,`  
   &nbsp;&nbsp;&nbsp;&nbsp;`storage_path {AK},`  
   &nbsp;&nbsp;&nbsp;&nbsp;`created_at`  
   `)`

---

### Bloque: Gestión e Historial Laboral (*Placement*)

9. **ASIGNACIONES_LABORALES**  
   `ASIGNACIONES_LABORALES(`  
   &nbsp;&nbsp;&nbsp;&nbsp;`id {PK},`  
   &nbsp;&nbsp;&nbsp;&nbsp;`persona_id {FK → PERSONAS.id},`  
   &nbsp;&nbsp;&nbsp;&nbsp;`cargo_id {FK → CARGOS.id},`  
   &nbsp;&nbsp;&nbsp;&nbsp;`sucursal_id {FK → SUCURSALES.id},`  
   &nbsp;&nbsp;&nbsp;&nbsp;`departamento_id {FK → DEPARTAMENTOS.id},`  
   &nbsp;&nbsp;&nbsp;&nbsp;`area_id [NULL] {FK compuesta (area_id, departamento_id) → AREAS(id, departamento_id)},`  
   &nbsp;&nbsp;&nbsp;&nbsp;`tipo_relacion,`  
   &nbsp;&nbsp;&nbsp;&nbsp;`tipo_jornada,`  
   &nbsp;&nbsp;&nbsp;&nbsp;`modalidad_trabajo,`  
   &nbsp;&nbsp;&nbsp;&nbsp;`frecuencia_pago,`  
   &nbsp;&nbsp;&nbsp;&nbsp;`fecha_inicio,`  
   &nbsp;&nbsp;&nbsp;&nbsp;`fecha_fin [NULL],`  
   &nbsp;&nbsp;&nbsp;&nbsp;`motivo_fin [NULL],`  
   &nbsp;&nbsp;&nbsp;&nbsp;`nota_fin [NULL],`  
   &nbsp;&nbsp;&nbsp;&nbsp;`estado,`  
   &nbsp;&nbsp;&nbsp;&nbsp;`created_at,`  
   &nbsp;&nbsp;&nbsp;&nbsp;`updated_at`  
   `)`  
   *Restricciones:* `UNIQUE(persona_id, tipo_relacion) WHERE fecha_fin IS NULL` (índice único parcial: una asignación vigente por persona y tipo de relación) `CHECK (fecha_fin IS NULL OR fecha_fin >= fecha_inicio)` y `CHECK (motivo_fin IS NULL OR fecha_fin IS NOT NULL)`. `motivo_fin` es un dominio cerrado (renuncia, despido, fin_contrato, jubilacion, mutuo_acuerdo, abandono, otro). `nota_fin` solo existe con `motivo_fin`, es obligatoria si el motivo es `otro` y no admite vacíos ni espacios en los bordes. La FK compuesta `(area_id, departamento_id)` garantiza que el área pertenezca al departamento (con `area_id` nulo no se evalúa) y que no se pueda mover un área de departamento mientras una asignación la use. Un trigger impide que las fechas de la asignación dejen fuera de su vigencia a compensaciones no anuladas.

10. **COMPENSACIONES**  
    `COMPENSACIONES(`  
    &nbsp;&nbsp;&nbsp;&nbsp;`id {PK},`  
    &nbsp;&nbsp;&nbsp;&nbsp;`asignacion_laboral_id {FK → ASIGNACIONES_LABORALES.id},`  
    &nbsp;&nbsp;&nbsp;&nbsp;`sueldo_base,`  
    &nbsp;&nbsp;&nbsp;&nbsp;`moneda,`  
    &nbsp;&nbsp;&nbsp;&nbsp;`tipo_pago,`  
    &nbsp;&nbsp;&nbsp;&nbsp;`fecha_inicio,`  
    &nbsp;&nbsp;&nbsp;&nbsp;`fecha_fin [NULL],`  
    &nbsp;&nbsp;&nbsp;&nbsp;`motivo_cambio [NULL],`  
    &nbsp;&nbsp;&nbsp;&nbsp;`anulado_en [NULL],`  
    &nbsp;&nbsp;&nbsp;&nbsp;`anulado_por [NULL] (uuid, referencia lógica sin FK física),`  
    &nbsp;&nbsp;&nbsp;&nbsp;`created_at`  
    `)`  
    *Restricciones:* `UNIQUE(asignacion_laboral_id) WHERE fecha_fin IS NULL AND anulado_en IS NULL` (índice único parcial) y `CHECK ((anulado_en IS NULL) = (anulado_por IS NULL))` (ADR-002 §3.H, §5). Una compensación no anulada queda dentro de la vigencia de su asignación (trigger). El historial es inmutable: solo se pueden cambiar `fecha_fin`, `motivo_cambio` y la anulación; corregir un sueldo implica anular la fila y registrar otra.

---

## 2. Restricciones de Integridad Referencial (Políticas de Eliminación)

* `DEPARTAMENTOS.unidad_administrativa_id` $\rightarrow$ `ON DELETE RESTRICT` (no se puede borrar una unidad con departamentos activos).
* `AREAS.departamento_id` $\rightarrow$ `ON DELETE CASCADE` (si se elimina un departamento, se eliminan sus áreas).
* `CARGOS.tipo_cargo_id` $\rightarrow$ `ON DELETE RESTRICT`.
* `PERSONAS_DOCUMENTOS.persona_id` $\rightarrow$ `ON DELETE CASCADE` (si se elimina el colaborador, se depuran sus documentos).
* `ASIGNACIONES_LABORALES.persona_id` $\rightarrow$ `ON DELETE RESTRICT` (integridad histórica: no se puede borrar una persona con historial laboral; la baja se registra cerrando la asignación con `fecha_fin`).
* `ASIGNACIONES_LABORALES.cargo_id` $\rightarrow$ `ON DELETE RESTRICT` (integridad histórica: no se puede borrar un cargo que ya fue ejercido por alguien).
* `ASIGNACIONES_LABORALES.sucursal_id` $\rightarrow$ `ON DELETE RESTRICT` (integridad histórica: no se puede borrar una sede física asignada a contratos).
* `ASIGNACIONES_LABORALES.departamento_id` $\rightarrow$ `ON DELETE RESTRICT`.
* `ASIGNACIONES_LABORALES.(area_id, departamento_id)` $\rightarrow$ `ON DELETE RESTRICT` (integridad histórica: no se puede borrar un área ya usada en asignaciones; se desactiva con `activo`).
* `COMPENSACIONES.asignacion_laboral_id` $\rightarrow$ `ON DELETE RESTRICT`.
