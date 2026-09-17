# Normalización — RRHH Caramelos Watts

> **Proyecto Final INF-312 Base de Datos I — UAGRM**
> Estudiante: Einar Padilla Delgadillo
> Fase 1 — Modelo Conceptual y Lógico
> Caso de estudio: Fábrica de Caramelos y Mermeladas Watts Casal S.R.L.

---

## 1. Objetivo

Demostrar que las relaciones definidas en [`esquema_relacional.md`](./esquema_relacional.md)
se encuentran en **Tercera Forma Normal (3FN)** — salvo desnormalizaciones
intencionadas y justificadas — identificando las **dependencias funcionales (DF)**
que las sustentan y documentando toda redundancia controlada introducida por
decisiones de ingeniería (ver [ADR-001](../adr/001-estructura-organizacional.md)).

Este documento responde directamente a la pregunta de defensa
*"¿Qué anomalías detectaron y cómo las corrigieron?"*.

---

## 2. Marco teórico y notación

### 2.1 Notación

| Símbolo | Significado |
|---------|-------------|
| `X → Y` | Dependencia funcional: *X determina funcionalmente a Y* |
| `PK` | Clave Primaria (*Primary Key*) |
| `CK` | Clave Candidata (*Candidate Key*) — conjunto mínimo de atributos que determina a todos los demás |
| `AK` | Clave Alternativa (*Alternate Key*) — CK no elegida como PK |
| **Atributo primo** | Atributo que pertenece a **al menos una** clave candidata |
| **Atributo no primo** | Atributo que no pertenece a ninguna clave candidata |

### 2.2 Definiciones formales de las formas normales

- **1FN (Primera Forma Normal):** todos los atributos poseen dominios **atómicos**
  (valores simples e indivisibles) y la relación no contiene **grupos repetidos**
  ni atributos multivaluados.
- **2FN (Segunda Forma Normal):** cumple 1FN y **ningún atributo no primo depende
  parcialmente** de una clave candidata compuesta. Es decir, se elimina toda DF
  `X → Y` donde `X` es un subconjunto propio de una CK compuesta.
- **3FN (Tercera Forma Normal):** cumple 2FN y **ningún atributo no primo depende
  transitivamente** de la clave candidata. Formalmente, no existe `X → Y` donde
  `X` e `Y` son no primos e `X` no es superclave.
- **BCNF (Forma Normal de Boyce-Codd):** todo determinante funcional es superclave.
  Es más estricta que 3FN cuando existen CK compuestas solapadas.

> **Convención de llaves:** el modelo adopta **claves primarias sustitutas
> (surrogate keys)** autoincrementales (`bigserial`) por razones de rendimiento y
> estabilidad ante cambios de dominio, junto con **claves candidatas naturales**
> declaradas como restricciones de unicidad. El análisis de normalización se
> realiza sobre **todas** las claves candidatas, no solo sobre la PK sustituta.

---

## 3. Inventario de dependencias funcionales

| # | Relación | Claves candidatas (CK) | Dependencias funcionales relevantes |
|---|----------|------------------------|-------------------------------------|
| 1 | `unidades_administrativas` | `{id}`, `{nombre}` | `id → todos`; `nombre → todos` |
| 2 | `departamentos` | `{id}`, `{nombre}` | `id → todos`; `nombre → todos` |
| 3 | `areas` | `{id}`, `{(departamento_id, nombre)}` | `id → todos`; `(departamento_id, nombre) → todos` |
| 4 | `sucursales` | `{id}`, `{(ciudad, nombre)}` | `id → todos`; `(ciudad, nombre) → todos` |
| 5 | `tipos_cargo` | `{id}`, `{nombre}` | `id → todos`; `nombre → todos` |
| 6 | `cargos` | `{id}`, `{nombre}` | `id → todos`; `nombre → todos` |
| 7 | `personas` | `{id}`, `{usuario_id}`, `{(tipo_documento_identidad, nro_documento, ci_complemento)}` | `id → todos`; `usuario_id → todos`; `(tipo_documento_identidad, nro_documento, ci_complemento) → todos`; `(primer_nombre, segundo_nombre, apellido_paterno, apellido_materno) → nombre_completo` |
| 8 | `personas_documentos` | `{id}` | `id → todos` |
| 9 | `asignaciones_laborales` | `{id}` | `id → todos`; `area_id → departamento_id` (cuando `area_id IS NOT NULL`); `fecha_fin → estado` |
| 10 | `compensaciones` | `{id}` | `id → todos` |

---

## 4. Análisis de formas normales por relación

### 4.1 `unidades_administrativas`

