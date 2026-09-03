# Esquema Relacional — Caso Caramelos Watts

> Requerimiento 2 (Mapeo Objeto-Relacional) · Proyecto Final INF-312 Base de Datos I
> Notación: `TABLA(atributo {PK}, atributo {FK→TABLA_REFERENCIADA}, ...)`
> Derivado de [`watts.dbml`](./watts.dbml), fiel al esquema real de producción de `portal_watts`.

---

## Módulo 1 — Organización y Territorio

### SUCURSALES

```
SUCURSALES(id {PK}, nombre_sucursal, descripcion, created_at, updated_at)
```

- **PK:** `id`
- **FK:** —
- **Restricciones:** `nombre_sucursal` NOT NULL · `descripcion` NOT NULL · `created_at`/`updated_at` DEFAULT `now()`

### USUARIOS

```
USUARIOS(id {PK, FK→AUTH.USERS}, nombre_completo, rol, sucursal_id {FK→SUCURSALES}, fecha_incorporacion, fecha_baja, created_at, updated_at)
```

- **PK:** `id` (uuid)
- **FK:** `id → AUTH.USERS.id` (ON DELETE CASCADE) · `sucursal_id → SUCURSALES.id`
- **Restricciones:** `nombre_completo` NOT NULL · `rol` NOT NULL, dominio ∈ {sistemas, gerencia_comercial, fiscalizador, supervisor, vendedor} · `fecha_incorporacion` NOT NULL
- **Nota:** `AUTH.USERS` es tabla externa de Supabase Auth, fuera del alcance académico — pendiente de resolver antes de escribir el DDL standalone de Fase 2 (ver `watts.dbml`).

### ZONAS

```
ZONAS(id {PK}, codigo_zona, zona, descripcion_zona, canal_venta, id_sucursal {FK→SUCURSALES}, created_at, updated_at)
```

- **PK:** `id`
- **FK:** `id_sucursal → SUCURSALES.id`
- **Restricciones:** `codigo_zona` NOT NULL · `zona` NOT NULL · UNIQUE(`codigo_zona`, `id_sucursal`)

### RUTAS

```
RUTAS(id {PK}, codigo_ruta, ruta, descripcion_ruta, dias_ruta, localizacion, id_zona {FK→ZONAS}, created_at, updated_at)
```

- **PK:** `id`
- **FK:** `id_zona → ZONAS.id`
- **Restricciones:** `codigo_ruta` NOT NULL · `ruta` NOT NULL · UNIQUE(`codigo_ruta`, `id_zona`)

### SUPERVISOR_ZONAS

```
SUPERVISOR_ZONAS(id {PK}, id_supervisor {FK→USUARIOS}, id_zona {FK→ZONAS}, created_at)
```

- **PK:** `id`
- **FK:** `id_supervisor → USUARIOS.id` (CASCADE) · `id_zona → ZONAS.id` (CASCADE)
- **Restricciones:** UNIQUE(`id_supervisor`, `id_zona`)

---

## Módulo 2 — Asignación y Planificación

### SUPERVISOR_VENDEDORES

```
SUPERVISOR_VENDEDORES(id {PK}, id_supervisor {FK→USUARIOS}, id_vendedor {FK→USUARIOS}, created_at)
```

- **PK:** `id`
- **FK:** `id_supervisor → USUARIOS.id` (CASCADE) · `id_vendedor → USUARIOS.id` (CASCADE)
- **Restricciones:** UNIQUE(`id_supervisor`, `id_vendedor`)

### VENDEDOR_SLOTS

```
VENDEDOR_SLOTS(id {PK}, nombre, orden, id_supervisor {FK→USUARIOS}, id_vendedor {FK→USUARIOS}, created_at, updated_at)
```

- **PK:** `id`
- **FK:** `id_supervisor → USUARIOS.id` (CASCADE) · `id_vendedor → USUARIOS.id` (CASCADE)
- **Restricciones:** `orden` NOT NULL

### PLANIFICACION_RUTAS

