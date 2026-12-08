# Base de Datos I — Repositorio Personal

Repositorio académico de prácticas, apuntes y proyecto final para la materia **Base de Datos I (INF-312)** de la Universidad Autónoma Gabriel René Moreno (UAGRM).

* **Docente:** Ing. Msc. Juan Carlos Peinado Pereira  
* **Estudiante:** Einar Padilla Delgadillo  
* **Carrera:** Ingeniería Informática / Sistemas — UAGRM  
* **Repositorio GitHub:** [https://github.com/Einarpd26/Base_Datos_1_JC_Peinado](https://github.com/Einarpd26/Base_Datos_1_JC_Peinado)  
* **Aplicación Web Desplegada:** [https://base-datos-1-jc-peinado.vercel.app/login](https://base-datos-1-jc-peinado.vercel.app/login)  

---

## Estructura del Repositorio

```text
.
├── apuntes/                  # Guías de laboratorio y notas técnicas propias
├── planificacion/            # Planes y cronogramas de estudio
├── practicas/                # Ejercicios prácticos de clase
├── proyecto/                 # Proyecto Final: Sistema de RRHH (Caramelos Watts)
│   ├── 00_analisis/          # Relevamiento, entrevistas y organigrama
│   ├── adr/                  # Registros de Decisiones de Arquitectura (ADRs)
│   ├── fase1/                # Modelo DBML, esquema relacional formal y normalización
│   └── fase2/                # Scripts DDL/DML, consultas SQL e informes
├── supabase/                 # Migraciones SQL (esquema rrhh, seguridad RBAC, vistas) y seed.sql
├── web/                      # Aplicación Next.js 16 (CRUD RRHH + Auth/RBAC + Reportes SQL)
├── scripts/                  # Automatización de volcados y sincronización de base de datos
└── inf312-base-de-datos/     # Material oficial del docente (submódulo/remoto independiente)
```

---

## Proyecto Final: Sistema de Gestión de RRHH (Caramelos Watts)

Caso de estudio aplicado a la empresa **Fábrica de Caramelos y Mermeladas Watts Casal S.R.L.**:
Diseño e implementación integral de la base de datos relacional para el departamento de Recursos Humanos, centralizando estructura organizativa nacional, catálogo de puestos, legajo digital, historización de asignaciones laborales y paquete de compensaciones en estricto cumplimiento de la Tercera Forma Normal (3FN).

* **Unidad I — Análisis y Relevamiento:**
  * [Alcance y actores del sistema](./proyecto/00_analisis/alcance_y_actores.md)
  * [Entrevista a la Jefatura de RRHH](./proyecto/00_analisis/entrevistas/entrevista_jefe_rrhh.md)
  * [Organigrama funcional](./proyecto/00_analisis/organigrama.md)
* **Decisiones de Arquitectura (ADRs):**
  * [ADR-001: Modelado Organizacional y Desnormalización Justificada](./proyecto/adr/001-estructura-organizacional.md)
  * [ADR-002: Desacoplamiento de Compensaciones, Sucursales y Modalidades Contractuales](./proyecto/adr/002-desacoplamiento-compensaciones-y-sucursales.md)
  * [ADR-003: Modelado de Turnos, Horarios y Control de Asistencia](./proyecto/adr/003-turnos-y-control-asistencia.md) *(descartado: fuera del dominio del sistema)*
* **Fase 1 — Modelado Conceptual y Lógico Formal:**
  * [Diagrama DBML](./proyecto/fase1/diagrama.dbml) y archivo [diagrama.dbdiagram](./proyecto/fase1/diagrama.dbdiagram) (renderizable en [dbdiagram.io](https://dbdiagram.io/))
  * [Esquema relacional formal](./proyecto/fase1/esquema_relacional.md)
  * [Verificación y justificación de normalización (3FN)](./proyecto/fase1/normalizacion.md)
* **Fase 2 — Implementación Física, Consultas y Aplicación Web:**
  * [Migración 0001 — Esquema inicial RRHH (3FN, constraints y triggers)](./supabase/migrations/20261020135934_rrhh_schema_inicial.sql)
  * [Migración 0002 — Seguridad RBAC, bitácora y bloqueo escalonado](./supabase/migrations/20261120120000_seguridad_rbac_bitacora_bloqueo.sql)
  * [Migración 0003 — Vistas SQL académicas y operativas](./supabase/migrations/20261120120100_rrhh_vistas_reportes.sql)
  * [Datos semilla (30 personas, asignaciones, compensaciones y 4 cuentas RBAC)](./supabase/seed.sql)
  * [Aplicación Web CRUD en Next.js 16 (`web/`)](./web/README.md)
  * [Guía de arquitectura y defensa en vivo (INF-312)](./web/docs/guia-defensa-bd1.md)
  * [Script SQL consolidado (DDL, DML, Consultas y Vistas)](./proyecto/fase2/rrhh.sql)
  * [Informe de consultas y resultados](./proyecto/fase2/informe_consultas.md)

---

## Arranque Rápido (Aplicación Web + Base de Datos Local)

### Prerrequisitos
* [Node.js](https://nodejs.org/) v20.x o superior.
* [Docker](https://www.docker.com/) activo (para levantar PostgreSQL 17 y Supabase local; Supabase CLI `3.2.0` ya está incluido en `web/package.json`).

### Pasos para levantar el sistema en local

```bash
# 1. Instalar dependencias de la aplicación web
cd web
npm install

# 2. Iniciar Supabase local (puertos 5532x; aplica migraciones y seed.sql)
npm run db:start

# 3. Copiar plantilla de variables de entorno y rellenar con la salida de `npm run db:status`
cp .env.local.example .env.local
npm run db:status

# 4. (Opcional) Regenerar tipos TypeScript desde PostgreSQL
npm run db:types

# 5. Iniciar servidor de desarrollo en http://127.0.0.1:3001
npm run dev
```

* **Aplicación Web:** `http://127.0.0.1:3001`
* **Supabase Studio:** `http://127.0.0.1:55323`
* **Mailpit (correos OTP locales):** `http://127.0.0.1:55324`
* **Credenciales demo** (contraseña común `Password123!`): `gerencia@carameloswatts.com`, `rrhh@carameloswatts.com`, `asistente@carameloswatts.com`, `colaborador@carameloswatts.com`.

Para el detalle completo de scripts, variables, solución de problemas y guion de defensa, ver [`web/README.md`](./web/README.md) y [`web/docs/guia-defensa-bd1.md`](./web/docs/guia-defensa-bd1.md).

---

## Documentos y Recursos de Estudio

- [Administración de MySQL, Apache y phpMyAdmin](./apuntes/servicios_mysql_apache.md)
- [Plan de estudio para el primer parcial](./planificacion/primer_parcial.md)

---

## Repositorio del Docente

El directorio `inf312-base-de-datos/` conserva su propio historial Git y remoto original. Se mantiene sin modificaciones locales para permitir actualizaciones directas:

```bash
git -C inf312-base-de-datos pull --ff-only
```

