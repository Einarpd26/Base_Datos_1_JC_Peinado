# Alcance y actores — Sistema de RRHH Caramelos Watts

## Delimitación del problema

El área de Recursos Humanos de Fábrica de Caramelos y Mermeladas Watts Casal S.R.L. gestiona de forma centralizada a aproximadamente 70 trabajadores distribuidos entre oficinas administrativas, planta industrial y sucursales comerciales a nivel nacional. Actualmente, los procesos de registro de personal, seguimiento de licencias y cálculo de nómina se operan de forma dispersa mediante planillas manuales de Excel, lo que provoca duplicidad de datos, falta de trazabilidad histórica ante cambios de cargo o sueldo y riesgo de inconsistencias en el cálculo de compensaciones.

## Alcance

El sistema modela exclusivamente la capa de datos para los siguientes procesos de RRHH:
1. **Estructura organizacional dinámica:** Gestión de unidades, departamentos, áreas y cargos con posibilidad de reestructuración.
2. **Gestión de personas y legajo:** Registro unificado de colaboradores, datos de contacto, familiares/emergencia y documentos de respaldo.
3. **Contratación e historial laboral:** Registro de tipos de vinculación laboral, salarios y trazabilidad histórica de cargos ocupados en el tiempo.
4. **Licencias y ausencias:** Solicitud, validación de saldos y flujo de aprobación de permisos, vacaciones y bajas médicas.
5. **Conceptos de liquidación/nómina:** Estructuración de conceptos fijos (ley) y variables (comisiones, bono refrigerio).

*Quedan fuera del alcance:* Implementación de interfaces de usuario finales, módulos contables de facturación y pasarelas bancarias externas, y el **control de turnos y asistencia** (marcaciones biométricas/móviles, turnos y horarios), que queda fuera del dominio de este sistema por acuerdo con el docente (ver [ADR-003](../adr/003-turnos-y-control-asistencia.md)).

## Actores del sistema

| Actor | Rol / Responsabilidades |
|-------|--------------------------|
| **Gerencia General / CEO** | Aprueba creación de nuevos cargos, modificaciones contractuales y solicitudes extraordinarias de licencias/permisos. |
| **Jefe de RRHH** | Administra la estructura organizacional, gestiona altas/bajas de personal, supervisa la nómina y aprueba liquidaciones. |
| **Asistente de RRHH** | Registra colaboradores, digitaliza y valida documentos de legajo, y recepciona solicitudes de licencias. |
| **Empleado / Colaborador** | Consulta su información contractual y solicita vacaciones o permisos. |

## Reglas de negocio (RN)

### 1. Estructura organizacional
- **RN-ORG-01 (Jerarquía organizativa):** Toda **Área** debe pertenecer a un único **Departamento**, y todo Departamento pertenece a una **Unidad Organizacional** (Administrativa u Operativa).
- **RN-ORG-02 (Cargos parametrizados):** Todo **Cargo** se clasifica bajo un **Tipo de Cargo**.

### 2. Personal y contratación
- **RN-PER-01 (Identificación única):** Cada colaborador debe identificarse de forma unívoca mediante su Cédula de Identidad (CI) y país/ciudad de expedición.
- **RN-PER-02 (Tipología de vinculación):** Todo contrato debe clasificarse estrictamente en uno de los tipos reconocidos: *Dependiente Fijo*, *Comisionista/Fuerza de Ventas*, *Pasante* o *Directorio*.
- **RN-PER-03 (Historización laboral):** Todo cambio de cargo, departamento, modalidad o salario de una persona debe generar un nuevo registro histórico con fecha de inicio y fecha de finalización. No se permite sobreescribir el historial previo.

### 3. Licencias y permisos
- **RN-LIC-01 (Tipos de ausencia):** Toda ausencia debe clasificarse en: *Vacación*, *Baja médica* o *Permiso personal*.
- **RN-LIC-02 (Aprobación jerárquica):** Toda solicitud de vacación o permiso requiere aprobación previa de Gerencia antes de ser procesada por RRHH.
