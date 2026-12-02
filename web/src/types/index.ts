import type { NextPage } from "next";
import type { AppProps } from "next/app";
import type { ReactElement, ReactNode } from "react";

export type PageWithLayout<P = Record<string, never>, IP = P> = NextPage<P, IP> & {
  getLayout?: (page: ReactElement) => ReactNode;
};

export type AppPropsWithLayout = AppProps & {
  Component: PageWithLayout;
};

// ============================================================
// Dominios cerrados (text + CHECK en PostgreSQL; sin enum TS)
// ============================================================
export type TipoDocumentoIdentidad = "ci" | "carnet_extranjeria" | "pasaporte";
export type CiExpedicion = "SC" | "LP" | "CB" | "OR" | "PT" | "TJ" | "CH" | "BE" | "PD" | "EXT";
export type Genero = "M" | "F" | "otro";
export type TipoCuenta = "ahorro" | "corriente";
export type TipoRelacion = "dependiente" | "freelance" | "contrato_servicio" | "pasantia";
export type TipoJornada = "tiempo_completo" | "medio_tiempo" | "por_horas";
export type ModalidadTrabajo = "presencial" | "remoto" | "hibrido";
export type FrecuenciaPago = "mensual" | "quincenal";
export type MotivoFin =
  | "renuncia"
  | "despido"
  | "fin_contrato"
  | "jubilacion"
  | "mutuo_acuerdo"
  | "abandono"
  | "otro";
export type EstadoAsignacion = "activo" | "inactivo";
export type TipoPago = "fijo" | "comisionista" | "mixto";

// ============================================================
// Catálogos organizacionales y puestos (esquema rrhh)
// ============================================================
export interface UnidadAdministrativa {
  id: number;
  nombre: string;
  descripcion: string | null;
  activo: boolean;
  created_at: string;
}

export interface Departamento {
  id: number;
  unidad_administrativa_id: number;
  nombre: string;
  descripcion: string | null;
  activo: boolean;
  created_at: string;
  unidad_nombre?: string | null;
}

export interface Area {
  id: number;
  departamento_id: number;
  nombre: string;
  descripcion: string | null;
  activo: boolean;
  created_at: string;
  departamento_nombre?: string | null;
}

export interface Sucursal {
  id: number;
  nombre: string;
  ciudad: string;
  direccion: string | null;
  activo: boolean;
  created_at: string;
}

export interface TipoCargo {
  id: number;
  nombre: string;
  descripcion: string | null;
  activo: boolean;
  created_at: string;
}

export interface Cargo {
  id: number;
  tipo_cargo_id: number;
  nombre: string;
  descripcion: string | null;
  activo: boolean;
  created_at: string;
  tipo_cargo_nombre?: string | null;
}

export interface CatalogosBundle {
  unidades: UnidadAdministrativa[];
  departamentos: Departamento[];
  areas: Area[];
  sucursales: Sucursal[];
  tiposCargo: TipoCargo[];
  cargos: Cargo[];
}

// ============================================================
// Personas, Asignaciones Laborales y Compensaciones
// ============================================================
export interface Persona {
  id: number;
  usuario_id: string | null;
  primer_nombre: string;
  segundo_nombre: string | null;
  apellido_paterno: string;
  apellido_materno: string | null;
  tipo_documento_identidad: TipoDocumentoIdentidad;
  nro_documento: string;
  ci_complemento: string | null;
  ci_expedicion: CiExpedicion | null;
  nacionalidad: string;
  fecha_nacimiento: string | null;
  genero: Genero;
  nombre_completo: string;
  celular: string | null;
  celular_alternativo: string | null;
  email_personal: string | null;
  direccion: string | null;
  banco: string | null;
  nro_cuenta: string | null;
  tipo_cuenta: TipoCuenta | null;
  emergencia_nombre: string | null;
  emergencia_celular: string | null;
  emergencia_parentesco: string | null;
  created_at: string;
  updated_at: string;
}

export interface AsignacionResumen {
  id: number;
  cargo_id: number;
  cargo_nombre: string;
  departamento_id: number;
  departamento_nombre: string;
  area_id: number | null;
  area_nombre: string | null;
  sucursal_id: number;
  sucursal_nombre: string;
  tipo_relacion: TipoRelacion;
  modalidad_trabajo: ModalidadTrabajo;
  fecha_inicio: string;
}