```
PLANIFICACION_RUTAS(id {PK}, id_vendedor_slot {FK→VENDEDOR_SLOTS}, id_ruta {FK→RUTAS}, frecuencia_visita, created_at, updated_at)
```

- **PK:** `id`
- **FK:** `id_vendedor_slot → VENDEDOR_SLOTS.id` (CASCADE) · `id_ruta → RUTAS.id` (CASCADE)
- **Restricciones:** `frecuencia_visita` NOT NULL, dominio ∈ {semanal, impar, par, eventual} · UNIQUE(`id_vendedor_slot`, `id_ruta`)

---

## Módulo 3 — Comercial y Ventas

### CLIENTES

```
CLIENTES(id {PK}, codigo_cliente, nombre_completo, direccion, referencia, rubro, nombre_comercial, nit, telefono, latitud, longitud, habilitado, id_ruta {FK→RUTAS}, created_at, updated_at)
```

- **PK:** `id`
- **FK:** `id_ruta → RUTAS.id`
- **Restricciones:** `codigo_cliente`/`nombre_completo`/`direccion`/`rubro` NOT NULL · `habilitado` NOT NULL, dominio ∈ {HABILITADO, NO HABILITADO} · `id_ruta` NOT NULL · UNIQUE(`codigo_cliente`, `id_ruta`)

### EMPLEADOS

```
EMPLEADOS(id {PK}, id_dual_point, id_erp, nombre, usuario, perfil, id_sucursal {FK→SUCURSALES}, created_at, updated_at)
```

- **PK:** `id`
- **FK:** `id_sucursal → SUCURSALES.id`
- **Restricciones:** `id_dual_point`/`id_erp`/`nombre`/`usuario`/`perfil` NOT NULL · `id_sucursal` NOT NULL

### PRODUCTOS

```
PRODUCTOS(id {PK}, codigo_interno, nombre, um, grupo, subgrupo, estado_producto, factor_conversion, id_sucursal {FK→SUCURSALES}, created_at, updated_at)
```

- **PK:** `id`
- **FK:** `id_sucursal → SUCURSALES.id`
- **Restricciones:** `codigo_interno`/`nombre`/`um`/`grupo`/`subgrupo` NOT NULL · `estado_producto` NOT NULL, dominio ∈ {Habilitado, No Habilitado} · `factor_conversion` NOT NULL · UNIQUE(`codigo_interno`, `id_sucursal`)

### VENTAS

```
VENTAS(id {PK}, ntr_pedido, ntr_venta, fecha_pedido, fecha_venta, id_sucursal {FK→SUCURSALES}, id_preventista {FK→EMPLEADOS}, id_distribuidor {FK→EMPLEADOS}, id_cliente {FK→CLIENTES}, id_producto {FK→PRODUCTOS}, cant_producto, precio_u, importe_bruto, descuento, importe_total_producto, estado, created_at, updated_at)
```

- **PK:** `id`
- **FK:** `id_sucursal → SUCURSALES.id` · `id_preventista → EMPLEADOS.id` · `id_distribuidor → EMPLEADOS.id` · `id_cliente → CLIENTES.id` · `id_producto → PRODUCTOS.id`
- **Restricciones:** `ntr_pedido`/`ntr_venta`/`fecha_pedido`/`fecha_venta` NOT NULL · `cant_producto`/`precio_u` NOT NULL · `estado` NOT NULL, dominio ∈ {Vigente, Anulado} · UNIQUE(`ntr_venta`, `id_producto`, `id_sucursal`)

---

## Resumen de dominios (equivalen a los `Enum` del DBML / `CHECK IN (...)` del SQL)

| Dominio | Valores |
|---|---|
| `rol` (USUARIOS.rol) | sistemas, gerencia_comercial, fiscalizador, supervisor, vendedor |
| `frecuencia_visita` (PLANIFICACION_RUTAS) | semanal, impar, par, eventual |
| `habilitado` (CLIENTES) | HABILITADO, NO HABILITADO |
| `estado_producto` (PRODUCTOS) | Habilitado, No Habilitado |
| `estado` (VENTAS) | Vigente, Anulado |
