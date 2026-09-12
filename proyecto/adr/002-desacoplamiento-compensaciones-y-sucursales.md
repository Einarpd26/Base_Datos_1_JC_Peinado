# ADR-002: Desacoplamiento de Compensaciones Salariales, Modelado de Sucursales y Modalidades Contractuales

* **Estado:** Aceptado
* **Fecha:** 2026-09-10
* **Dominio:** Recursos Humanos y Organización — Fábrica de Caramelos Watts Casal S.R.L.
* **Contexto Académico:** INF-312 Base de Datos I (UAGRM)
* **Autor:** Einar Padilla Delgadillo
* **Actualiza y Extiende:** Modifica la modelación del salario pactado en [ADR-001](001-estructura-organizacional.md), extrayendo `sueldo_acordado` hacia la entidad histórica desacoplada `compensaciones` y completando las dimensiones operativas de sede, jornada y presencialidad en `asignaciones_laborales`.
* **Enmienda (2026-09-12):** Se incorpora la Sección 3.H, que añade anulación lógica auditada (`anulado_en`, `anulado_por`) a `compensaciones`, tras detectarse durante la implementación del CRUD administrativo que la operación de borrado ejecutaba un `DELETE` físico, inconsistente con el resto de catálogos del dominio RRHH.

---

## 1. Contexto del Negocio y Problema

En el diseño fundacional plasmado en el [ADR-001](001-estructura-organizacional.md), se integró el atributo `sueldo_acordado` directamente en la entidad `asignaciones_laborales`. No obstante, el análisis de la dinámica laboral en Caramelos Watts y la planificación de módulos futuros revelaron tres limitaciones críticas:

1. **Volatilidad Temporal Divergente (Sueldo vs. Cargo):**  
   Los incrementos salariales (por Decretos Supremos de incremento salarial en Bolivia, méritos individuales o promociones de categoría) ocurren frecuentemente sin que exista un cambio de cargo funcional, departamento, área o sede física. Si el salario reside como atributo de la asignación laboral, cada aumento obliga a finalizar la asignación vigente (`fecha_fin = now()`) y duplicar por completo la tupla organizativa en una nueva fila, generando redundancia artificial y contaminando el historial de promociones y traslados de personal.

2. **Doble Naturaleza de las Sedes Operativas:**  
   Caramelos Watts opera con múltiples sedes físicas (Oficina Central, Planta Industrial 6to Anillo, Agencias Regionales). La ubicación física de trabajo no debe acoplarse rígidamente a la jerarquía departamental (por ejemplo, personal del Departamento Comercial o de Contabilidad puede prestar servicios en la Planta o en Oficina Central indistintamente).

3. **Diversidad de Jornadas y Presencialidad en la Fuerza Laboral:**  
   Conviven colaboradores con dedicación a tiempo completo, medio tiempo (pasantes y personal de apoyo) y modalidades presenciales vs. remotas o híbridas. Vincular estas condiciones al puesto funcional duplicaría innecesariamente los cargos en el catálogo.

4. **Compatibilidad con Módulos Transaccionales Futuros:**  
   El modelo debe proyectarse de manera natural para soportar tres extensiones sin requerir refactorizaciones destructivas de esquema:
   * **Control de Tiempo y Asistencia:** Fichajes vinculados a sedes físicas o rutas móviles según la modalidad contractual.
   * **Gestión de Ausencias y Licencias:** Permisos, bajas y vacaciones por colaborador.
   * **Liquidación de Nómina:** Procesamiento masivo por calendarios (fijos mensuales vs. comisionistas quincenales), integrando haberes fijos pactados con remuneraciones variables (comisiones por ventas).

---

## 2. Diagrama Arquitectónico Conceptual

Se desacoplan los tres ejes del colaborador: su **ubicación física**, su **perfil/asignación funcional** y su **paquete de compensación**:

