# Plan de estudio para el primer parcial

## Contexto y carga semanal

- Duración estimada: 6 semanas.
- Dedicación objetivo: 5 horas semanales.
- Dedicación mínima en una semana difícil: 3 horas.
- Alcance: unidades I y II.
- Objetivo: comprender los conceptos y aplicarlos en casos, no memorizar definiciones aisladas.

## Distribución semanal

| Sesión | Duración | Actividad |
|---|---:|---|
| Sesión 1 | 60 min | Lectura activa y notas propias |
| Sesión 2 | 60 min | Ejercicios breves sin consultar respuestas |
| Sesión 3 | 180 min | Práctica profunda, corrección y repaso |

Las sesiones cortas pueden realizarse durante la semana. La sesión profunda debe reservarse para el día con menor carga laboral.

Cada sesión de 60 minutos se divide así:

1. 10 minutos: recuperación de memoria sin apuntes.
2. 35 minutos: aprendizaje o resolución de ejercicios.
3. 15 minutos: corrección y registro de errores.

## Semana 1 — Fundamentos

**Objetivos**

- Diferenciar dato, información, metadato, base de datos y SGBD.
- Comprender minimundo, esquema, instancia y catálogo.
- Explicar problemas del procesamiento basado en archivos.

**Material**

- `../inf312-base-de-datos/unidad1/README.md`: secciones 1.1 a 1.4.
- `../inf312-base-de-datos/unidad1/teoria/apuntes.md`: definiciones y ejercicio comparativo.
- `../inf312-base-de-datos/unidad1/practica/enunciados.md`: ejercicios 1 a 3.

**Evidencia semanal**

- Glosario escrito con palabras propias.
- Comparación entre archivos y SGBD aplicada a un negocio real.

## Semana 2 — Arquitectura y administración de un SGBD

**Objetivos**

- Explicar los niveles externo, conceptual e interno de ANSI/SPARC.
- Diferenciar independencia lógica y física.
- Reconocer actores, responsabilidades, DDL, DML y DCL.

**Material**

- `../inf312-base-de-datos/unidad1/README.md`: secciones 1.5 a 1.9.
- `../inf312-base-de-datos/unidad1/teoria/apuntes.md`: ejercicios 2 y 3.
- `../inf312-base-de-datos/unidad1/practica/enunciados.md`: ejercicios 4 a 7.

**Evidencia semanal**

- Diagrama propio de la arquitectura ANSI/SPARC.
- Resolución escrita del desafío integrador sin copiar el ejemplo.

## Semana 3 — Primera simulación y corrección

**Objetivos**

- Resolver la evaluación de la Unidad I con límite de tiempo.
- Detectar lagunas conceptuales y corregirlas.
- Comenzar clases, objetos y atributos UML.

**Material**

- `../inf312-base-de-datos/unidad1/evaluacion.md`.
- `../inf312-base-de-datos/unidad2/README.md`: secciones 2.1 y 2.2.

**Evidencia semanal**

- Simulación de 60 minutos.
- Lista de errores clasificados: concepto, aplicación o explicación.
- Modelo de tres clases de un dominio sencillo.

## Semana 4 — Relaciones y multiplicidades

**Objetivos**

- Modelar asociaciones `1:1`, `1:N` y `N:M`.
- Interpretar multiplicidades en ambos extremos.
- Diferenciar asociación, agregación y composición.
- Comprender generalización y herencia.

**Material**

- `../inf312-base-de-datos/unidad2/README.md`: sección 2.3.
- `../inf312-base-de-datos/unidad2/teoria/apuntes.md`: ejercicios resueltos.
- `../inf312-base-de-datos/unidad2/practica/enunciados.md`: ejercicios 1 a 6.

**Evidencia semanal**

- Diagrama UML del sistema de veterinaria.
- Justificación escrita de cada multiplicidad.

> Si el parcial se confirma para esta semana, reducir el alcance al contenido indicado por el docente y realizar la simulación de la semana 6 durante el último bloque disponible.

## Semana 5 — Mapeo al modelo relacional

**Objetivos**

- Convertir clases en tablas.
- Mapear asociaciones `1:N` y `N:M` mediante claves foráneas y tablas intermedias.
- Comparar estrategias para mapear herencia.
- Diferenciar el modelo conceptual del modelo físico.

**Material**

- `../inf312-base-de-datos/unidad2/README.md`: secciones 2.4 a 2.6.
- `../inf312-base-de-datos/unidad2/practica/enunciados.md`: ejercicios 7 y 8.
- `../inf312-base-de-datos/unidad2/practica/01_herencia_mapeo.sql` como referencia posterior al intento propio.

**Evidencia semanal**

- Diagrama UML convertido a esquema relacional con PK y FK.
- Explicación de por qué cada FK está ubicada en esa tabla.

## Semana 6 — Integración y simulación final

**Objetivos**

- Integrar las unidades I y II en un caso nuevo.
- Practicar bajo límite de tiempo.
- Reforzar únicamente los errores detectados.

**Material**

- `../inf312-base-de-datos/unidad2/evaluacion.md`.
- Preguntas frecuentes de `../inf312-base-de-datos/unidad1/teoria/apuntes.md` y `../inf312-base-de-datos/unidad2/teoria/apuntes.md`.

**Evidencia semanal**

- Simulación completa de 90 minutos sin materiales.
- Corrección usando las rúbricas de ambas unidades.
- Segunda resolución de todas las respuestas incorrectas.

## Regla para semanas difíciles

Si solo existen tres horas disponibles:

1. Una hora para recuperar y explicar conceptos sin apuntes.
2. Una hora para resolver el ejercicio más importante de la semana.
3. Una hora para corregir errores y preparar la semana siguiente.

No se debe compensar una semana perdida con una sesión excesiva. Se retoma desde el objetivo pendiente de mayor impacto.

## Criterio de preparación para el parcial

La preparación es suficiente cuando se puede:

- Explicar conceptos sin repetir literalmente los apuntes.
- Resolver al menos el 80 % de ambas evaluaciones.
- Crear un diagrama nuevo con multiplicidades coherentes.
- Convertir relaciones `1:N` y `N:M` al modelo relacional.
- Justificar las decisiones del modelo con reglas de negocio.

## Registro mínimo de progreso

Al finalizar cada semana, registrar:

```text
Horas realizadas:
Objetivo alcanzado:
Error más importante:
Cómo se corrigió:
Pendiente para la próxima semana:
```