`unidades_administrativas(id, nombre, descripcion, activo, created_at)`

- **1FN:** ✔ Todos los atributos son atómicos.
- **2FN:** ✔ PK simple (`id`); no existen dependencias parciales posibles.
- **3FN:** ✔ No existe DF entre atributos no primos; `descripcion`, `activo` y
  `created_at` dependen únicamente de las claves candidatas.
- **BCNF:** ✔ Todo determinante (`id`, `nombre`) es superclave.

**Resultado: 3FN (BCNF).**

### 4.2 `departamentos`

`departamentos(id, unidad_administrativa_id, nombre, descripcion, activo, created_at)`

- **1FN:** ✔ Atributos atómicos.
- **2FN:** ✔ PK simple (`id`); sin dependencias parciales.
- **3FN:** ✔ `nombre → unidad_administrativa_id` tiene **determinante primo**, por
  lo que no constituye violación de 3FN. No existen DFs entre atributos no primos.
- **BCNF:** ✔ `id` y `nombre` son superclaves.
- **Observación de dominio:** `nombre` se declara único de forma **global** (no por
  unidad), decisión que evita departamentos homónimos entre unidades. Si el
  negocio exigiera repetir un nombre de departamento en distintas unidades, la CK
  pasaría a ser `(unidad_administrativa_id, nombre)` y el análisis se mantendría
  igualmente en 3FN.

**Resultado: 3FN (BCNF).**

### 4.3 `areas`

`areas(id, departamento_id, nombre, descripcion, activo, created_at)`

- **1FN:** ✔ Atributos atómicos.
- **2FN:** ✔ La CK natural es **compuesta** `(departamento_id, nombre)`.
  `descripcion`, `activo` y `created_at` dependen de la clave **completa**: ni
  `departamento_id` por sí solo (un departamento posee varias áreas) ni `nombre`
  por sí solo (se permiten áreas homónimas en departamentos distintos) los
  determinan. **No hay dependencias parciales.**
- **3FN:** ✔ No existen DFs entre atributos no primos.
- **BCNF:** ✔ Los determinantes `id` y `(departamento_id, nombre)` son superclaves.

**Resultado: 3FN (BCNF).**

### 4.4 `sucursales`

`sucursales(id, nombre, ciudad, direccion, activo, created_at)`

- **1FN:** ✔ Atributos atómicos.
- **2FN:** ✔ CK natural compuesta `(ciudad, nombre)`. `direccion` depende de la
  sede física completa, no de la ciudad (una ciudad contiene varias sucursales).
  **Sin dependencias parciales.**
- **3FN:** ✔ `ciudad → direccion` no se cumple (una ciudad tiene múltiples
  direcciones). No hay transitividades.
- **BCNF:** ✔

**Resultado: 3FN (BCNF).**

### 4.5 `tipos_cargo`

`tipos_cargo(id, nombre, descripcion, activo, created_at)`

- **1FN:** ✔ · **2FN:** ✔ (PK simple) · **3FN:** ✔ · **BCNF:** ✔

**Resultado: 3FN (BCNF).**

### 4.6 `cargos`

`cargos(id, tipo_cargo_id, nombre, descripcion, activo, created_at)`

- **1FN:** ✔ Atributos atómicos.
- **2FN:** ✔ PK simple; sin dependencias parciales.
- **3FN:** ✔ `nombre → tipo_cargo_id` tiene determinante primo; no viola 3FN. No
  existen DFs entre no primos.
- **BCNF:** ✔ `id` y `nombre` son superclaves.

**Resultado: 3FN (BCNF).**

### 4.7 `personas`

`personas(id, usuario_id, primer_nombre, segundo_nombre, apellido_paterno,
apellido_materno, tipo_documento_identidad, nro_documento, ci_complemento,
ci_expedicion, nacionalidad, fecha_nacimiento, genero, nombre_completo,
celular, celular_alternativo, email_personal, direccion, banco, nro_cuenta,
tipo_cuenta, emergencia_nombre, emergencia_celular, emergencia_parentesco,
created_at, updated_at)`

- **1FN:** ✔ Todos los atributos son atómicos. `nombre_completo` es un atributo
  **derivado** pero monovaluado, por lo que no rompe 1FN. Los datos de contacto
  de emergencia se modelan bajo cardinalidad **1:1** (un único contacto), de modo
  que tampoco constituyen un grupo repetido (ver §5.1).