```text
[CATÁLOGO DE PUESTOS]         [ESTRUCTURA ORG.]          [SEDES FÍSICAS]        [COLABORADOR]
   (Job Profile)              (Jerarquía 3FN)            (Work Location)          (Person)
   • cargos                  unidades ──► deptos ──► areas  • sucursales          • personas
         │                               │        │              │                     │
         └───────────────────────────────┼────────┼──────────────┼─────────────────────┘
                                         ▼        ▼              ▼
                          [ASIGNACIÓN LABORAL / CONTRATO]
                            (asignaciones_laborales)
                            • persona_id
                            • cargo_id
                            • sucursal_id (sede física)
                            • departamento_id
                            • area_id (opcional)
                            • tipo_relacion (dependiente, freelance, etc.)
                            • tipo_jornada (tiempo_completo, medio_tiempo, por_horas)
                            • modalidad_trabajo (presencial, remoto, hibrido)
                            • frecuencia_pago (mensual, quincenal)
                            • vigencia (fecha_inicio, fecha_fin)
                            • estado (activo, inactivo)
                                         │
                                         │ (1:N histórico)
                                         ▼
                             [HISTORIAL DE COMPENSACIONES]
                                     (compensaciones)
                                     • asignacion_laboral_id
                                     • sueldo_base
                                     • moneda (default: 'BOB')
                                     • tipo_pago (fijo, comisionista, mixto)
                                     • vigencia (fecha_inicio, fecha_fin)
                                     • motivo_cambio
                                     • anulado_en / anulado_por (anulación lógica)
```

---

## 3. Decisiones Arquitectónicas Fundamentales

### A. Desacoplamiento entre Asignación Organizacional y Compensación Económica
Siguiendo los patrones de los sistemas HCM de clase mundial (*Workday Base Pay Plans*, *SAP SuccessFactors CompInfo*, *Odoo HR Contract*):
* **`asignaciones_laborales` modela el *Placement*:** Responde a *qué hace* el colaborador, *para quién* (departamento/área), *dónde* físicamente (sucursal) y bajo qué *régimen contractual*.
* **`compensaciones` modela el *Compensation Package*:** Responde a *cuánto percibe*, en qué *moneda*, bajo qué *tipo de remuneración* y durante qué *lapso de tiempo*.

### B. Encapsulamiento de la Compensación en la Asignación y no en la Persona
La tabla `compensaciones` apunta foráneamente a `asignacion_laboral_id` y no a `persona_id`:
* **Principio de Realidad Contractual:** La remuneración no se le abona a un individuo por su existencia biológica, sino como contraprestación a un vínculo laboral específico y a las responsabilidades de una asignación funcional determinada.
* **Trazabilidad ante Recontrataciones:** Si un colaborador finaliza su relación laboral y es recontratado posteriormente en otro puesto, el ciclo económico de su asignación previa queda completamente cerrado e intacto, permitiendo que la nueva asignación inicie su propia línea de compensaciones sin colisión de históricos.

### C. Responsabilidad de la Periodicidad vs. Modalidad de Remuneración
Se delimita la pertenencia de los atributos según su función operativa en el motor de nómina:
* **Frecuencia de Pago (`asignaciones_laborales.frecuencia_pago`):**  
  Modela el grupo de liquidación o calendario de corte operativo (*Pay Group* en el estándar enterprise). En Caramelos Watts clasifica al personal en corte **mensual** (personal administrativo/operativo fijo) o corte **quincenal** (preventistas y fuerza comercial con anticipos y comisiones intermedias). No varía ante aumentos de sueldo.
* **Tipo de Pago (`compensaciones.tipo_pago`):**  
  Modela la fórmula y naturaleza matemática del haber: `fijo` (ingreso 100% predecible), `comisionista` (remuneración atada al volumen transaccional) o `mixto` (básico asegurado más comisiones). Reside en compensaciones porque una renegociación del tipo de remuneración altera la semántica del `sueldo_base`.

### D. Delimitación entre Remuneración Fija Contractual y Remuneración Variable (Comisiones)
* En la entidad `compensaciones` **únicamente se almacena el `sueldo_base`** acordado.
* Las comisiones por ventas en dinero **no residen en las tablas maestras de recursos humanos**. Son variables transaccionales de periodicidad dinámica generadas por el desempeño en ventas, por lo que serán calculadas y consolidadas recién en la boleta de pago o liquidación dentro del futuro módulo de Nómina (`liquidaciones` / `conceptos_salariales`).

