# Alcance y actores — Sistema de RRHH Caramelos Watts

## Delimitación del problema

El área de Recursos Humanos de Fábrica de Caramelos y Mermeladas Watts Casal S.R.L. gestiona de forma centralizada a aproximadamente 70 trabajadores distribuidos entre oficinas administrativas, planta industrial y sucursales comerciales a nivel nacional. Actualmente, los procesos de registro de personal, control de asistencia, seguimiento de licencias y cálculo de nómina se operan de forma dispersa mediante planillas manuales de Excel, registros biométricos locales y reportes de una aplicación móvil de ventas, lo que provoca duplicidad de datos, falta de trazabilidad histórica ante cambios de cargo o sueldo y riesgo de inconsistencias en el cálculo de compensaciones.

## Alcance

El sistema modela exclusivamente la capa de datos para los siguientes procesos de RRHH:
1. **Estructura organizacional dinámica:** Gestión de unidades, departamentos, áreas y cargos con posibilidad de reestructuración.
2. **Gestión de personas y legajo:** Registro unificado de colaboradores, datos de contacto, familiares/emergencia y documentos de respaldo.
3. **Contratación e historial laboral:** Registro de tipos de vinculación laboral, salarios y trazabilidad histórica de cargos ocupados en el tiempo.
4. **Control de asistencia:** Registro de marcaciones (origen biométrico vs. app móvil en ruta) y turnos/horarios definidos por cargo.
5. **Licencias y ausencias:** Solicitud, validación de saldos y flujo de aprobación de permisos, vacaciones y bajas médicas.
6. **Conceptos de liquidación/nómina:** Estructuración de conceptos fijos (ley) y variables (comisiones, bono refrigerio, bono cumplimiento sujeto a asistencia).

*Quedan fuera del alcance:* Implementación de interfaces de usuario finales, módulos contables de facturación y pasarelas bancarias externas.

## Actores del sistema

| Actor | Rol / Responsabilidades |
|-------|--------------------------|
| **Gerencia General / CEO** | Aprueba creación de nuevos cargos, modificaciones contractuales y solicitudes extraordinarias de licencias/permisos. |
| **Jefe de RRHH** | Administra la estructura organizacional, gestiona altas/bajas de personal, supervisa la nómina y aprueba liquidaciones. |
| **Asistente de RRHH** | Registra colaboradores, digitaliza y valida documentos de legajo, procesa marcaciones de asistencia y recepciona solicitudes de licencias. |
| **Empleado / Colaborador** | Consulta su información contractual, registra asistencia (vía biométrico o app móvil) y solicita vacaciones o permisos. |
| **Supervisor Comercial** | Valida el cumplimiento de rutas y asistencia del personal comisionista y fuerza de ventas. |

## Reglas de negocio (RN)

### 1. Estructura organizacional
- **RN-ORG-01 (Jerarquía organizativa):** Toda **Área** debe pertenecer a un único **Departamento**, y todo Departamento pertenece a una **Unidad Organizacional** (Administrativa u Operativa).
- **RN-ORG-02 (Cargos parametrizados):** Todo **Cargo** se clasifica bajo un **Tipo de Cargo** y define el horario laboral estándar de referencia (días laborables y turnos).

### 2. Personal y contratación
- **RN-PER-01 (Identificación única):** Cada colaborador debe identificarse de forma unívoca mediante su Cédula de Identidad (CI) y país/ciudad de expedición.
- **RN-PER-02 (Tipología de vinculación):** Todo contrato debe clasificarse estrictamente en uno de los tipos reconocidos: *Dependiente Fijo*, *Comisionista/Fuerza de Ventas*, *Pasante* o *Directorio*.
- **RN-PER-03 (Historización laboral):** Todo cambio de cargo, departamento, modalidad o salario de una persona debe generar un nuevo registro histórico con fecha de inicio y fecha de finalización. No se permite sobreescribir el historial previo.

### 3. Asistencia y jornada
- **RN-ASI-01 (Asignación horaria):** El horario y tolerancia laboral están determinados por el **Cargo** que desempeña la persona en la fecha del evento.
- **RN-ASI-02 (Origen de marcación):** Cada marcación debe tipificar su origen: *Biométrico físico* (personal de oficina/planta) o *Aplicación móvil* con referencia de ruta (personal de ventas/distribución).
- **RN-ASI-03 (Bono de cumplimiento):** El bono de cumplimiento mensual para personal comisionista exige 0 faltas injustificadas en el período evaluado.

### 4. Licencias y permisos
- **RN-LIC-01 (Tipos de ausencia):** Toda ausencia debe clasificarse en: *Vacación*, *Baja médica* o *Permiso personal*.
- **RN-LIC-02 (Aprobación jerárquica):** Toda solicitud de vacación o permiso requiere aprobación previa de Gerencia antes de ser procesada por RRHH.
