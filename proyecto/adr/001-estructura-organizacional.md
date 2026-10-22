# ADR-001: Modelado de la Estructura Organizacional Jerárquica y Desnormalización Intencionada

* **Estado:** Aceptado
* **Fecha:** 2026-09-09
* **Dominio:** Recursos Humanos y Organización — Fábrica de Caramelos Watts Casal S.R.L.
* **Contexto Académico:** INF-312 Base de Datos I (UAGRM)
* **Autor:** Einar Padilla Delgadillo

---

## 1. Contexto del Negocio y Problema

El análisis organizacional y la entrevista con la jefatura de Recursos Humanos establecen que Caramelos Watts opera bajo una jerarquía corporativa de cuatro niveles:

$$\text{Unidad} \longrightarrow \text{Departamento} \longrightarrow \text{Área} \longrightarrow \text{Cargo}$$

Durante el levantamiento de requisitos se identificaron tres realidades fundamentales del dominio:

1. **Profundidad Jerárquica Variable:** No todas las dependencias poseen la misma estructura interna. Mientras que el Departamento Comercial cuenta con áreas intermedias formalmente definidas (*Marketing*, *Ventas*, *E-Commerce*), otros departamentos como Legal, Recursos Humanos, Almacén y Limpieza operan con cargos que responden directamente a la jefatura departamental, sin un área intermedia.
2. **Reestructuración y Dinamismo Organizacional:** La empresa se encuentra en transición estructural (creación proyectada de la Unidad Operativa para planta y manufactura, posibles movimientos de dependencias).
3. **Trazabilidad y Consulta Frecuente por Niveles Superiores:** Los procesos clave de RRHH (cálculo y consolidación de nómina, control de ausencias y reportes gerenciales) requieren agregar información frecuentemente a nivel de Departamento o Unidad, más allá del cargo específico.

---

## 2. Diagrama Arquitectónico Conceptual

Para articular el dominio de RRHH, se define un modelo estructurado en cuatro macro-bloques independientes que convergen en la relación laboral:

```text
[CATÁLOGO DE CARGOS]           [ESTRUCTURA ORG. (Tipada)]           [COLABORADOR]
   (Job Profile)                     (3FN Jerárquica)                  (Person)
   • cargos                     unidades ──► departamentos ──► areas   • personas
         │                                   │             │               │
         │                                   │ (directo)   │ (opcional)    │
         └───────────────────────────────────┼─────────────┼───────────────┘
                                             ▼             ▼
                               [ASIGNACIÓN LABORAL / CONTRATO]
                                 (asignaciones_laborales)
                                 • persona_id
                                 • cargo_id
                                 • departamento_id (obligatorio)
                                 • area_id (opcional / nullable)
                                 • sueldo_acordado
                                 • vigencia (fecha_inicio, fecha_fin)
```

---

## 3. Decisiones Arquitectónicas Fundamentales

### A. Representación de la Estructura Organizacional: Tablas Tipadas vs. Árbol Unificado
Se evaluaron dos patrones para modelar el bloque `[ESTRUCTURA ORG.]`:

1. **Patrón de Árbol Jerárquico Unificado (Adjacency List):**  
   Una sola entidad genérica `unidades_organizacionales` con autorreferencia (`parent_id`) y discriminador de nivel (`tipo: UNIDAD, DEPARTAMENTO, AREA`).  
   * *Descarte:* Aunque ofrece máxima flexibilidad para anidar niveles arbitrarios, complica el control de integridad referencial pura (requiere validaciones complejas o CTE recursivas para asegurar que un área solo pertenezca a un departamento) y oscurece las clases conceptuales explícitas requeridas en la materia.
2. **Patrón de Entidades Tipadas por Nivel (Seleccionado):**  
   Entidades relacionales separadas: `unidades`, `departamentos` y `areas`.  
   * *Justificación:* Cumple a cabalidad con la consigna académica de la materia de modelar formalmente la jerarquía de clases con sus atributos y multiplicidades específicas, garantizando integridad referencial estricta por definición de clave foránea.

