# Guía de Arquitectura y Defensa Técnica — INF-312 Base de Datos I

Documento de apoyo para explicar y demostrar en vivo cómo la aplicación web (`web/`) interactúa con el diseño relacional **3FN** del esquema `rrhh` y la capa de seguridad en `public`.

---

## 1. Arquitectura de una Petición (Extremo a Extremo)

El navegador **nunca** consulta ni escribe directamente las tablas de PostgreSQL mediante la clave pública `anon`. Tanto el esquema `rrhh` como las tablas de seguridad en `public` tienen **Row Level Security (RLS)** habilitado sin políticas para `anon` ni `authenticated`.

```text
Navegador (React / Pages Router)
  │
  ├─► src/proxy.ts (Next.js 16 Middleware)
  │     └─ Valida cookie HttpOnly (`sb-rrhh-watts-bd1-auth-token`) y estado de clave temporal.
  │
  └─► fetch('/api/rrhh/...') ──► API Route (Next.js Server)
        │
        ├─ 1. requireCallerAuth(req, res, permiso)
        │      ├─ Valida JWT en Supabase Auth (`createServerClientForReqRes`)
        │      ├─ Lee perfil en `rrhh.personas` (`createRrhhAdminClient` -> schema 'rrhh')
        │      └─ Lee rol y permisos en `public.usuario_roles` + `public.roles` (`createAdminClient`)
        │
        ├─ 2. Operación SQL vía PostgREST (`service_role` solo en servidor)
        │      └─ Ejecuta SELECT / INSERT / UPDATE / DELETE sobre `rrhh.*`
        │
        ├─ 3. PostgreSQL 17 valida PK, FK, UNIQUE, CHECK y TRIGGERS
        │      └─ Si falla -> `mapPgError(err)` (`src/utils/pgErrors.ts`) traduce SQLSTATE a español + regla SQL
        │
        └─ 4. registrarBitacoraDesdeSesion(...) -> inserta auditoría en `public.bitacora` (UTC 0)
```

---

## 2. Decisiones Clave de Base de Datos

### ¿Por qué separar los esquemas `rrhh` y `public`?
* **`rrhh`** contiene exclusivamente el modelo relacional del dominio de Recursos Humanos (las 10 tablas en 3FN y las 4 vistas de reportes). Así el diagrama conceptual/lógico de la materia se mantiene limpio, sin contaminarse con tablas técnicas de auditoría o control de intentos de login.
* **`public`** aloja las tablas transversales de seguridad adaptadas de `portal_watts`: `roles`, `usuario_roles`, `bitacora` e `intentos_login`.

### ¿Por qué el orden de las 3 migraciones es fijo?
1. `20261020135934_rrhh_schema_inicial.sql`: crea el esquema `rrhh` y sus 10 tablas.
2. `20261120120000_seguridad_rbac_bitacora_bloqueo.sql`: crea las tablas de seguridad en `public` con claves foráneas hacia `rrhh.personas(id)` y `rrhh.sucursales(id)` (no puede ejecutarse antes de que exista `rrhh`).
3. `20261120120100_rrhh_vistas_reportes.sql`: crea las 4 vistas que consultan las tablas de `rrhh`.

### ¿Por qué las consultas cross-schema se hacen por separado?
PostgREST no resuelve joins implícitos automáticos entre esquemas distintos en una sola llamada `.select()`. Por eso [`resolveUserSessionByAuthUser`](../src/utils/requireCallerAuth.ts) consulta primero `rrhh.personas` con `createRrhhAdminClient()` y luego `public.usuario_roles` con `createAdminClient()`.

---

## 3. Guion de Demostración en Vivo (Defensa INF-312)

Podés seguir esta secuencia exacta durante la exposición usando la cuenta `gerencia@carameloswatts.com` (`Password123!`):

### Demo 1 — Integridad Referencial (`ON DELETE RESTRICT` · `SQLSTATE 23503`)
1. Entrá a **`/personas`** e intentá eliminar a **Carlos Alberto Mamani Quispe** (o cualquier colaborador con historial laboral).
2. **Resultado en pantalla:** PostgreSQL bloquea el `DELETE` y la interfaz muestra el aviso `FOREIGN KEY ON DELETE RESTRICT (protección de historial laboral)`.
3. Lo mismo ocurre en **`/catalogos`** si intentás eliminar la sucursal `Oficina Central` o un cargo asignado.