export interface PersonaListado extends Persona {
  asignacion_vigente: AsignacionResumen | null;
  asignaciones_vigentes_count: number;
}

export interface AsignacionLaboral {
  id: number;
  persona_id: number;
  cargo_id: number;
  sucursal_id: number;
  departamento_id: number;
  area_id: number | null;
  tipo_relacion: TipoRelacion;
  tipo_jornada: TipoJornada;
  modalidad_trabajo: ModalidadTrabajo;
  frecuencia_pago: FrecuenciaPago;
  fecha_inicio: string;
  fecha_fin: string | null;
  motivo_fin: MotivoFin | null;
  nota_fin: string | null;
  estado: EstadoAsignacion;
  created_at: string;
  updated_at: string;
  cargo_nombre?: string;
  departamento_nombre?: string;
  area_nombre?: string | null;
  sucursal_nombre?: string;
}

export interface Compensacion {
  id: number;
  asignacion_laboral_id: number;
  sueldo_base: number;
  moneda: string;
  tipo_pago: TipoPago;
  fecha_inicio: string;
  fecha_fin: string | null;
  motivo_cambio: string | null;
  anulado_en: string | null;
  anulado_por: string | null;
  created_at: string;
}

// ============================================================
// Vistas SQL Académicas
// ============================================================
export interface VistaPersonalActivo {
  persona_id: number;
  nombre_completo: string;
  tipo_documento_identidad: TipoDocumentoIdentidad;
  nro_documento: string;
  ci_complemento: string | null;
  ci_expedicion: CiExpedicion | null;
  genero: Genero;
  celular: string | null;
  email_personal: string | null;
  asignacion_id: number;
  tipo_relacion: TipoRelacion;
  tipo_jornada: TipoJornada;
  modalidad_trabajo: ModalidadTrabajo;
  frecuencia_pago: FrecuenciaPago;
  asignacion_fecha_inicio: string;
  cargo: string;
  tipo_cargo: string;
  unidad_administrativa: string;
  departamento: string;
  area: string | null;
  sucursal: string;
  sucursal_ciudad: string;
  compensacion_id: number | null;
  sueldo_base: number | null;
  moneda: string | null;
  tipo_pago: TipoPago | null;
  compensacion_fecha_inicio: string | null;
}

export interface VistaResumenSucursal {
  sucursal_id: number;
  sucursal: string;
  ciudad: string;
  activo: boolean;
  total_personas: number;
  total_asignaciones_vigentes: number;
  masa_salarial_vigente: number;
  sueldo_promedio: number;
}

export interface VistaResumenDepartamento {
  departamento_id: number;
  unidad_administrativa: string;
  departamento: string;
  activo: boolean;
  total_personas: number;
  total_asignaciones_vigentes: number;
  masa_salarial_vigente: number;
  sueldo_minimo: number;
  sueldo_maximo: number;
}

export interface VistaHistorialLaboral {
  asignacion_id: number;
  persona_id: number;
  nombre_completo: string;
  nro_documento: string;
  cargo: string;
  departamento: string;
  area: string | null;
  sucursal: string;
  tipo_relacion: TipoRelacion;
  tipo_jornada: TipoJornada;
  modalidad_trabajo: ModalidadTrabajo;
  fecha_inicio: string;
  fecha_fin: string | null;
  motivo_fin: MotivoFin | null;
  nota_fin: string | null;
  estado: EstadoAsignacion;
  ultimo_sueldo_valido: number | null;
  cantidad_tramos_salariales: number;
  cantidad_anulaciones: number;
}

// ============================================================
// Autenticación, RBAC y Bitácora
// ============================================================
export type AlcanceTipo = "GLOBAL" | "SUCURSAL";

export interface RolActivo {
  id_rol: number;
  codigo: string;
  nombre: string;
  permisos: string[];
  alcance_tipo: AlcanceTipo;
  sucursal_id: number | null;
}

export interface UserSession {
  id_persona: number;
  auth_user_id: string;
  nro_documento: string;
  nombres: string;
  apellidos: string;
  nombre_completo: string;
  email: string;
  rol_codigo: string;
  rol_nombre: string;
  alcance_tipo: AlcanceTipo;
  sucursal_id: number | null;
  permisos: string[];
  roles: RolActivo[];
}

export interface RolCatalogo {
  id: number;
  codigo: string;
  nombre: string;
  descripcion: string | null;
  permisos: string[];
}
