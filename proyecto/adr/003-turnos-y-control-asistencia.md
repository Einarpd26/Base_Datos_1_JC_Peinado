# ADR-003: Modelado de Turnos, Horarios y Control de Asistencia

* **Estado:** Descartado (fuera del dominio del sistema)
* **Fecha:** 2026-09-10
* **Dominio:** Tiempo y Asistencia (*Time & Attendance*) — Fábrica de Caramelos Watts Casal S.R.L.
* **Contexto Académico:** INF-312 Base de Datos I (UAGRM)
* **Autor:** Einar Padilla Delgadillo
* **Extiende:** [ADR-001](001-estructura-organizacional.md) y [ADR-002](002-desacoplamiento-compensaciones-y-sucursales.md).
* **Enmienda (2026-10-20):** Tras consultar con el docente, el control de turnos y asistencia **sale del dominio** del sistema. Este ADR se conserva solo como registro histórico del análisis: sus entidades (`turnos`, `marcaciones`, `cargos.turno_id`) **no se implementan** y ninguna migración las incluye.

---

## 1. Contexto del Negocio y Problema

En la Fábrica de Caramelos Watts Casal S.R.L., el registro de asistencia se gestiona actualmente mediante dos canales desconectados y planillas manuales de Excel:
1. **Personal administrativo y de planta:** Marca presencia física en un reloj biométrico en sus respectivas sedes (Oficina Central y Planta Industrial 6to Anillo).
2. **Fuerza comercial y distribución:** Marca entrada a ruta y finalización de jornada desde una aplicación móvil en calle.
3. **Cálculo de penalidades y bonos:** Las tardanzas, horas extra y faltas se computan manualmente a fin de mes. Esto genera fricción para evaluar la regla de negocio **`RN-ASI-03`**, la cual exige **cero faltas injustificadas** en el período para hacer acreedor al colaborador del **bono de cumplimiento**.

El modelo de datos requiere formalizar la capa de **Tiempo y Asistencia (*Time & Attendance*)** con alta fidelidad transaccional, trazabilidad inmutable y capacidad de alimentar de forma directa al futuro motor de nómina.

---

## 2. Diagrama Arquitectónico Conceptual

```text
[CATÁLOGO DE CARGOS]                 [CATÁLOGO DE TURNOS]
     (cargos)                             (turnos)
  • id                                 • id
  • nombre                             • nombre (ej. "Administrativo L-V", "Planta L-S")
  • turno_id ────────────────────────► • hora_entrada
                                       • hora_salida
                                       • tolerancia_minutos
                                       • aplica_sabado
                                       • hora_entrada_sabado
                                       • hora_salida_sabado
                                       • activo
                                            │
                                            │ (Referencia de tolerancia y horario esperado)
                                            ▼
[COLABORADOR]                      [BITÁCORA DE ASISTENCIA]
  (personas)                             (marcaciones)
  • id                                 • id
  • nombre                             • persona_id
       │                               • fecha_hora (timestamp exacto)
       │                               • tipo_marcacion ('entrada', 'salida')
       │                               • origen ('biometrico', 'app_movil')
       │                               • sucursal_id [NULL] (si origen = 'biometrico')
       │                               • latitud / longitud [NULL] (si origen = 'app_movil')
       │                               • observacion [NULL]
       └──────────────────────────────►• created_at (inmutable)
                                            │
                                            ▼
                           [CONSOLIDADO / EVALUACIÓN DIARIA]
                             (v_asistencias_diarias / timesheet)
                             • persona_id, fecha
                             • hora_entrada_real, hora_salida_real
                             • minutos_atraso
                             • estado ('puntual', 'atraso', 'falta', 'justificado')
```

---

## 3. Decisiones Arquitectónicas Fundamentales

### A. Catálogo de Turnos Abstractos (*Shift Profiles*)
Se define la entidad `turnos` como plantilla reutilizable e independiente:
* **Desacoplamiento Horario:** El horario no se define como cadenas de texto sueltas en cada empleado. Se parametriza con horas formales de inicio y fin (`time`), tolerancia en minutos (`smallint`) y contemplación de jornada sabatina reducida.
* **Tolerancia Paramétrica:** El atributo `tolerancia_minutos` (ej. 10 o 15 minutos) permite calcular de manera determinista si un fichaje constituye atraso computable o puntualidad con margen de gracia.

