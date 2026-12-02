# Sistema Web RRHH — Caramelos Watts (INF-312 Base de Datos I)

Aplicación web desarrollada en **Next.js 16 (Pages Router)** + **Tailwind CSS v4** + **Supabase (PostgreSQL 17)** que implementa el CRUD completo y didáctico sobre el esquema `rrhh` del proyecto final de **Base de Datos I (INF-312 - UAGRM)**, integrando la capa de autenticación, RBAC, bloqueo escalonado y bitácora adaptada de `portal_watts`.

---

## 1. Puesta en marcha local

1. **Levantar Supabase local** (configurado en `../supabase/config.toml` en los puertos `5532x` para convivir sin choques con otros proyectos locales):
   ```bash
   cd web
   npm install
   npm run db:start
   npm run db:reset
   ```
2. **Configurar variables de entorno**:
   Ejecutar `npm run db:status` para copiar `API URL`, `anon key` y `service_role key` en `web/.env.local` (ver `web/.env.local.example`).
3. **Ejecutar la aplicación Next.js** (puerto `3001`):
   ```bash
   npm run dev
   ```
   Abrir `http://127.0.0.1:3001`.
   * Mailpit local (para probar recuperación de contraseña por OTP): `http://127.0.0.1:55324`.
   * Supabase Studio local: `http://127.0.0.1:55323`.

---

## 2. Cuentas de prueba (`seed.sql`)

Todas las cuentas de desarrollo comparten la contraseña **`Password123!`**:

| Correo | Persona (`rrhh.personas`) | Rol RBAC (`public.roles`) | Alcance |
|---|---|---|---|
| `gerencia@carameloswatts.com` | Carlos Alberto Mamani Quispe | `GERENCIA_GENERAL` | `GLOBAL` (Acceso total) |
| `rrhh@carameloswatts.com` | María Elena Rojas Vaca | `JEFE_RRHH` | `GLOBAL` (Acceso total) |
| `asistente@carameloswatts.com` | Ana Lucía Flores Suárez | `ASISTENTE_RRHH` | `GLOBAL` (Personas, Asignaciones, Catálogos, Reportes) |
| `colaborador@carameloswatts.com` | Jorge Daniel Salvatierra Roca | `COLABORADOR` | `SUCURSAL` (Solo lectura) |

---

## 3. Mapa de Arquitectura (Base de Datos ↔ Código)

| Capa / Módulo | Tablas / Vistas SQL | API Routes (`src/pages/api/`) | Pantallas (`src/pages/`) |
|---|---|---|---|
| **Autenticación & Bloqueo** | `auth.users`, `public.intentos_login`, `public.bitacora` | `auth/login`, `auth/me`, `auth/change-password`, `auth/forgot-password`, `auth/log-event` | `/login`, `/cambiar-password`, `/auth/forgot-password`, `/auth/reset-password` |
| **RBAC & Auditoría** | `public.roles`, `public.usuario_roles`, `public.bitacora` | `admin/usuarios`, `admin/unlock-user`, `admin/bitacora` | `/admin/usuarios`, `/admin/bitacora` |
| **Catálogos 3FN** | `rrhh.unidades_administrativas`, `rrhh.departamentos`, `rrhh.areas`, `rrhh.sucursales`, `rrhh.tipos_cargo`, `rrhh.cargos` | `rrhh/catalogos`, `rrhh/catalogos/[tipo]`, `rrhh/catalogos/[tipo]/[id]` | `/catalogos` |
| **Legajo Personal** | `rrhh.personas` | `rrhh/personas`, `rrhh/personas/[id]` | `/personas`, `/personas/[id]` |
| **Asignaciones Laborales** | `rrhh.asignaciones_laborales` | `rrhh/asignaciones`, `rrhh/asignaciones/[id]` | `/personas/[id]` (Tab Asignaciones) |
| **Compensaciones** | `rrhh.compensaciones` | `rrhh/compensaciones`, `rrhh/compensaciones/[id]` | `/personas/[id]` (Tab Compensaciones) |
| **Vistas & Reportes** | `rrhh.v_personal_activo`, `rrhh.v_resumen_por_sucursal`, `rrhh.v_resumen_por_departamento`, `rrhh.v_historial_laboral_completo` | `rrhh/reportes` | `/`, `/reportes` |

---

## 4. Demostración de Reglas de Base de Datos en la Defensa (INF-312)

El traductor `src/utils/pgErrors.ts` captura los errores nativos de PostgreSQL (`SQLSTATE`) y muestra en pantalla la regla violada exacta:

1. **Integridad Referencial (`ON DELETE RESTRICT`)**: Intentar eliminar una persona con asignaciones (desde `/personas`) o una sucursal/cargo en uso (desde `/catalogos`). PostgreSQL rechaza con `23503`.
2. **Identidad Única (`UNIQUE NULLS NOT DISTINCT`)**: Intentar registrar dos personas con el mismo `tipo_documento_identidad`, `nro_documento` y `ci_complemento` (incluso cuando ambos complementos son `NULL`). PostgreSQL rechaza con `23505` (`personas_identidad_unique`).
3. **Columna Generada (`GENERATED ALWAYS AS ... STORED`)**: `rrhh.personas.nombre_completo` se calcula automáticamente en el motor al insertar o editar nombres/apellidos.
4. **FK Compuesta (`(area_id, departamento_id)`)**: En `/personas/[id]`, el selector de Área filtra según el Departamento elegido para cumplir `asignaciones_area_departamento_fk`.
5. **Índice Único Parcial (`WHERE fecha_fin IS NULL`)**: Una persona puede tener a la vez una asignación `dependiente` y una `freelance` vigentes (ej. Jorge Daniel Salvatierra), pero no dos `dependiente` vigentes (`asignaciones_vigente_uidx`).
6. **Triggers de Vigencia e Inmutabilidad Salarial**:
   - Cerrar una asignación con compensación abierta sin marcar el cierre automático dispara `asignaciones_compensaciones_chk`.
   - Intentar modificar sueldo/moneda/fecha de inicio en una compensación existente dispara `compensaciones_historial_inmutable`.
   - La acción **Anular** ejecuta un borrado lógico (`anulado_en`, `anulado_por`) en lugar de `DELETE`.
7. **Seguridad Multicapa**:
   - Bloqueo escalonado por `(email, ip)` tras 3 intentos fallidos (15 min → 1 hora → permanente), desbloqueable desde `/admin/usuarios`.
   - Toda operación queda auditada en `public.bitacora` en horario UTC 0 (`/admin/bitacora`).