### E. Modelado Autónomo de Sedes Físicas (`sucursales`) y Principio YAGNI
Se introduce la entidad `sucursales` para representar las sedes corporativas, plantas y centros de distribución:
* **Independencia Jerárquica:** No se subordina a departamentos ni áreas; una sucursal es un contenedor físico transversal.
* **Aplicación de YAGNI (*You Aren't Gonna Need It*):** Para la fase actual, la entidad almacena estrictamente atributos postales y administrativos (`nombre`, `ciudad`, `direccion`, `activo`) con restricción de unicidad en `(ciudad, nombre)`. Se descarta temporalmente la inclusión de atributos de geolocalización o radios de geocerca (*geofencing*), preservando la simplicidad del esquema hasta que el desarrollo del cliente móvil de marcación biométrica justifique formalmente su extensión.

### F. Previsión Multimoneda de Costo Cero
Se incorpora la columna `moneda varchar(3) NOT NULL DEFAULT 'BOB'` en `compensaciones`:
* No impone ninguna sobrecarga lógica ni de conversión cambiaria en la etapa actual (todos los contratos operan en Bolivianos).
* Garantiza la extensibilidad del modelo sin migraciones destructivas ni rotura de interfaces en caso de incorporar a futuro contratistas externos o consultorías pactadas en divisas extranjeras (USD).

### G. Modelado de Carga Horaria (`tipo_jornada`) y Presencialidad (`modalidad_trabajo`) en la Asignación
Se integran las dimensiones de jornada laboral y presencialidad dentro de `asignaciones_laborales`:
* **Atributo Contractual (*Placement*), no del Cargo (*Job Profile*):**  
  El cargo representa el perfil funcional abstracto (*ej. "Auxiliar de Ventas"*). Asignar la carga horaria o la presencialidad en `cargos` obligaría a duplicar innecesariamente los puestos en el catálogo (*"Auxiliar de Ventas Full-time"*, *"Auxiliar de Ventas Part-time"*, *"Auxiliar de Ventas Remoto"*), degradando la normalización y complicando la reportería de puestos.
* **Carga Horaria (`tipo_jornada`):**  
  Distingue entre `tiempo_completo` (jornada ordinaria de 40 a 48 hrs semanales según normativa), `medio_tiempo` (20 a 24 hrs semanales, típico de pasantías o turnos reducidos) y `por_horas` (esquemas de consultoría o apoyo temporal).
* **Modalidad de Asistencia (`modalidad_trabajo`):**  
  Modela la presencialidad: `presencial` (oficina central o planta industrial), `remoto` e `hibrido`. Esto prepara la base para las reglas de validación en el futuro módulo de Control de Asistencia (discriminando qué colaboradores deben registrar marcaciones físicas en biométricos vs. aplicativos móviles).

### H. Anulación Lógica de Registros de Compensación Erróneos (Soft Delete Auditado)

Durante la implementación del CRUD administrativo de `compensaciones` se detectó que el endpoint de eliminación ejecutaba un `DELETE` físico sobre la tabla, en contraste con el resto de los catálogos del dominio RRHH (`departamentos`, `cargos`, `sucursales`, `tipos_cargo`, `unidades_administrativas`), que ya aplican baja lógica mediante el atributo `activo`. Se decidió corregir esta inconsistencia introduciendo dos columnas nuevas, `anulado_en timestamptz NULL` y `anulado_por uuid NULL`, en lugar de reutilizar `fecha_fin` o el patrón booleano `activo`.

* **Distinción entre Vigencia (Hecho de Negocio) y Anulación (Corrección de Datos):**  
  `fecha_fin` responde a la pregunta *"¿cuándo dejó de pagarse este paquete de compensación?"* — es un hecho salarial real, consumido por el futuro motor de Nómina. `anulado_en`/`anulado_por` responden a una pregunta distinta: *"¿este registro debería haber existido?"*. Colapsar ambos conceptos en un mismo atributo obligaría a mentir en el historial: cerrar la vigencia de un registro cargado por error simularía que el colaborador efectivamente percibió ese sueldo hasta una fecha determinada, cuando en realidad el evento salarial nunca ocurrió.
* **Precedente en Sistemas HCM de Clase Mundial:**  
  Ningún ERP de recursos humanos maduro expone un `DELETE` físico sobre registros de compensación al usuario final, precisamente porque estos datos son insumo de auditorías laborales y cálculos retroactivos de nómina:
  * **SAP HCM (Infotype 0008 — Basic Pay):** distingue explícitamente entre operación *Change* (alta de un registro nuevo con delimitación automática del anterior — equivalente a nuestro `fecha_fin`) y operación *Correction* (edición de un registro existente sin generar una nueva línea de tiempo, reservada para errores de carga). Los registros que deben desaparecer de la vista de negocio se marcan con un indicador de borrado lógico interno, nunca se eliminan físicamente, dado su impacto en el cálculo retroactivo de nómina (*retro-payroll*).
  * **SAP SuccessFactors Employee Central:** replica el mismo principio sobre objetos *time-sliced* (MDF): "insertar" y "corregir" son acciones distintas en la propia interfaz, y toda modificación queda registrada en el *Data Change Audit Trail*, incluso las correcciones.
  * **Workday:** no permite borrar un evento de compensación; el usuario ejecuta un *Cancel* sobre el *business process*, que marca el evento como `Rescinded` y lo conserva visible en el historial de auditoría.
* **Auditoría de Responsable (`anulado_por`):**  
  Se incorpora la trazabilidad de quién ejecutó la anulación, siguiendo el mismo principio que motiva el *Data Change Audit Trail* de SuccessFactors. Sin este dato, una anulación queda indistinguible de un error del sistema ante una auditoría laboral real.
* **Ausencia de Llave Foránea Física hacia `usuarios` (Consistencia con Aislamiento de Esquemas):**  
  `anulado_por` almacena el `id` (uuid) del usuario autenticado que ejecutó la anulación, pero **no** se declara como llave foránea física hacia `inventory_manager.usuarios`, dado que dicha tabla reside en un esquema distinto (`inventory_manager`) al de este dominio (`rrhh`). Esto replica el patrón ya establecido en `personas.usuario_id`, que vincula una persona a su cuenta de sistema mediante una columna `uuid` validada a nivel de aplicación, sin cruzar la frontera de esquemas con una restricción de integridad referencial física. La validación de que el `uuid` corresponde a un usuario real ocurre en la capa de servicio (API), no en la base de datos.
* **Ajuste al Índice Único Parcial de Vigencia:**  
  Como consecuencia directa de esta decisión, el índice único parcial descrito en la Sección 5.1 debe incorporar la condición `anulado_en IS NULL` en su predicado. De lo contrario, un registro anulado que conserve `fecha_fin IS NULL` seguiría siendo contado como "la compensación vigente" de la asignación laboral, bloqueando indefinidamente la creación de un registro de reemplazo.

---

## 4. Justificación Teórica y Análisis de Formas Normales

### Problema de Anomalía en el Modelo Previo
En el modelo previo, la asignación laboral contenía:

$$\text{ID\_Asignacion} \longrightarrow (\text{Persona}, \text{Cargo}, \text{Departamento}, \text{Sucursal}, \text{SueldoAcordado})$$

Si bien la tupla se encontraba en 3FN estricta respecto a sus dependencias funcionales inmediatas, el acoplamiento de atributos con diferentes tasas de mutación generaba una **anomalía de actualización**:
* Modificar el salario de un empleado con 5 años de antigüedad en el mismo puesto obligaba a duplicar toda la información funcional (Cargo, Departamento, Área, Sucursal) en una nueva tupla histórica, inflando la tabla de asignaciones con registros redundantes de ubicación.

### Descomposición Relacional Adoptada
Al desacoplar la relación en:

$$\text{AsignacionLaboral}(\underline{\text{ID}}, \text{Persona}, \text{Cargo}, \text{Sucursal}, \text{Depto}, \text{Area}, \text{TipoRelacion}, \text{TipoJornada}, \text{ModalidadTrabajo}, \text{FrecuenciaPago}, \text{Fechas})$$
$$\text{Compensacion}(\underline{\text{ID}}, \text{AsignacionID}, \text{SueldoBase}, \text{Moneda}, \text{TipoPago}, \text{Fechas})$$

1. **Aislamiento de la Frecuencia de Mutación:** Las promociones y traslados (baja frecuencia) se auditan en `asignaciones_laborales`; las revisiones y ajustes salariales (alta frecuencia periódica) se auditan en `compensaciones`.
2. **Preservación de la 3FN:** Cada tabla depende estricta y únicamente de su clave primaria autoincremental sin transitividades ocultas.

---

## 5. Garantía de Consistencia e Integridad

1. **Unicidad de Vigencia en Compensaciones:**  
   Para una asignación laboral dada, a lo sumo un registro de compensación **no anulado** puede tener `fecha_fin IS NULL` (compensación activa en curso). Esto se garantiza mediante un índice único parcial que excluye los registros anulados lógicamente (ver Sección 3.H):
   $$\text{UNIQUE}(\text{asignacion\_laboral\_id}) \quad \text{WHERE} \quad (\text{fecha\_fin IS NULL} \land \text{anulado\_en IS NULL})$$

2. **Invariante de Fechas de Vigencia:**  
   La `fecha_inicio` de una compensación debe estar contenida dentro del período de vigencia de la asignación laboral a la que pertenece:
   $$\text{asignaciones\_laborales.fecha\_inicio} \le \text{compensaciones.fecha\_inicio}$$

3. **Integridad de Sede:**  
   Toda asignación laboral debe estar asociada obligatoriamente a una sucursal activa al momento de la contratación.

4. **Consistencia de la Anulación Lógica:**  
   `anulado_por` solo tiene sentido en presencia de `anulado_en`, y viceversa: un registro no puede tener responsable de anulación sin fecha de anulación, ni fecha de anulación sin responsable identificado. Se garantiza mediante una restricción de verificación:
   $$(\text{anulado\_en IS NULL}) \iff (\text{anulado\_por IS NULL})$$

---

## 6. Consecuencias del Diseño

### Ventajas (Pros):
* **Independencia Operativa:** Permite ejecutar aumentos salariales masivos (ej. aplicación de Decretos Supremos de incremento salarial) mediante inserciones directas en `compensaciones` sin tocar las estructuras organizativas ni duplicar historiales de cargo.
* **Preparación Directa para Nómina:** El motor de liquidación puede consultar directamente el último sueldo base vigente de cada asignación activa sin filtros complejos sobre la tabla de cargos o traslados.
* **Sedes Físicas Claramente Delimitadas:** Permite la futura agregación de reportes de headcount y costos laborales por sede geográfica (`sucursales`), esencial para la gestión de Caramelos Watts en Santa Cruz y el resto del país.
* **Flexibilidad Contractual sin Inflación de Catálogos:** Permite contratar colaboradores bajo diferentes jornadas (full-time, part-time) y modalidades de presencialidad sobre un mismo cargo funcional sin redundancia.
* **Alineación con Estándares Internacionales:** El diseño replica las mejores prácticas de la arquitectura de datos de Workday y SAP SuccessFactors, fortaleciendo el rigor de la defensa académica en INF-312.

### Desventajas y Mitigaciones (Cons):
* **Costo de Composición (JOIN adicional):** Obtener el sueldo actual de un colaborador junto con su ficha laboral requiere un JOIN entre `asignaciones_laborales` y `compensaciones`.  
  *Mitigación:* Se resuelve de manera natural mediante vistas relacionales optimizadas (ej. `v_empleados_activos_resumen`) e índices compuestos en `(asignacion_laboral_id, fecha_fin)`.