### B. Separación entre Identidad y Vínculo Laboral (*Persona* vs. *Asignación Laboral*)
Se desacopla la entidad que representa los datos biológicos y civiles del colaborador (**Persona**) de la entidad que representa su relación contractual y posición en la empresa (**Asignación Laboral**).
* Una persona puede tener múltiples asignaciones a lo largo del tiempo (historial de cargos, promociones, variaciones salariales y cambios de departamento).
* Cada asignación posee un ciclo de vida con vigencia temporal explícita (`fecha_inicio`, `fecha_fin`) y estado operativo (`activo`, `inactivo`, `en_vacaciones`, etc.).

### C. Normalización Estricta entre Unidad y Departamento
La relación entre **Departamento** y **Unidad** se mantiene en Tercera Forma Normal (3FN) estricta:
* Todo departamento pertenece de forma unívoca y obligatoria a una única unidad organizacional.
* No existe variación de profundidad ni multiplicidad en este nivel.

### D. Desnormalización Intencionada en la Asignación Laboral
En la entidad **Asignación Laboral** se decide almacenar explícitamente tanto la referencia al **Departamento** como la referencia al **Área** (esta última con cardinalidad opcional / anulable):
* Si un colaborador desempeña funciones en un departamento estructurado con áreas (ej. *Ventas* dentro de *Comercial*), la asignación registra tanto el departamento como el área correspondiente.
* Si el colaborador desempeña un cargo que depende directamente de la jefatura departamental (ej. *Contador General*, *Asistente Legal*), la asignación registra el departamento y deja el área como nula.

### E. Desacoplamiento entre Puesto Funcional y Ubicación Organizacional (*Job Profile* vs. *Placement*)
Siguiendo los estándares de la industria del software de Recursos Humanos (HCM/HRIS como Workday, SAP SuccessFactors y Odoo HR), se adopta el patrón de **Cargo como Catálogo Genérico de Puestos**:
* **La entidad `cargos` define el rol funcional abstracto:** Especifica qué hace el puesto, su nivel jerárquico (*Directivo*, *Mando Medio*, *Operativo*), bandas salariales de referencia (`salario_minimo`, `salario_maximo`) y tipo de jornada base. El cargo es independiente de la ubicación departamental.
* **La entidad `asignaciones_laborales` contextualiza la posición:** Es la asignación quien sitúa a la persona y su cargo dentro de un departamento/área específico y le asigna el salario contractual acordado.
* **Prevención de la doble desnormalización:** Al no vincular rígidamente el cargo a un departamento en la tabla `cargos`, se evita la redundancia cruzada entre lo que dictaría el cargo y lo que dictaría la asignación.
* **Ventajas operativas:** Evita la explosión combinatoria de cargos idénticos en la base de datos (evita crear *"Auxiliar Contable"*, *"Auxiliar de Almacén"*, *"Auxiliar de RRHH"*, unificándolos en el perfil *"Auxiliar"*) y soporta naturalmente traslados horizontales de personal entre departamentos.

---

## 4. Justificación Teórica y Análisis de Formas Normales (3FN)

### Análisis de la Dependencia Funcional
En un modelo estrictamente normalizado a nivel de entidad de catálogo, se tiene:

$$\text{Área} \longrightarrow \text{Departamento}$$

Al incluir ambos identificadores en la tupla de **Asignación Laboral**, surge teóricamente una dependencia transitiva cuando el área está presente:

$$\text{ID\_Asignación} \longrightarrow \text{Área} \longrightarrow \text{Departamento}$$

### Fundamentos para la Desnormalización Intencionada:

1. **Eliminación de Entidades Fantasma (*Dummy Entities*):**  
   Si se obligara una normalización pura donde la asignación solo apuntara a nivel de *Área*, el sistema obligaría a crear áreas ficticias y redundantes para cada departamento simple (ej. *"Área Legal"* dentro de *"Departamento Legal"*). Esto distorsiona la semántica real del organigrama de Caramelos Watts y añade complejidad artificial al mantenimiento de catálogos.
2. **Semántica de Nulabilidad en la Dependencia:**  
   Cuando un cargo no tiene área intermedia, el atributo de área es nulo. Formalmente, los valores nulos no determinan funcionalmente valores concretos, por lo que la relación directa con el departamento se vuelve la única vía válida de contextualización organizacional.
3. **Eficiencia en Filtrado y Agregación Masiva:**  
   Evita la necesidad de recurrir a operaciones de composición complejas y condicionales (*left joins* con coalescencia de identificadores) en consultas frecuentes de nómina agregadas por departamento.