- **2FN:** ✔ La CK natural es compuesta (`tipo_documento_identidad`,
  `nro_documento`, `ci_complemento`). Ningún atributo no primo depende de una
  parte de ella: ni `tipo_documento_identidad` ni `nro_documento` ni
  `ci_complemento` determinan por sí solos otro atributo. **Sin dependencias
  parciales.**
- **3FN:** presenta **una dependencia transitiva**:
  `id → (primer_nombre, segundo_nombre, apellido_paterno, apellido_materno) → nombre_completo`.
  Se resuelve manteniendo `nombre_completo` como **columna generada
  (`GENERATED ALWAYS AS ... STORED`)**: el gestor la calcula y **prohíbe su
  escritura directa**, eliminando la anomalía de actualización. Mitigación
  justificada en §5.1. El resto de los atributos no depende transitivamente de
  la clave.
- **BCNF:** equivalente a 3FN salvo por la dependencia derivada controlada.

**Resultado: 3FN (con una dependencia derivada controlada por el SGBD).**

### 4.8 `personas_documentos`

`personas_documentos(id, persona_id, tipo, nombre_archivo, storage_path, url, created_at)`

- **1FN:** ✔ Atributos atómicos. La relación **1:N** separa correctamente el
  multivalor *"documentos de una persona"* en su propia tabla — precisamente para
  **no** introducir un grupo repetido en `personas` (requisito de 1FN).
- **2FN:** ✔ PK simple.
- **3FN:** ✔ No hay DFs entre no primos.
- **BCNF:** ✔

**Resultado: 3FN (BCNF).**

### 4.9 `asignaciones_laborales`

`asignaciones_laborales(id, persona_id, cargo_id, sucursal_id, departamento_id,
area_id, tipo_relacion, tipo_jornada, modalidad_trabajo, frecuencia_pago,
fecha_inicio, fecha_fin, estado, created_at, updated_at)`

- **1FN:** ✔ Atributos atómicos.
- **2FN:** ✔ PK simple (`id`); sin dependencias parciales.
- **3FN:** presenta **dos dependencias transitivas intencionadas**:
  1. `id → area_id → departamento_id` — cuando `area_id IS NOT NULL`, el área
     determina su departamento. Ambos son atributos **no primos**, por lo que
     **viola 3FN estricta**. Es la desnormalización intencionada de
     [ADR-001 §4](../adr/001-estructura-organizacional.md), mitigada en la
     implementación mediante restricción/trigger de consistencia (ver §5.2).
  2. `id → fecha_fin → estado` — `estado` es derivable de `fecha_fin`
     (`fecha_fin IS NULL ⇒ activo`). Redundancia controlada; recomendación de
     materializarla como `GENERATED` o de sostenerla con un invariante (ver §5.3).
- **BCNF:** ✘ No se cumple, como consecuencia de las desnormalizaciones anteriores.

**Resultado: 3FN con dos desnormalizaciones intencionadas justificadas.**

### 4.10 `compensaciones`

`compensaciones(id, asignacion_laboral_id, sueldo_base, moneda, tipo_pago,
fecha_inicio, fecha_fin, motivo_cambio, anulado_en, anulado_por, created_at)`

- **1FN:** ✔ Atributos atómicos.
- **2FN:** ✔ PK simple.
- **3FN:** ✔ No existen DFs entre atributos no primos. `tipo_pago` no depende de
  `sueldo_base` ni viceversa; `moneda` es un dominio independiente.
- **BCNF:** ✔
- **Nota:** `anulado_en` / `anulado_por` son atributos de **control de auditoría**;
  no intervienen en el análisis de normalización (ver §5.4).

**Resultado: 3FN (BCNF).**

---

## 5. Desnormalizaciones intencionadas y redundancia controlada

Toda redundancia introducida en el modelo corresponde a una **decisión de
ingeniería documentada**, no a un descuido de diseño. Cada caso define
explícitamente la DF que lo origina y el mecanismo que impide su anomalía.

### 5.1 `nombre_completo` derivado (`personas`)

- **DF origen:** `(primer_nombre, segundo_nombre, apellido_paterno, apellido_materno) → nombre_completo`.
- **Justificación:** optimiza búsquedas textuales, ordenamientos y reportes
  (ADR-001 §6.1).
- **Mitigación:** columna **`GENERATED ALWAYS AS ... STORED`**; el SGBD la
  recalcula ante cada cambio y **rechaza** toda escritura manual. La anomalía de
  actualización queda anulada por el propio motor.

### 5.2 `area_id` y `departamento_id` en la asignación laboral

- **DF origen:** `area_id → departamento_id`.
- **Justificación:** permite representar departamentos **sin área intermedia**
  sin forzar la creación de áreas ficticias (*dummy entities*), reflejando fiel
  el organigrama real (ADR-001 §4).
