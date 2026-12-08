# Informe de Consultas y Vistas — RRHH Caramelos Watts

* **Materia:** INF-312 Base de Datos I — UAGRM
* **Docente:** Ing. Msc. Juan Carlos Peinado Pereira
* **Estudiante:** Einar Padilla Delgadillo
* **Caso de Estudio:** Fábrica de Caramelos y Mermeladas Watts Casal S.R.L.
* **Repositorio GitHub:** [https://github.com/Einarpd26/Base_Datos_1_JC_Peinado](https://github.com/Einarpd26/Base_Datos_1_JC_Peinado)
* **Aplicación Web Desplegada:** [https://base-datos-1-jc-peinado.vercel.app/login](https://base-datos-1-jc-peinado.vercel.app/login) (Next.js en Vercel + Supabase Cloud PostgreSQL 17)
* **Motor y Script Validado:** PostgreSQL 17 · [`rrhh.sql`](./rrhh.sql) (ejecutado de inicio a fin con `ON_ERROR_STOP=1` sobre una base de datos limpia, sin errores).

---

## Consultas SQL Requeridas (15)

### Consulta 1 — Nómina activa completa con jerarquía organizacional y sueldo vigente
* **Conceptos:** `INNER JOIN` multi-tabla, `LEFT JOIN` para relaciones opcionales (`areas`, `compensaciones`), `COALESCE`, `ORDER BY`.
* **Resultado (26 filas):**

```text
 id |          nombre_completo           | nro_documento |           cargo           | unidad_administrativa |      departamento       |           area            |           sucursal           | tipo_relacion | sueldo_base | moneda 
----+------------------------------------+---------------+---------------------------+-----------------------+-------------------------+---------------------------+------------------------------+---------------+-------------+--------
 21 | Javier Marcelo Aguilera Claure     | 5345678       | Chofer Repartidor         | Unidad Operativa      | Almacén y Logística     | Distribución              | Regional Cochabamba          | dependiente   |     4600.00 | BOB
 15 | Héctor Hugo Antelo Moreno          | 3678901       | Chofer Repartidor         | Unidad Operativa      | Almacén y Logística     | Distribución              | Almacén El Alto              | dependiente   |     5400.00 | BOB
 16 | Lucía Fernanda Barba Saucedo       | 9123456       | Auxiliar Contable         | Unidad Administrativa | Contabilidad y Finanzas | Cuentas por Pagar         | Oficina Central              | dependiente   |     3200.00 | BOB
 14 | Gabriela Noemí Camacho Roca        | 8234567       | Ejecutivo de Ventas       | Unidad Comercial      | Ventas                  | E-Commerce                | Oficina Central              | dependiente   |     3200.00 | BOB
 18 | Rosa Elvira Choque Condori         | 4234567       | Operario de Producción    | Unidad Operativa      | Producción              | Envasado                  | Planta Industrial 6to Anillo | dependiente   |     3800.00 | BOB
  3 | José Luis Cuéllar Parada           | 6234567       | Contador                  | Unidad Administrativa | Contabilidad y Finanzas | Cuentas por Pagar         | Oficina Central              | dependiente   |     9000.00 | BOB
  4 | Ana Lucía Flores Suárez            | 7345678       | Analista de RRHH          | Unidad Administrativa | Recursos Humanos        | Reclutamiento y Selección | Oficina Central              | dependiente   |     7500.00 | BOB
  5 | Luis Fernando Gutiérrez Añez       | 3456789       | Supervisor de Planta      | Unidad Operativa      | Producción              | Mezclado y Cocción        | Planta Industrial 6to Anillo | dependiente   |     8800.00 | BOB
  8 | Verónica Beatriz Justiniano Chávez | 5678901       | Analista de Calidad       | Unidad Operativa      | Control de Calidad      | Sin área                  | Planta Industrial 6to Anillo | dependiente   |     6800.00 | BOB
  1 | Carlos Alberto Mamani Quispe       | 4521873       | Gerente General           | Unidad Administrativa | Gerencia General        | Sin área                  | Oficina Central              | dependiente   |    18000.00 | BOB
 17 | Óscar Iván Mendoza Peña            | 6012345       | Operario de Producción    | Unidad Operativa      | Producción              | Envasado                  | Planta Industrial 6to Anillo | dependiente   |     3900.00 | BOB
  6 | Patricia Rocío Montaño Egüez       | 4567890       | Encargado de Almacén      | Unidad Operativa      | Almacén y Logística     | Distribución              | Almacén El Alto              | dependiente   |     7800.00 | BOB
 12 | Sandra Milenka Ortiz Cabrera       | 7012345       | Ejecutivo de Ventas       | Unidad Comercial      | Ventas                  | Ventas Retail             | Oficina Central              | dependiente   |     3000.00 | BOB
 13 | Fernando Javier Paz Zambrana       | 5901234       | Vendedor Mayorista        | Unidad Comercial      | Ventas                  | Ventas Mayoristas         | Regional Cochabamba          | dependiente   |     2200.00 | BOB
 10 | Daniela Alejandra Pinto Soliz      | 9012345       | Community Manager         | Unidad Comercial      | Marketing               | Marca y Publicidad        | Oficina Central              | dependiente   |     5200.00 | BOB
 28 | Juan Carlos Quispe Huamán          | E1234567      | Analista de Calidad       | Unidad Operativa      | Control de Calidad      | Sin área                  | Planta Industrial 6to Anillo | dependiente   |     6900.00 | BOB
 30 | Camila Andrea Restrepo Gil         | AT123456      | Community Manager         | Unidad Comercial      | Marketing               | Marca y Publicidad        | Oficina Central              | freelance     |     2800.00 | BOB
 29 | Valentina Sofía Ríos               | E7654321      | Ejecutivo de Ventas       | Unidad Comercial      | Ventas                  | Ventas Retail             | Regional La Paz              | dependiente   |     3100.00 | BOB
 20 | Karen Tatiana Roca Leigue          | 9234567       | Analista de RRHH          | Unidad Administrativa | Recursos Humanos        | Nómina                    | Oficina Central              | dependiente   |     6900.00 | BOB
  2 | María Elena Rojas Vaca             | 5123456       | Jefe de Departamento      | Unidad Administrativa | Recursos Humanos        | Sin área                  | Oficina Central              | dependiente   |    11500.00 | BOB
  7 | Jorge Daniel Salvatierra Roca      | 8123456       | Desarrollador de Software | Unidad Administrativa | Sistemas                | Sin área                  | Oficina Central              | dependiente   |    11000.00 | BOB
  7 | Jorge Daniel Salvatierra Roca      | 8123456       | Desarrollador de Software | Unidad Administrativa | Sistemas                | Sin área                  | Oficina Central              | freelance     |     2000.00 | BOB
 19 | Pablo Andrés Suárez Vaca           | 8345678       | Operario de Producción    | Unidad Operativa      | Producción              | Mezclado y Cocción        | Planta Industrial 6to Anillo | dependiente   |     3600.00 | BOB
  9 | Miguel Ángel Terrazas Ribera       | 6789012       | Jefe de Departamento      | Unidad Comercial      | Ventas                  | Sin área                  | Oficina Central              | dependiente   |    13500.00 | BOB
 23 | Diego Armando Vaca Díez            | 9456789       | Desarrollador de Software | Unidad Administrativa | Sistemas                | Sin área                  | Oficina Central              | pasantia      |     1500.00 | BOB
 11 | Roberto Carlos Vargas Limpias      | 4890123       | Vendedor Mayorista        | Unidad Comercial      | Ventas                  | Ventas Mayoristas         | Regional Cochabamba          | dependiente   |     2500.00 | BOB
(26 rows)
```

---

### Consulta 2 — Colaboradores con documento extranjero o CI con complemento SEGIP
* **Conceptos:** Filtro compuesto con `IN`, `IS NOT NULL` y `OR`.
* **Resultado (6 filas):**

```text
 id |       nombre_completo        | tipo_documento_identidad | nro_documento | ci_complemento | ci_expedicion | nacionalidad 
----+------------------------------+--------------------------+---------------+----------------+---------------+--------------
 28 | Juan Carlos Quispe Huamán    | carnet_extranjeria       | E1234567      |                |               | peruana
 29 | Valentina Sofía Ríos         | carnet_extranjeria       | E7654321      |                |               | argentina
  3 | José Luis Cuéllar Parada     | ci                       | 6234567       | 1A             | SC            | boliviana
  9 | Miguel Ángel Terrazas Ribera | ci                       | 6789012       | 2B             | SC            | boliviana
 23 | Diego Armando Vaca Díez      | ci                       | 9456789       | 3C             | SC            | boliviana
 30 | Camila Andrea Restrepo Gil   | pasaporte                | AT123456      |                |               | colombiana
(6 rows)
```

---

### Consulta 3 — Personas sin asignación laboral vigente (candidatos / ex-colaboradores)
* **Conceptos:** Anti-join con `NOT EXISTS` y subconsulta correlacionada de conteo histórico.
* **Resultado (5 filas):**

```text
 id |       nombre_completo        | nro_documento |      email_personal      | asignaciones_historicas 
----+------------------------------+---------------+--------------------------+-------------------------
 27 | Wilson Ramiro Apaza Ticona   | 5456789       |                          |                       1
 26 | Silvia Carolina Eguez Parada | 7567890       | silvia.eguez@example.com |                       1
 22 | Natalia Andrea Lara Dorado   | 9345678       | natalia.lara@example.com |                       0
 25 | Andrés Felipe Mercado Ruiz   | 6456789       |                          |                       1
 24 | Julia Mabel Quiroga Arias    | 3890123       |                          |                       1
(5 rows)
```

---

### Consulta 4 — Dotación y masa salarial por sucursal
* **Conceptos:** `LEFT JOIN`, `COUNT(DISTINCT ...)`, `SUM`, `AVG`, `GROUP BY`.
* **Resultado (5 filas):**

```text
           sucursal           |   ciudad   | personas_unicas | asignaciones_vigentes | masa_salarial_bob | sueldo_promedio_bob 
------------------------------+------------+-----------------+-----------------------+-------------------+---------------------
 Oficina Central              | Santa Cruz |              13 |                    14 |          98300.00 |             7021.43
 Planta Industrial 6to Anillo | Santa Cruz |               6 |                     6 |          33800.00 |             5633.33
 Almacén El Alto              | El Alto    |               2 |                     2 |          13200.00 |             6600.00
 Regional Cochabamba          | Cochabamba |               3 |                     3 |           9300.00 |             3100.00
 Regional La Paz              | La Paz     |               1 |                     1 |           3100.00 |             3100.00
(5 rows)
```

---

### Consulta 5 — Estadísticas salariales por unidad administrativa y departamento
* **Conceptos:** Agregación multi-nivel con `MIN`, `AVG`, `MAX`, `SUM` y `GROUP BY`.
* **Resultado (9 filas):**

```text
 unidad_administrativa |      departamento       | colaboradores_activos | sueldo_minimo | sueldo_promedio | sueldo_maximo | masa_salarial 
-----------------------+-------------------------+-----------------------+---------------+-----------------+---------------+---------------
 Unidad Administrativa | Recursos Humanos        |                     3 |       6900.00 |         8633.33 |      11500.00 |      25900.00
 Unidad Administrativa | Gerencia General        |                     1 |      18000.00 |        18000.00 |      18000.00 |      18000.00
 Unidad Administrativa | Sistemas                |                     3 |       1500.00 |         4833.33 |      11000.00 |      14500.00
 Unidad Administrativa | Contabilidad y Finanzas |                     2 |       3200.00 |         6100.00 |       9000.00 |      12200.00
 Unidad Comercial      | Ventas                  |                     6 |       2200.00 |         4583.33 |      13500.00 |      27500.00
 Unidad Comercial      | Marketing               |                     2 |       2800.00 |         4000.00 |       5200.00 |       8000.00
 Unidad Operativa      | Producción              |                     4 |       3600.00 |         5025.00 |       8800.00 |      20100.00
 Unidad Operativa      | Almacén y Logística     |                     3 |       4600.00 |         5933.33 |       7800.00 |      17800.00
 Unidad Operativa      | Control de Calidad      |                     2 |       6800.00 |         6850.00 |       6900.00 |      13700.00
(9 rows)
```

---

### Consulta 6 — Departamentos con más de 2 asignaciones laborales vigentes
* **Conceptos:** Filtrado sobre grupos agregados con `HAVING COUNT(...) > 2`.
* **Resultado (5 filas):**

```text
    departamento     | total_asignaciones_vigentes 
---------------------+-----------------------------
 Ventas              |                           6
 Producción          |                           4
 Almacén y Logística |                           3
 Recursos Humanos    |                           3
 Sistemas            |                           3
(5 rows)
```

---

### Consulta 7 — Top 5 de colaboradores con mayor sueldo base vigente
* **Conceptos:** `ORDER BY ... DESC` y `LIMIT 5`.
* **Resultado (5 filas):**

```text
        nombre_completo        |           cargo           |      departamento       |    sucursal     | sueldo_base | moneda 
-------------------------------+---------------------------+-------------------------+-----------------+-------------+--------
 Carlos Alberto Mamani Quispe  | Gerente General           | Gerencia General        | Oficina Central |    18000.00 | BOB
 Miguel Ángel Terrazas Ribera  | Jefe de Departamento      | Ventas                  | Oficina Central |    13500.00 | BOB
 María Elena Rojas Vaca        | Jefe de Departamento      | Recursos Humanos        | Oficina Central |    11500.00 | BOB
 Jorge Daniel Salvatierra Roca | Desarrollador de Software | Sistemas                | Oficina Central |    11000.00 | BOB
 José Luis Cuéllar Parada      | Contador                  | Contabilidad y Finanzas | Oficina Central |     9000.00 | BOB
(5 rows)
```

---

### Consulta 8 — Trazabilidad laboral y evolución salarial de un colaborador ascendido
* **Conceptos:** Seguimiento histórico 1:N (`personas -> asignaciones_laborales -> compensaciones`) para `CI 6789012`.
* **Resultado (3 filas):**

```text
       nombre_completo        |        cargo         | departamento | inicio_asignacion | fin_asignacion | motivo_fin |            nota_fin            | sueldo_base | inicio_sueldo | fin_sueldo |         motivo_cambio          
------------------------------+----------------------+--------------+-------------------+----------------+------------+--------------------------------+-------------+---------------+------------+--------------------------------
 Miguel Ángel Terrazas Ribera | Ejecutivo de Ventas  | Ventas       | 2015-03-02        | 2019-09-30     | otro       | Ascenso a Jefe de Departamento |     4200.00 | 2015-03-02    | 2019-09-30 | Ingreso inicial
 Miguel Ángel Terrazas Ribera | Jefe de Departamento | Ventas       | 2019-10-01        |                |            |                                |    12500.00 | 2019-10-01    | 2024-12-31 | Ascenso a Jefe de Departamento
 Miguel Ángel Terrazas Ribera | Jefe de Departamento | Ventas       | 2019-10-01        |                |            |                                |    13500.00 | 2025-01-01    |            | Incremento salarial 2025
(3 rows)
```

---

### Consulta 9 — Colaboradores con más de una asignación laboral vigente simultánea
* **Conceptos:** `STRING_AGG`, `GROUP BY`, `HAVING COUNT(al.id) > 1` (demuestra el índice único parcial por `tipo_relacion`).
* **Resultado (1 fila):**

```text
 id |        nombre_completo        | nro_documento | cantidad_vinculos_vigentes |                                detalle_vinculos                                
----+-------------------------------+---------------+----------------------------+--------------------------------------------------------------------------------
  7 | Jorge Daniel Salvatierra Roca | 8123456       |                          2 | Desarrollador de Software (dependiente), Desarrollador de Software (freelance)
(1 row)
```

---

### Consulta 10 — Colaboradores activos en modalidad remota o híbrida
* **Conceptos:** Filtrado categórico con `IN` sobre dominios restringidos con `CHECK`.
* **Resultado (6 filas):**

```text
        nombre_completo        |           cargo           |   departamento   | modalidad_trabajo | tipo_relacion |  tipo_jornada   
-------------------------------+---------------------------+------------------+-------------------+---------------+-----------------
 Ana Lucía Flores Suárez       | Analista de RRHH          | Recursos Humanos | hibrido           | dependiente   | tiempo_completo
 Daniela Alejandra Pinto Soliz | Community Manager         | Marketing        | hibrido           | dependiente   | tiempo_completo
 Gabriela Noemí Camacho Roca   | Ejecutivo de Ventas       | Ventas           | remoto            | dependiente   | tiempo_completo
 Camila Andrea Restrepo Gil    | Community Manager         | Marketing        | remoto            | freelance     | por_horas
 Jorge Daniel Salvatierra Roca | Desarrollador de Software | Sistemas         | remoto            | dependiente   | tiempo_completo
 Jorge Daniel Salvatierra Roca | Desarrollador de Software | Sistemas         | remoto            | freelance     | por_horas
(6 rows)
```

---

### Consulta 11 — Asignaciones con incrementos salariales registrados en su historial
* **Conceptos:** Agregación sobre tramos no anulados (`WHERE anulado_en IS NULL`), `HAVING COUNT > 1`, cálculo porcentual seguro con `NULLIF`.
* **Resultado (10 filas):**

```text
       nombre_completo        |         cargo          | tipo_relacion | total_tramos | sueldo_inicial | sueldo_actual_o_final | porcentaje_incremento 
------------------------------+------------------------+---------------+--------------+----------------+-----------------------+-----------------------
 Julia Mabel Quiroga Arias    | Contador               | dependiente   |            2 |        3500.00 |               9800.00 |                180.00
 Carlos Alberto Mamani Quispe | Gerente General        | dependiente   |            2 |       15000.00 |              18000.00 |                 20.00
 Luis Fernando Gutiérrez Añez | Supervisor de Planta   | dependiente   |            2 |        7500.00 |               8800.00 |                 17.33
 Héctor Hugo Antelo Moreno    | Chofer Repartidor      | dependiente   |            2 |        4800.00 |               5400.00 |                 12.50
 Rosa Elvira Choque Condori   | Operario de Producción | dependiente   |            2 |        3400.00 |               3800.00 |                 11.76
 Óscar Iván Mendoza Peña      | Operario de Producción | dependiente   |            2 |        3500.00 |               3900.00 |                 11.43
 Ana Lucía Flores Suárez      | Analista de RRHH       | dependiente   |            2 |        6800.00 |               7500.00 |                 10.29
 Silvia Carolina Eguez Parada | Auxiliar Contable      | dependiente   |            2 |        3000.00 |               3300.00 |                 10.00
 María Elena Rojas Vaca       | Jefe de Departamento   | dependiente   |            2 |       10500.00 |              11500.00 |                  9.52
 Miguel Ángel Terrazas Ribera | Jefe de Departamento   | dependiente   |            2 |       12500.00 |              13500.00 |                  8.00
(10 rows)
```

---

### Consulta 12 — Auditoría de compensaciones anuladas lógicamente
* **Conceptos:** Auditoría de borrado lógico (`anulado_en IS NOT NULL`), subconsulta con `IN` y clasificación con `CASE`.
* **Resultado (2 filas):**

```text
 compensacion_id |       nombre_completo        | nro_documento |        cargo        | sueldo_base | tipo_pago | fecha_inicio |              motivo_cambio              |       anulado_en       | estado_registro 
-----------------+------------------------------+---------------+---------------------+-------------+-----------+--------------+-----------------------------------------+------------------------+-----------------
               4 | Sandra Milenka Ortiz Cabrera | 7012345       | Ejecutivo de Ventas |     3000.00 | mixto     | 2023-05-02   | Ingreso inicial                         |                        | VIGENTE
              42 | Sandra Milenka Ortiz Cabrera | 7012345       | Ejecutivo de Ventas |    30000.00 | mixto     | 2023-05-02   | Carga errónea: monto con un cero de más | 2023-05-03 14:15:00+00 | ANULADA
(2 rows)
```

---

### Consulta 13 — Asignaciones históricas cerradas con motivo y antigüedad
* **Conceptos:** Cálculo de intervalos temporales con `AGE(fecha_fin, fecha_inicio)` y `COALESCE`.
* **Resultado (5 filas):**

```text
       nombre_completo        |         cargo          |           sucursal           |   tipo_relacion   | fecha_inicio | fecha_fin  |  motivo_fin  |            nota_fin            |       antiguedad        
------------------------------+------------------------+------------------------------+-------------------+--------------+------------+--------------+--------------------------------+-------------------------
 Julia Mabel Quiroga Arias    | Contador               | Oficina Central              | dependiente       | 2005-02-01   | 2026-06-30 | jubilacion   | —                              | 21 years 4 mons 29 days
 Silvia Carolina Eguez Parada | Auxiliar Contable      | Oficina Central              | dependiente       | 2022-09-01   | 2026-03-31 | renuncia     | —                              | 3 years 6 mons 30 days
 Wilson Ramiro Apaza Ticona   | Operario de Producción | Planta Industrial 6to Anillo | contrato_servicio | 2025-01-06   | 2025-12-31 | fin_contrato | —                              | 11 mons 25 days
 Andrés Felipe Mercado Ruiz   | Vendedor Mayorista     | Regional La Paz              | dependiente       | 2021-02-01   | 2024-08-31 | despido      | —                              | 3 years 6 mons 30 days
 Miguel Ángel Terrazas Ribera | Ejecutivo de Ventas    | Oficina Central              | dependiente       | 2015-03-02   | 2019-09-30 | otro         | Ascenso a Jefe de Departamento | 4 years 6 mons 28 days
(5 rows)
```

---

### Consulta 14 — Colaboradores activos con sueldo superior al promedio de su departamento
* **Conceptos:** Common Table Expressions (`WITH nomina_vigente`, `promedios_depto`) y comparación contra promedio por grupo.
* **Resultado (8 filas):**

```text
        nombre_completo        |           cargo           |      departamento       | sueldo_base | promedio_departamento | diferencia_sobre_promedio 
-------------------------------+---------------------------+-------------------------+-------------+-----------------------+---------------------------
 Miguel Ángel Terrazas Ribera  | Jefe de Departamento      | Ventas                  |    13500.00 |               4583.33 |                   8916.67
 Jorge Daniel Salvatierra Roca | Desarrollador de Software | Sistemas                |    11000.00 |               4833.33 |                   6166.67
 Luis Fernando Gutiérrez Añez  | Supervisor de Planta      | Producción              |     8800.00 |               5025.00 |                   3775.00
 José Luis Cuéllar Parada      | Contador                  | Contabilidad y Finanzas |     9000.00 |               6100.00 |                   2900.00
 María Elena Rojas Vaca        | Jefe de Departamento      | Recursos Humanos        |    11500.00 |               8633.33 |                   2866.67
 Patricia Rocío Montaño Egüez  | Encargado de Almacén      | Almacén y Logística     |     7800.00 |               5933.33 |                   1866.67
 Daniela Alejandra Pinto Soliz | Community Manager         | Marketing               |     5200.00 |               4000.00 |                   1200.00
 Juan Carlos Quispe Huamán     | Analista de Calidad       | Control de Calidad      |     6900.00 |               6850.00 |                     50.00
(8 rows)
```

---

### Consulta 15 — Auditoría de legajos incompletos (cuenta bancaria o contacto de emergencia)
* **Conceptos:** Expresiones condicionales `CASE WHEN` y detección de valores `NULL`.
* **Resultado (19 filas):**

```text
          nombre_completo           | nro_documento |      departamento       |     estado_bancario     |   contacto_emergencia   
------------------------------------+---------------+-------------------------+-------------------------+-------------------------
 Javier Marcelo Aguilera Claure     | 5345678       | Almacén y Logística     | Pendiente               | Pendiente
 Héctor Hugo Antelo Moreno          | 3678901       | Almacén y Logística     | Pendiente               | Marta Moreno - 71234593
 Lucía Fernanda Barba Saucedo       | 9123456       | Contabilidad y Finanzas | BNB (ahorro)            | Pendiente
 Gabriela Noemí Camacho Roca        | 8234567       | Ventas                  | Banco Ganadero (ahorro) | Pendiente
 José Luis Cuéllar Parada           | 6234567       | Contabilidad y Finanzas | Banco Ganadero (ahorro) | Pendiente
 Verónica Beatriz Justiniano Chávez | 5678901       | Control de Calidad      | Pendiente               | Pendiente
 Óscar Iván Mendoza Peña            | 6012345       | Producción              | Pendiente               | Pendiente
 Patricia Rocío Montaño Egüez       | 4567890       | Almacén y Logística     | Pendiente               | Pendiente
 Fernando Javier Paz Zambrana       | 5901234       | Ventas                  | Pendiente               | Pendiente
 Daniela Alejandra Pinto Soliz      | 9012345       | Marketing               | Pendiente               | Pendiente
 Juan Carlos Quispe Huamán          | E1234567      | Control de Calidad      | BNB (ahorro)            | Pendiente
 Camila Andrea Restrepo Gil         | AT123456      | Marketing               | Pendiente               | Pendiente
 Valentina Sofía Ríos               | E7654321      | Ventas                  | Pendiente               | Pendiente
 Karen Tatiana Roca Leigue          | 9234567       | Recursos Humanos        | BNB (ahorro)            | Pendiente
 Jorge Daniel Salvatierra Roca      | 8123456       | Sistemas                | BNB (ahorro)            | Pendiente
 Jorge Daniel Salvatierra Roca      | 8123456       | Sistemas                | BNB (ahorro)            | Pendiente
 Pablo Andrés Suárez Vaca           | 8345678       | Producción              | Pendiente               | Pendiente
 Diego Armando Vaca Díez            | 9456789       | Sistemas                | Pendiente               | Pendiente
 Roberto Carlos Vargas Limpias      | 4890123       | Ventas                  | Banco Unión (ahorro)    | Pendiente
(19 rows)
```

---

## Verificación de Vistas SQL (4)

1. **`rrhh.v_resumen_por_sucursal` (5 filas):**

```text
 sucursal_id |           sucursal           |   ciudad   | activo | total_personas | total_asignaciones_vigentes | masa_salarial_vigente | sueldo_promedio 
-------------+------------------------------+------------+--------+----------------+-----------------------------+-----------------------+-----------------
           1 | Oficina Central              | Santa Cruz | t      |             13 |                          14 |              98300.00 |         7021.43
           2 | Planta Industrial 6to Anillo | Santa Cruz | t      |              6 |                           6 |              33800.00 |         5633.33
           4 | Regional Cochabamba          | Cochabamba | t      |              3 |                           3 |               9300.00 |         3100.00
           5 | Almacén El Alto              | El Alto    | t      |              2 |                           2 |              13200.00 |         6600.00
           3 | Regional La Paz              | La Paz     | t      |              1 |                           1 |               3100.00 |         3100.00
(5 rows)
```

2. **`rrhh.v_resumen_por_departamento` (9 filas):**

```text
 departamento_id | unidad_administrativa |      departamento       | activo | total_personas | total_asignaciones_vigentes | masa_salarial_vigente | sueldo_minimo | sueldo_maximo 
-----------------+-----------------------+-------------------------+--------+----------------+-----------------------------+-----------------------+---------------+---------------
               2 | Unidad Administrativa | Contabilidad y Finanzas | t      |              2 |                           2 |              12200.00 |       3200.00 |       9000.00
               4 | Unidad Administrativa | Gerencia General        | t      |              1 |                           1 |              18000.00 |      18000.00 |      18000.00
               3 | Unidad Administrativa | Recursos Humanos        | t      |              3 |                           3 |              25900.00 |       6900.00 |      11500.00
               1 | Unidad Administrativa | Sistemas                | t      |              2 |                           3 |              14500.00 |       1500.00 |      11000.00
               8 | Unidad Comercial      | Marketing               | t      |              2 |                           2 |               8000.00 |       2800.00 |       5200.00
               9 | Unidad Comercial      | Ventas                  | t      |              6 |                           6 |              27500.00 |       2200.00 |      13500.00
               6 | Unidad Operativa      | Almacén y Logística     | t      |              3 |                           3 |              17800.00 |       4600.00 |       7800.00
               5 | Unidad Operativa      | Control de Calidad      | t      |              2 |                           2 |              13700.00 |       6800.00 |       6900.00
               7 | Unidad Operativa      | Producción              | t      |              4 |                           4 |              20100.00 |       3600.00 |       8800.00
(9 rows)
```

3. **`rrhh.v_personal_activo`:** `26` registros vigentes.
4. **`rrhh.v_historial_laboral_completo`:** `31` asignaciones históricas totales (26 vigentes + 5 cerradas).
