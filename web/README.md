# Sistema Web RRHH — Caramelos Watts (INF-312 Base de Datos I)

> **Sistema CRUD académico y funcional de Recursos Humanos**  
> *Fábrica de Caramelos y Mermeladas Watts Casal S.R.L. — INF-312 Base de Datos I (UAGRM)*

Aplicación web desarrollada en **Next.js 16 (Pages Router)**, **React 19**, **TypeScript 5**, **Tailwind CSS v4** y **Supabase (PostgreSQL 17)** que implementa el CRUD completo sobre el esquema `rrhh` en **Tercera Forma Normal (3FN)**, integrando la capa de seguridad corporativa de `portal_watts` (login server-side, RBAC en tablas, bloqueo escalonado por `(email, ip)`, bitácora en UTC 0, cambio obligatorio de contraseña temporal y recuperación por OTP).

---

## 1. Prerrequisitos

* **[Node.js](https://nodejs.org/)** v20.x o superior (`npm` incluido).
* **[Docker](https://www.docker.com/)** / Docker Engine en ejecución (requerido para levantar los contenedores locales de Supabase).
* **Supabase CLI `3.2.0`**: ya viene declarado en `devDependencies` de `web/package.json`, por lo que **no necesitás instalarlo de forma global** (todos los scripts `npm run db:*` usan el binario local).

---

## 2. Instalación y Arranque Paso a Paso (Quickstart)

1. **Entrar al directorio `web/` e instalar dependencias:**
   ```bash
   cd web
   npm install
   ```

2. **Iniciar el stack local de Supabase:**
   ```bash
   npm run db:start
   ```
   Este comando lee [`../supabase/config.toml`](../supabase/config.toml), levanta PostgreSQL 17, Auth (GoTrue), PostgREST, Studio y Mailpit en los puertos `5532x`, y aplica automáticamente las 3 migraciones SQL junto con [`../supabase/seed.sql`](../supabase/seed.sql).

   > Si ya tenías la base levantada y querés reiniciarla limpia desde cero, ejecutá:
   > ```bash
   > npm run db:reset
   > ```

3. **Consultar credenciales locales y crear `.env.local`:**
   ```bash
   cp .env.local.example .env.local
   npm run db:status
   ```
   Copiá `API URL`, `anon key` (`PUBLISHABLE_KEY` / `ANON_KEY`) y `service_role key` (`SECRET_KEY` / `SERVICE_ROLE_KEY`) dentro de `web/.env.local`.

4. **(Opcional) Regenerar tipos TypeScript desde PostgreSQL:**
   ```bash
   npm run db:types
   ```
   Genera [`src/types/database.ts`](src/types/database.ts) directamente desde los esquemas `public` y `rrhh` de la base local.

5. **Levantar el servidor de desarrollo de Next.js (puerto `3001`):**
   ```bash
   npm run dev
   ```
   Abrí **[http://127.0.0.1:3001](http://127.0.0.1:3001)** en tu navegador.

---

## 3. Servicios, Puertos Locales y Variables de Entorno

### Puertos configurados (`5532x` para convivir sin colisiones)

| Servicio | Puerto / URL | Propósito |
|---|---|---|
| **Next.js (`web/`)** | `http://127.0.0.1:3001` | Interfaz web y API Routes (`/api/*`) |
| **Supabase API Gateway (Kong)** | `http://127.0.0.1:55321` | Auth, PostgREST y Storage |
| **PostgreSQL 17** | `127.0.0.1:55322` | Motor relacional con esquemas `rrhh` y `public` |
| **Supabase Studio** | `http://127.0.0.1:55323` | Explorador visual de tablas, vistas y SQL |
| **Mailpit (SMTP local)** | `http://127.0.0.1:55324` | Bandeja local para ver códigos OTP de recuperación |

> Los puertos `5532x` y la cookie aislada `sb-rrhh-watts-bd1-auth-token` ([`src/lib/supabase/cookie.ts`](src/lib/supabase/cookie.ts)) permiten ejecutar este proyecto en paralelo con `portal_watts` (`5444x`) e `inventory-manager` (`5432x`/`54331`) sin choques de puertos ni sesiones mezcladas.

### Variables de entorno (`web/.env.local`)

| Variable | Uso | Visibilidad |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | URL del gateway local (`http://127.0.0.1:55321`) | Pública (cliente y servidor) |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Clave pública `anon` para sesiones SSR/Auth | Pública (cliente y servidor) |
| `SUPABASE_SERVICE_ROLE_KEY` | Clave maestra para API Routes sobre esquemas `rrhh` y `public` | **Solo servidor** (nunca en navegador) |

---

## 4. Scripts Disponibles (`web/package.json`)

| Script | Descripción |
|---|---|
| `npm run dev` | Inicia Next.js en modo desarrollo en el puerto `3001` |
| `npm run build` | Compila el bundle de producción (Turbopack) |
| `npm run start` | Inicia el servidor compilado de producción en el puerto `3001` |
| `npm run typecheck` | Ejecuta `tsc --noEmit` en modo estricto |
| `npm run lint` | Ejecuta ESLint (`eslint-config-next`) |
| `npm run db:start` | Inicia los contenedores locales de Supabase |
| `npm run db:stop` | Detiene los contenedores locales de Supabase |
| `npm run db:reset` | Reaplica desde cero todas las migraciones y `seed.sql` |
| `npm run db:status` | Muestra URLs y llaves de la instancia local |
| `npm run db:types` | Autogenera `src/types/database.ts` (`--schema public,rrhh`) |

---

## 5. Estructura de Carpetas

```text
Base_Datos_1_JC_Peinado/
├── supabase/
│   ├── config.toml                                            # Puertos 5532x y exposición de `public` + `rrhh`
│   ├── seed.sql                                               # 30 personas, asignaciones, compensaciones y 4 cuentas RBAC
│   └── migrations/
│       ├── 20261020135934_rrhh_schema_inicial.sql             # 10 tablas RRHH, constraints 3FN y triggers
│       ├── 20261120120000_seguridad_rbac_bitacora_bloqueo.sql # roles, usuario_roles, bitacora, intentos_login
│       └── 20261120120100_rrhh_vistas_reportes.sql            # 4 vistas SQL académicas/operativas
└── web/
    ├── docs/
    │   └── guia-defensa-bd1.md                                # Arquitectura detallada y guion de defensa en vivo
    ├── public/                                                # Logos e ícono corporativo Watts
    └── src/
        ├── proxy.ts                                           # Guardia Next.js 16 (sesión y cambio de clave temporal)
        ├── contexts/AuthContext.tsx                           # Contexto de sesión del cliente
        ├── components/
        │   ├── layout/                                        # AuthLayout, AppLayout, Navbar, navItems
        │   ├── rrhh/                                          # PersonaFormFields (formulario reactivo)
        │   └── ui/                                            # Alert, Badge, Button, Input, Select, HojaFormulario, Modal
        ├── lib/
        │   ├── supabase/                                      # client.ts, server.ts (admin + rrhhAdmin), cookie.ts
        │   ├── bitacora.ts                                    # Registro de auditoría en UTC 0
        │   ├── lockout.ts                                     # Bloqueo escalonado por (email, ip)
        │   ├── catalogosConfig.ts / catalogosRepo.ts          # Repositorio tipado de los 6 catálogos
        │   └── logger.ts                                      # Logger estructurado
        ├── pages/
        │   ├── api/                                           # auth/*, admin/*, rrhh/*
        │   ├── auth/                                          # forgot-password, reset-password
        │   ├── admin/                                         # usuarios, bitacora
        │   ├── personas/                                      # index (directorio), [id] (legajo 3 tabs)
        │   ├── index.tsx, catalogos.tsx, reportes.tsx, login.tsx, cambiar-password.tsx
        ├── types/
        │   ├── database.ts                                    # Tipos autogenerados por Supabase CLI
        │   └── index.ts                                       # Tipos de dominio RRHH y sesión
        └── utils/
            └── pgErrors.ts                                    # Traductor de SQLSTATE y triggers a español
```

---

## 6. Cuentas de Prueba y Matriz de Permisos (RBAC)

Todas las cuentas de prueba definidas en [`../supabase/seed.sql`](../supabase/seed.sql) usan la contraseña **`Password123!`**:

| Correo | Colaborador | Rol (`public.roles`) | Alcance | Permisos asignados |
|---|---|---|---|---|
| `gerencia@carameloswatts.com` | Carlos Alberto Mamani Quispe | `GERENCIA_GENERAL` | `GLOBAL` | Acceso total (`personas:*`, `asignaciones:gestionar`, `compensaciones:*`, `catalogos:gestionar`, `reportes:ver`, `usuarios:gestionar`, `bitacora:consultar`) |
| `rrhh@carameloswatts.com` | María Elena Rojas Vaca | `JEFE_RRHH` | `GLOBAL` | Acceso total (mismos permisos que Gerencia General) |
| `asistente@carameloswatts.com` | Ana Lucía Flores Suárez | `ASISTENTE_RRHH` | `GLOBAL` | `personas:ver`, `personas:gestionar`, `asignaciones:gestionar`, `catalogos:gestionar`, `reportes:ver` |
| `colaborador@carameloswatts.com` | Jorge Daniel Salvatierra Roca | `COLABORADOR` | `SUCURSAL` | Solo lectura: `personas:ver`, `reportes:ver` |

---

## 7. Mapa de Arquitectura (Base de Datos ↔ APIs ↔ Pantallas)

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

## 8. Solución de Problemas Frecuentes (Troubleshooting)

* **Error al correr `npm run db:start` por Docker:** verificá que el daemon de Docker esté corriendo (`docker ps`). Si hay otro proyecto de Supabase ocupando puertos, revisá que no coincidan con `55321–55329`.
* **`/api/auth/me` o `/api/rrhh/*` devuelven error de variables de entorno:** revisá que exista `web/.env.local` con los valores exactos de `npm run db:status`. Si acabás de crear o editar `.env.local`, reiniciá `npm run dev`.
* **Cambios en migraciones o datos corruptos tras pruebas:** corré `npm run db:reset` para reconstruir la BD local desde cero con las 3 migraciones y el `seed.sql`, y luego `npm run db:types` si agregaste columnas o vistas.
* **Cuenta bloqueada por 3 intentos fallidos:** iniciá sesión con `gerencia@carameloswatts.com` o `rrhh@carameloswatts.com`, entrá a `/admin/usuarios` y presioná **Desbloquear**.
* **Probar recuperación de contraseña en local:** solicitá el código en `/auth/forgot-password` y abrí Mailpit en `http://127.0.0.1:55324` para leer el código OTP de 6 dígitos e ingresarlo en `/auth/reset-password`.

---

## 9. Guía Académica y Defensa en Vivo

Para la explicación del diseño de esquemas, flujo de seguridad y pasos exactos para demostrar restricciones, triggers y vistas en la defensa de **INF-312 Base de Datos I**, consultá [`docs/guia-defensa-bd1.md`](docs/guia-defensa-bd1.md).