- **Mitigación:** restricción de integridad (declarativa o trigger) que garantiza
  que, cuando `area_id IS NOT NULL`, el `departamento_id` de la asignación
  **coincida** con el departamento al que pertenece dicha área en el catálogo.
  El mecanismo se materializa en el DDL de Fase 2 (ADR-001 §5).

### 5.3 `estado` respecto de `fecha_fin` (`asignaciones_laborales`)

- **DF origen:** `fecha_fin → estado` (`fecha_fin IS NULL ⇒ 'activo'`).
- **Justificación:** agiliza filtrados operativos de vigencia sin evaluar nulos.
- **Mitigación:** se mantiene como redundancia controlada sujeta al invariante
  *"`estado = 'inactivo' ⇔ fecha_fin IS NOT NULL`"*. En la implementación se
  evaluará materializarlo como columna `GENERATED` o validarlo con trigger.

### 5.4 Atributos de auditoría sin FK física

`personas.usuario_id` y `compensaciones.anulado_por` referencian la tabla de
usuarios del sistema, que **reside en un esquema distinto**. La validación de
integridad se delega a la capa de aplicación (ADR-002 §3.H). Es una decisión de
**integridad referencial**, no de normalización: no introducen DFs ni rompen
ninguna forma normal.

---

## 6. Anomalías detectadas y su mitigación

| Anomalía | Naturaleza | Corrección aplicada |
|----------|-----------|---------------------|
| **Actualización** — inconsistencia entre `area_id` y `departamento_id` | Desnormalización intencionada (ADR-001) | Restricción/trigger de coherencia jerárquica (§5.2) |
| **Modificación** — el sueldo vivía en `asignaciones_laborales`; cada aumento duplicaba toda la tupla organizativa | Redundancia por distinta tasa de mutación | Extracción de `compensaciones` como entidad histórica desacoplada (ADR-002 §4) |
| **Actualización** — `nombre_completo` podía quedar desincronizado | Atributo derivado | Columna `GENERATED STORED` (§5.1) |
| **Actualización** — `estado` podía contradecir `fecha_fin` | Redundancia de vigencia | Invariante + posible `GENERATED` (§5.3) |
| **Inserción** — múltiples compensaciones "vigentes" para una misma asignación | Falta de restricción de unicidad temporal | Índice único parcial `UNIQUE(asignacion_laboral_id) WHERE fecha_fin IS NULL AND anulado_en IS NULL` (ADR-002 §3.H) |

---

## 7. Verificación BCNF (resultado complementario)

| Relación | 1FN | 2FN | 3FN | BCNF |
|----------|:---:|:---:|:---:|:----:|
| `unidades_administrativas` | ✔ | ✔ | ✔ | ✔ |
| `departamentos` | ✔ | ✔ | ✔ | ✔ |
| `areas` | ✔ | ✔ | ✔ | ✔ |
| `sucursales` | ✔ | ✔ | ✔ | ✔ |
| `tipos_cargo` | ✔ | ✔ | ✔ | ✔ |
| `cargos` | ✔ | ✔ | ✔ | ✔ |
| `personas` | ✔ | ✔ | ✔* | —* |
| `personas_documentos` | ✔ | ✔ | ✔ | ✔ |
| `asignaciones_laborales` | ✔ | ✔ | ✔† | —† |
| `compensaciones` | ✔ | ✔ | ✔ | ✔ |

`*` 3FN condicionada al uso de `nombre_completo` como columna generada.
`†` 3FN con desnormalizaciones intencionadas justificadas (§5.2 y §5.3).

---

## 8. Conclusión

De las **10 relaciones** del modelo:

- **8 se encuentran en 3FN estricta y además cumplen BCNF**
  (`unidades_administrativas`, `departamentos`, `areas`, `sucursales`,
  `tipos_cargo`, `cargos`, `personas_documentos`, `compensaciones`).
- **2 requieren una condición de implementación** para sostener la 3FN:
  - `personas` → `nombre_completo` como **columna generada**.
  - `asignaciones_laborales` → **restricción/trigger de coherencia jerárquica**
    y **invariante de vigencia**.

Ninguna redundancia del modelo es accidental: todas derivan de decisiones
arquitectónicas explícitas ([ADR-001](../adr/001-estructura-organizacional.md) y
[ADR-002](../adr/002-desacoplamiento-compensaciones-y-sucursales.md)) y cuentan
con un mecanismo de mitigación definido, cuya materialización corresponde al DDL
de la Fase 2.