### B. Vinculación del Turno al Cargo (*Job Profile Default*)
Conforme al relevamiento operativo de Caramelos Watts:
* Los horarios están estandarizados por **puesto funcional** (el personal administrativo comparte jornada de oficina; el personal operativo de planta comparte jornada industrial; la fuerza de ventas no tiene marcación de oficina sino cumplimiento de ruta).
* Por tanto, la clave foránea `cargos.turno_id` establece el horario estándar predeterminado para todos los colaboradores asignados a dicho perfil, simplificando la administración para el equipo de RRHH.
* Se prevé que cargos especiales (fuerza de ventas externa) tengan `turno_id IS NULL` o un turno de control por ruta flexible.

### C. Inmutabilidad del Registro de Marcaciones (*Append-Only Log*)
La entidad `marcaciones` adopta el patrón de **Bitácora de Eventos de Solo Inserción**:
* Cada evento de marcación (fichaje) es atómico e **inmutable**. No se permiten operaciones de `UPDATE` sobre la fecha/hora registrada por el hardware o dispositivo móvil.
* Si ocurre un error de hardware o marcación olvidada, se audita mediante justificaciones o regularizaciones posteriores, manteniendo la fidelidad del dato original.

### D. Soporte Dual de Origen de Fichaje (*Polymorphic Context*)
Para dar soporte a la dualidad operativa de la empresa:
* **Fichaje Físico en Sede (`origen = 'biometrico'`):** Exige foráneamente la `sucursal_id` donde se encuentra instalado el dispositivo biométrico físico.
* **Fichaje Móvil en Ruta (`origen = 'app_movil'`):** Almacena coordenadas geográficas (`latitud`, `longitud`) y/o referencia de ruta comercial para fiscalizadores y vendedores.

### E. Estrategia de Evaluación Diaria (*Timesheet Engine*)
Para procesar la asistencia de los 70 colaboradores:
* Se descartan procesos batch nocturnos pesados y se adopta una **estrategia relacional declarativa**: una vista relacional optimizada (`v_asistencias_diarias`) que consolida la primera marcación de entrada y la última de salida del día por colaborador.
* La vista contrasta los horarios reales contra el turno del cargo para emitir el cómputo de `minutos_atraso` y calificar el día (`puntual`, `atraso`, `falta_injustificada`, `licencia_aprobada`).
* **Conexión con Nómina:** La regla de negocio `RN-ASI-03` consulta directamente esta consolidación para validar si el empleado cuenta con 0 faltas injustificadas en el mes y habilitar el **bono de cumplimiento**.

---

## 4. Justificación Teórica y Normalización (3FN)

* **Entidad `turnos` en 3FN:** Sus atributos dependen exclusivamente del identificador del turno, sin dependencias transitivas.
* **Entidad `marcaciones` en 3FN:** La marcación depende de su clave primaria (`id`). No almacena el cargo ni el horario del colaborador en ese momento (evitando redundancias); esa información se deriva formalmente en tiempo de consulta mediante la relación con `personas` $\rightarrow$ `asignaciones_laborales` $\rightarrow$ `cargos` $\rightarrow$ `turnos`.

---

## 5. Garantía de Integridad y Rendimiento

1. **Índice Compuesto de Búsqueda Temporal:**
   $$\text{CREATE INDEX ON rrhh.marcaciones (persona_id, fecha_hora DESC);}$$
   Optimiza la obtención inmediata del último fichaje y la agregación diaria.
2. **Restricción de Integridad de Origen:**
   Trigger o check que garantice que marcaciones con `origen = 'biometrico'` posean `sucursal_id IS NOT NULL`.

---

## 6. Consecuencias del Diseño

### Ventajas (Pros):
* **Auditabilidad Total:** El log append-only previene adulteraciones en la asistencia.
* **Fuerza de Ventas Integrada:** Resuelve la problemática histórica de Watts de unificar el reloj de planta con los reportes móviles de los promotores de ruta.
* **Automatización del Bono de Cumplimiento:** Elimina la revisión manual en Excel de planillas de asistencia para pagar comisiones e incentivos.

### Desventajas y Mitigaciones (Cons):
* **Volumen Transaccional Creciente:** Las tablas append-only crecen rápidamente (aprox. 140 a 280 filas diarias para 70 colaboradores).  
  *Mitigación:* Con 70 empleados se generan ~70.000 registros por año, un volumen trivial para PostgreSQL que opera de manera instantánea con índices B-tree sobre `(persona_id, fecha_hora)`.