### Demo 2 — Identidad Única con Nulos Iguales (`UNIQUE NULLS NOT DISTINCT` · `SQLSTATE 23505`)
1. En **`/personas`**, hacé clic en **+ Nueva Persona**.
2. Intentá registrar una persona con `tipo_documento_identidad = ci`, `nro_documento = 4521873` y **complemento vacío (`NULL`)**.
3. **Resultado:** A diferencia del estándar SQL clásico donde `NULL != NULL`, PostgreSQL 15+ aplica `UNIQUE NULLS NOT DISTINCT (personas_identidad_unique)` y rechaza el duplicado.

### Demo 3 — Columna Generada Almacenada (`GENERATED ALWAYS AS ... STORED`)
1. Abrí el legajo de cualquier persona en **`/personas/[id]`** y editá su `segundo_nombre` o `apellido_materno`.
2. **Explicación técnica:** El código de [`src/pages/api/rrhh/personas/[id].ts`](../src/pages/api/rrhh/personas/%5Bid%5D.ts) **nunca** envía `nombre_completo` en el `INSERT`/`UPDATE` (de hecho `src/types/database.ts` la tipa como `never`); PostgreSQL la recalcula y persiste automáticamente.

### Demo 4 — FK Compuesta y Multi-Vínculo con Índice Único Parcial
1. En **`/personas`**, buscá a **Jorge Daniel Salvatierra Roca** (`8123456`) y abrí su legajo: tiene **2 asignaciones vigentes simultáneas** (`dependiente` + `freelance`).
2. En el tab **Asignaciones Laborales**, abrí **+ Nueva Asignación**:
   * Al elegir un **Departamento**, el selector de **Área** muestra solo las áreas de ese departamento (reflejando la FK compuesta `asignaciones_area_departamento_fk` hacia `rrhh.areas(id, departamento_id)`).
   * Si intentás crear otra asignación `dependiente` vigente para la misma persona, el índice parcial `asignaciones_vigente_uidx (WHERE fecha_fin IS NULL)` la rechaza con `409`.

### Demo 5 — Triggers de Vigencia e Inmutabilidad Salarial + Anulación Lógica
1. En el tab **Asignaciones Laborales**, hacé clic en **Finalizar Asignación** sobre una persona con sueldo abierto y **desmarcá** la casilla *"Cerrar automáticamente la compensación vigente"*.
   * **Resultado:** Se dispara el trigger `asignaciones_compensaciones_chk` (`23514`), impidiendo cerrar la asignación mientras exista una compensación abierta.
   * Si elegís motivo `otro` sin nota, se dispara el `CHECK` `asignaciones_nota_fin_chk`.
2. En el tab **Compensaciones**:
   * Mostrá el registro anulado de **Sandra Milenka Ortiz Cabrera** (`7012345`, `30.000` anulado vs `3.000` válido) marcando *"Mostrar anuladas"*.
   * Explicá que la acción **Anular** ejecuta un `UPDATE` sobre `anulado_en` y `anulado_por` (borrado lógico) y que el trigger `compensaciones_historial_inmutable` bloquea cualquier `UPDATE` sobre `sueldo_base`, `moneda`, `tipo_pago` o `fecha_inicio`.

### Demo 6 — Vistas SQL en Vivo
1. Entrá a **`/reportes`**.
2. Navegá por las 4 pestañas (`Personal Activo`, `Resumen por Sucursal`, `Resumen por Departamento`, `Historial Laboral Completo`) y presioná **"Ver SQL de la vista"** para mostrar los `JOIN`, `LEFT JOIN`, `GROUP BY`, `SUM`, `AVG`, `MIN` y `MAX` directamente en la exposición.

### Demo 7 — Seguridad Multicapa (`RBAC`, Bloqueo Escalonado y Bitácora UTC 0)
1. **Bitácora (`/admin/bitacora`):** muestra todas las pruebas recién hechas registradas en tiempo real en `UTC 0`.
2. **Bloqueo escalonado:** cerrá sesión, ingresá 3 veces una clave incorrecta en `/login` para provocar el bloqueo de 15 minutos del par `(email, ip)`. Luego entrá como `rrhh@carameloswatts.com` → `/admin/usuarios` → **Desbloquear**.
3. **RBAC por rol:** iniciá sesión con `colaborador@carameloswatts.com` (`Password123!`) y verificá que en el menú superior desaparecen `Catálogos`, `Usuarios` y `Bitácora`, y no puede crear ni editar registros.
