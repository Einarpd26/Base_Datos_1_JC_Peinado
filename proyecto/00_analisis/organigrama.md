# Organigrama — Caramelos Watts

Fuente: [`evidencias/ORGANIGRAMA ACTUALIZADO Watt's 2026.pdf`](evidencias/ORGANIGRAMA%20ACTUALIZADO%20Watt%C2%B4s%202026.pdf)
(aportado por el usuario; se conserva como respaldo original de esta transcripción).
Cubre la parte **administrativa y comercial**. La parte de **producción/planta**
no está documentada en este PDF — es un vacío conocido, pendiente de solicitar
o cubrir en la entrevista.

> Contexto relevante: la empresa está en pleno proceso de **reestructuración**
> organizacional y por eso necesita el software de gestión — el organigrama
> puede seguir cambiando. Esto es una señal de diseño: el modelo debe permitir
> **historizar** cambios de cargo/departamento/área de una persona en el tiempo,
> no solo guardar el estado actual (ver `fase1/normalizacion.md` cuando se defina
> la tabla de historial laboral).

## Jerarquía general (Bolivia)

```text
Chief Executive Officer (CEO)
└── Unidad Administrativa            [¿unidad real con jefe propio, o etiqueta visual? — validar]
    ├── Contabilidad
    │   └── Contador
    │       ├── Treasurer
    │       └── Auxiliary
    ├── Legal
    │   └── Coordinadora Legal
    │       └── Legal Assistant
    ├── Recursos Humanos
    │   └── HR Manager
    │       └── HR Assistant
    ├── Almacén                      [confirmado en entrevista — no estaba en el PDF]
    ├── Limpieza                     [confirmado en entrevista — no estaba en el PDF]
    └── Comercial
        ├── Marketing
        │   └── Mkt. Manager
        │       ├── Marketing Coordinator
        │       │   ├── Content Creator
        │       │   └── Graphic Designer
        │       └── Trade Marketing
        │           ├── Reponedoras
        │           └── Impulsadoras
        ├── Sales
        │   ├── Sales I.T
        │   └── Sales Manager
        │       ├── Sales Assistant
        │       │   ├── Vendedor Provincia
        │       │   └── Administrador Regional → Distribuidor Regional
        │       └── Sales Controller
        │           ├── Supervisor Canal Minorista → Distribuidor Canal Minorista / Vendedor de Ventas
        │           └── Sales Canal Mayorista → Distribuidor Canal Mayorista
        └── E-Commerce
            └── E-Commerce Manager
                └── Sales E-Commerce
                    └── E-Commerce Operations Coordinator
```

## Estructura regional (fuera de Santa Cruz)

Cada departamento de Bolivia (Beni, Santa Cruz, Cochabamba, Sucre, Tarija,
La Paz, Oruro, Potosí) repite la misma rama bajo `Comercial`:

```text
Comercial (regional)
└── Sales Manager
    └── Commercial
        └── Administrador Regional
            └── Distribuidor Regional
```

## Cargos identificados (relevantes para `personas`/`cargos`)

| Cargo | Departamento / Área | Depende de |
|-------|---------------------|------------|
| CEO | Dirección general | — |
| Contador | Contabilidad | Unidad Administrativa |
| Treasurer | Contabilidad | Contador |
| Auxiliary | Contabilidad | Contador |
| Coordinadora Legal | Legal | Unidad Administrativa |
| Legal Assistant | Legal | Coordinadora Legal |
| HR Manager | Recursos Humanos | Unidad Administrativa |
| HR Assistant | Recursos Humanos | HR Manager |
| Mkt. Manager | Comercial / Marketing | Unidad Administrativa |
| Marketing Coordinator | Comercial / Marketing | Mkt. Manager |
| Content Creator | Comercial / Marketing | Marketing Coordinator |
| Graphic Designer | Comercial / Marketing | Marketing Coordinator |
| Trade Marketing | Comercial / Marketing | Mkt. Manager |
| Reponedoras | Comercial / Marketing | Trade Marketing |
| Impulsadoras | Comercial / Marketing | Trade Marketing |
| Sales Manager | Comercial / Sales | Unidad Administrativa |
| Sales I.T | Comercial / Sales | Sales Manager |
| Sales Assistant | Comercial / Sales | Sales Manager |
| Vendedor Provincia | Comercial / Sales | Sales Assistant |
| Administrador Regional | Comercial / Sales (regional) | Sales Assistant / Sales Manager (regional) |
| Distribuidor Regional | Comercial / Sales (regional) | Administrador Regional |
| Sales Controller | Comercial / Sales | Sales Manager |
| Supervisor Canal Minorista | Comercial / Sales | Sales Controller |
| Sales Canal Mayorista | Comercial / Sales | Sales Controller |
| E-Commerce Manager | Comercial / E-Commerce | Unidad Administrativa |
| Sales E-Commerce | Comercial / E-Commerce | E-Commerce Manager |
| E-Commerce Operations Coordinator | Comercial / E-Commerce | Sales E-Commerce |

## Pendientes para la entrevista / próximo levantamiento

1. ~~Confirmar si "Unidad Administrativa" es una unidad organizacional real~~
   — **Resuelto** (entrevista jefa de RRHH, bloque B): es real, es una de dos
   unidades de la empresa. La otra es la **Unidad Operativa** (obreros,
   fábrica, mantenimiento), todavía sin documentar — la empresa prioriza
   primero ordenar administrativa y comercial.
2. Organigrama de la **Unidad Operativa** cuando la empresa lo documente
   (no existe todavía, ni siquiera en borrador).
3. Confirmar si "Administrador Regional" depende administrativamente de RRHH
   (contrato, planilla) o es gestionado enteramente por Comercial.
4. Detalle de procesos internos de RRHH (contratación, nómina, asistencia,
   licencias, evaluación, capacitación) — el organigrama solo da líneas de
   reporte, no procesos.

## Requisito de diseño: estructura organizacional editable

La empresa está en proceso de reestructuración y quiere usar el propio
sistema para eso: **crear, mover y probar** departamentos/áreas/cargos hasta
llegar a una estructura óptima, no solo consultar un organigrama fijo. Esto
implica que `unidades_administrativas`, `departamentos`, `areas` y `cargos`
deben ser tablas administrables por el usuario (CRUD real, no datos de
referencia cargados una sola vez), y que probablemente convenga **historizar**
los cambios de estructura en el tiempo (cuándo un área pasó de un
departamento a otro, por ejemplo) para poder auditar el proceso de
reorganización.