---

## 5. Garantía de Consistencia e Integridad (Mitigación del Riesgo)

Toda desnormalización introduce el riesgo potencial de anomalías de inconsistencia (por ejemplo, asignar a una persona el *Departamento Legal* pero asociarle el *Área de Marketing*).

Para mitigar este riesgo de forma conceptual y agnóstica al motor:
* **Regla de Validación Jerárquica:** Se establece como invariante del sistema que, siempre que el área no sea nula, el departamento registrado en la asignación debe coincidir exactamente con el departamento al que pertenece dicha área en el catálogo estructural.
* **Mecanismo de Ejecución:** Esta regla será garantizada a nivel del gestor de base de datos mediante restricciones declarativas compuestas o disparadores automáticos de validación previa a la inserción/modificación.

---

## 6. Patrones de Diseño Complementarios Adoptados

1. **Atributo Calculado Persistido para Identidad:**  
   Se adopta la persistencia del nombre completo unificado derivado de los atributos atómicos de nombre y apellidos. Esto optimiza operaciones intensivas de búsqueda textual, ordenamiento alfabético y generación de reportes, delegando la consistencia al gestor de datos.
2. **Aplanamiento de Entidades Secundarias en la Ficha del Empleado:**  
   Para mantener el alcance del proyecto focalizado en el núcleo de Recursos Humanos (organización, contratos y nómina), los datos complementarios de contacto de emergencia y datos bancarios se modelan como atributos directos de la ficha personal bajo cardinalidad simplificada (1:1), evitando la proliferación excesiva de tablas auxiliares sin impacto analítico en las consultas requeridas de la materia.
3. **Estandarización y Cumplimiento Normativo de Identidad (RN-PER-01 / OVT / SIN):**  
   Para dar soporte formal tanto a colaboradores bolivianos como a extranjeros (directorio, consultores o residentes con visa laboral) y cumplir las normativas laborales del Ministerio de Trabajo (OVT) e Impuestos Nacionales (SIN Formulario 608):
   * Se desacopla el identificador nacional mediante `tipo_documento_identidad` (`ci`, `carnet_extranjeria`, `pasaporte`).
   * Se renombra el identificador a `nro_documento varchar(20)` para dar cabida a formatos alfanuméricos de pasaportes y documentos extranjeros.
   * Se conserva `ci_complemento varchar(10)` (nullable) exclusivo para desempates del SEGIP en Bolivia.
   * Se incorpora `ci_expedicion` parametrizado con los 9 departamentos de Bolivia (`SC`, `LP`, `CB`, `OR`, `PT`, `TJ`, `CH`, `BE`, `PD`) y el código oficial `EXT` (*Extranjero*). **Enmienda (2026-10-20):** el atributo es opcional (`NULL`) y no tiene valor por defecto: la expedición ya no es obligatoria en Bolivia y un default (`'SC'`) fabricaría datos falsos.
   * Se agrega `nacionalidad varchar(50)` con valor por defecto `'boliviana'`.
   * La clave alternativa de unicidad se refuerza a nivel compuesto:
     $$\text{UNIQUE NULLS NOT DISTINCT (tipo\_documento\_identidad, nro\_documento, ci\_complemento)}$$

---

## 7. Consecuencias del Diseño

### Ventajas (Pros):
* Refleja con fidelidad el organigrama real de Caramelos Watts sin forzar abstracciones artificiales.
* Permite auditar el historial de movimientos de personal y salarios en el tiempo.
* Simplifica notablemente las consultas de agrupamiento analítico exigidas en la materia (nómina por departamento, ausencias por área, etc.).
* Elimina redundancias al desacoplar el cargo funcional de la ubicación departamental.
* Demuestra en la defensa académica un dominio avanzado del balance entre teoría relacional (3FN) y decisiones de ingeniería pragmáticas de la industria.

### Desventajas y Mitigaciones (Cons):
* Requiere mecanismos explícitos en el motor de base de datos para asegurar que no se violen las jerarquías entre departamento y área (se resolverá en la fase de implementación mediante reglas de integridad / triggers).
* Las consultas simples de empleados requieren filtrar explícitamente por vigencia temporal (`fecha_fin IS NULL` o `estado = 'activo'`) para evitar duplicación de tuplas históricas.
