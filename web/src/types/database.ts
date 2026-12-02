
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  
  "public": {
          Tables: {
            "bitacora": {
                  Row: {
                    "accion": string,"auth_user_id": string | null,"created_at": string,"descripcion": string,"detalles_json": NonNullable<Json>,"direccion_ip": string | null,"id": number,"modulo": string,"persona_id": number | null,"user_agent": string | null,"usuario_email": string,"usuario_rol": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "accion": string,"auth_user_id"?: string | null,"created_at"?: string,"descripcion": string,"detalles_json"?: NonNullable<Json>,"direccion_ip"?: string | null,"id"?: never,"modulo": string,"persona_id"?: number | null,"user_agent"?: string | null,"usuario_email": string,"usuario_rol"?: string | null
                  }
                  Update: {
                    "accion"?: string,"auth_user_id"?: string | null,"created_at"?: string,"descripcion"?: string,"detalles_json"?: NonNullable<Json>,"direccion_ip"?: string | null,"id"?: never,"modulo"?: string,"persona_id"?: number | null,"user_agent"?: string | null,"usuario_email"?: string,"usuario_rol"?: string | null
                  }
                  Relationships: [
                    
                  ]
                },"intentos_login": {
                  Row: {
                    "bloqueado_hasta": string | null,"bloqueos_acumulados": number,"created_at": string,"desbloqueado_por": string | null,"email": string,"es_permanente": boolean,"id": number,"intentos_fallidos": number,"ip": string,"ultimo_desbloqueo": string | null,"ultimo_intento": string
                  }
                  ComputedFields: never
                  Insert: {
                    "bloqueado_hasta"?: string | null,"bloqueos_acumulados"?: number,"created_at"?: string,"desbloqueado_por"?: string | null,"email": string,"es_permanente"?: boolean,"id"?: never,"intentos_fallidos"?: number,"ip"?: string,"ultimo_desbloqueo"?: string | null,"ultimo_intento"?: string
                  }
                  Update: {
                    "bloqueado_hasta"?: string | null,"bloqueos_acumulados"?: number,"created_at"?: string,"desbloqueado_por"?: string | null,"email"?: string,"es_permanente"?: boolean,"id"?: never,"intentos_fallidos"?: number,"ip"?: string,"ultimo_desbloqueo"?: string | null,"ultimo_intento"?: string
                  }
                  Relationships: [
                    
                  ]
                },"roles": {
                  Row: {
                    "codigo": string,"created_at": string,"descripcion": string | null,"id": number,"nombre": string,"permisos": (string)[]
                  }
                  ComputedFields: never
                  Insert: {
                    "codigo": string,"created_at"?: string,"descripcion"?: string | null,"id"?: never,"nombre": string,"permisos"?: (string)[]
                  }
                  Update: {
                    "codigo"?: string,"created_at"?: string,"descripcion"?: string | null,"id"?: never,"nombre"?: string,"permisos"?: (string)[]
                  }
                  Relationships: [
                    
                  ]
                },"usuario_roles": {
                  Row: {
                    "alcance_tipo": string,"created_at": string,"id": number,"persona_id": number,"rol_id": number,"sucursal_id": number | null
                  }
                  ComputedFields: never
                  Insert: {
                    "alcance_tipo"?: string,"created_at"?: string,"id"?: never,"persona_id": number,"rol_id": number,"sucursal_id"?: number | null
                  }
                  Update: {
                    "alcance_tipo"?: string,"created_at"?: string,"id"?: never,"persona_id"?: number,"rol_id"?: number,"sucursal_id"?: number | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "usuario_roles_rol_id_fkey"
      columns: ["rol_id"]
isOneToOne: false
      referencedRelation: "roles"
      referencedColumns: ["id"]
    }
                  ]
                }
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            [_ in never]: never
          }
          Enums: {
            [_ in never]: never
          }
          CompositeTypes: {
            [_ in never]: never
          }
        },"rrhh": {
          Tables: {
            "areas": {
                  Row: {
                    "activo": boolean,"created_at": string,"departamento_id": number,"descripcion": string | null,"id": number,"nombre": string
                  }
                  ComputedFields: never
                  Insert: {
                    "activo"?: boolean,"created_at"?: string,"departamento_id": number,"descripcion"?: string | null,"id"?: never,"nombre": string
                  }
                  Update: {
                    "activo"?: boolean,"created_at"?: string,"departamento_id"?: number,"descripcion"?: string | null,"id"?: never,"nombre"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "areas_departamento_id_fkey"
      columns: ["departamento_id"]
isOneToOne: false
      referencedRelation: "departamentos"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "areas_departamento_id_fkey"
      columns: ["departamento_id"]
isOneToOne: false
      referencedRelation: "v_resumen_por_departamento"
      referencedColumns: ["departamento_id"]
    }
                  ]
                },"asignaciones_laborales": {
                  Row: {
                    "area_id": number | null,"cargo_id": number,"created_at": string,"departamento_id": number,"estado": string,"fecha_fin": string | null,"fecha_inicio": string,"frecuencia_pago": string,"id": number,"modalidad_trabajo": string,"motivo_fin": string | null,"nota_fin": string | null,"persona_id": number,"sucursal_id": number,"tipo_jornada": string,"tipo_relacion": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "area_id"?: number | null,"cargo_id": number,"created_at"?: string,"departamento_id": number,"estado"?: string,"fecha_fin"?: string | null,"fecha_inicio": string,"frecuencia_pago"?: string,"id"?: never,"modalidad_trabajo"?: string,"motivo_fin"?: string | null,"nota_fin"?: string | null,"persona_id": number,"sucursal_id": number,"tipo_jornada"?: string,"tipo_relacion"?: string,"updated_at"?: string
                  }
                  Update: {
                    "area_id"?: number | null,"cargo_id"?: number,"created_at"?: string,"departamento_id"?: number,"estado"?: string,"fecha_fin"?: string | null,"fecha_inicio"?: string,"frecuencia_pago"?: string,"id"?: never,"modalidad_trabajo"?: string,"motivo_fin"?: string | null,"nota_fin"?: string | null,"persona_id"?: number,"sucursal_id"?: number,"tipo_jornada"?: string,"tipo_relacion"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "asignaciones_area_departamento_fk"
      columns: ["area_id","departamento_id"]
isOneToOne: false
      referencedRelation: "areas"
      referencedColumns: ["id","departamento_id"]
    },{
      foreignKeyName: "asignaciones_laborales_cargo_id_fkey"
      columns: ["cargo_id"]
isOneToOne: false
      referencedRelation: "cargos"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "asignaciones_laborales_departamento_id_fkey"
      columns: ["departamento_id"]
isOneToOne: false
      referencedRelation: "departamentos"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "asignaciones_laborales_departamento_id_fkey"
      columns: ["departamento_id"]
isOneToOne: false
      referencedRelation: "v_resumen_por_departamento"
      referencedColumns: ["departamento_id"]
    },{
      foreignKeyName: "asignaciones_laborales_persona_id_fkey"
      columns: ["persona_id"]
isOneToOne: false
      referencedRelation: "personas"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "asignaciones_laborales_persona_id_fkey"
      columns: ["persona_id"]
isOneToOne: false
      referencedRelation: "v_historial_laboral_completo"
      referencedColumns: ["persona_id"]
    },{
      foreignKeyName: "asignaciones_laborales_persona_id_fkey"
      columns: ["persona_id"]
isOneToOne: false
      referencedRelation: "v_personal_activo"
      referencedColumns: ["persona_id"]
    },{
      foreignKeyName: "asignaciones_laborales_sucursal_id_fkey"
      columns: ["sucursal_id"]
isOneToOne: false
      referencedRelation: "sucursales"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "asignaciones_laborales_sucursal_id_fkey"
      columns: ["sucursal_id"]
isOneToOne: false
      referencedRelation: "v_resumen_por_sucursal"
      referencedColumns: ["sucursal_id"]
    }
                  ]
                },"cargos": {
                  Row: {
                    "activo": boolean,"created_at": string,"descripcion": string | null,"id": number,"nombre": string,"tipo_cargo_id": number
                  }
                  ComputedFields: never
                  Insert: {
                    "activo"?: boolean,"created_at"?: string,"descripcion"?: string | null,"id"?: never,"nombre": string,"tipo_cargo_id": number
                  }
                  Update: {
                    "activo"?: boolean,"created_at"?: string,"descripcion"?: string | null,"id"?: never,"nombre"?: string,"tipo_cargo_id"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "cargos_tipo_cargo_id_fkey"
      columns: ["tipo_cargo_id"]
isOneToOne: false
      referencedRelation: "tipos_cargo"
      referencedColumns: ["id"]
    }
                  ]
                },"compensaciones": {
                  Row: {
                    "anulado_en": string | null,"anulado_por": string | null,"asignacion_laboral_id": number,"created_at": string,"fecha_fin": string | null,"fecha_inicio": string,"id": number,"moneda": string,"motivo_cambio": string | null,"sueldo_base": number,"tipo_pago": string
                  }
                  ComputedFields: never
                  Insert: {
                    "anulado_en"?: string | null,"anulado_por"?: string | null,"asignacion_laboral_id": number,"created_at"?: string,"fecha_fin"?: string | null,"fecha_inicio": string,"id"?: never,"moneda"?: string,"motivo_cambio"?: string | null,"sueldo_base": number,"tipo_pago"?: string
                  }
                  Update: {
                    "anulado_en"?: string | null,"anulado_por"?: string | null,"asignacion_laboral_id"?: number,"created_at"?: string,"fecha_fin"?: string | null,"fecha_inicio"?: string,"id"?: never,"moneda"?: string,"motivo_cambio"?: string | null,"sueldo_base"?: number,"tipo_pago"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "compensaciones_asignacion_laboral_id_fkey"
      columns: ["asignacion_laboral_id"]
isOneToOne: false
      referencedRelation: "asignaciones_laborales"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "compensaciones_asignacion_laboral_id_fkey"
      columns: ["asignacion_laboral_id"]
isOneToOne: false
      referencedRelation: "v_historial_laboral_completo"
      referencedColumns: ["asignacion_id"]
    },{
      foreignKeyName: "compensaciones_asignacion_laboral_id_fkey"
      columns: ["asignacion_laboral_id"]
isOneToOne: false
      referencedRelation: "v_personal_activo"
      referencedColumns: ["asignacion_id"]
    }
                  ]
                },"departamentos": {
                  Row: {
                    "activo": boolean,"created_at": string,"descripcion": string | null,"id": number,"nombre": string,"unidad_administrativa_id": number
                  }
                  ComputedFields: never
                  Insert: {
                    "activo"?: boolean,"created_at"?: string,"descripcion"?: string | null,"id"?: never,"nombre": string,"unidad_administrativa_id": number
                  }
                  Update: {
                    "activo"?: boolean,"created_at"?: string,"descripcion"?: string | null,"id"?: never,"nombre"?: string,"unidad_administrativa_id"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "departamentos_unidad_administrativa_id_fkey"
      columns: ["unidad_administrativa_id"]
isOneToOne: false
      referencedRelation: "unidades_administrativas"
      referencedColumns: ["id"]
    }
                  ]
                },"personas": {
                  Row: {
                    "apellido_materno": string | null,"apellido_paterno": string,"banco": string | null,"celular": string | null,"celular_alternativo": string | null,"ci_complemento": string | null,"ci_expedicion": string | null,"created_at": string,"direccion": string | null,"email_personal": string | null,"emergencia_celular": string | null,"emergencia_nombre": string | null,"emergencia_parentesco": string | null,"fecha_nacimiento": string | null,"genero": string,"id": number,"nacionalidad": string,"nombre_completo": string | null,"nro_cuenta": string | null,"nro_documento": string,"primer_nombre": string,"segundo_nombre": string | null,"tipo_cuenta": string | null,"tipo_documento_identidad": string,"updated_at": string,"usuario_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "apellido_materno"?: string | null,"apellido_paterno": string,"banco"?: string | null,"celular"?: string | null,"celular_alternativo"?: string | null,"ci_complemento"?: string | null,"ci_expedicion"?: string | null,"created_at"?: string,"direccion"?: string | null,"email_personal"?: string | null,"emergencia_celular"?: string | null,"emergencia_nombre"?: string | null,"emergencia_parentesco"?: string | null,"fecha_nacimiento"?: string | null,"genero": string,"id"?: never,"nacionalidad"?: string,"nombre_completo"?: never,"nro_cuenta"?: string | null,"nro_documento": string,"primer_nombre": string,"segundo_nombre"?: string | null,"tipo_cuenta"?: string | null,"tipo_documento_identidad"?: string,"updated_at"?: string,"usuario_id"?: string | null
                  }
                  Update: {
                    "apellido_materno"?: string | null,"apellido_paterno"?: string,"banco"?: string | null,"celular"?: string | null,"celular_alternativo"?: string | null,"ci_complemento"?: string | null,"ci_expedicion"?: string | null,"created_at"?: string,"direccion"?: string | null,"email_personal"?: string | null,"emergencia_celular"?: string | null,"emergencia_nombre"?: string | null,"emergencia_parentesco"?: string | null,"fecha_nacimiento"?: string | null,"genero"?: string,"id"?: never,"nacionalidad"?: string,"nombre_completo"?: never,"nro_cuenta"?: string | null,"nro_documento"?: string,"primer_nombre"?: string,"segundo_nombre"?: string | null,"tipo_cuenta"?: string | null,"tipo_documento_identidad"?: string,"updated_at"?: string,"usuario_id"?: string | null
                  }
                  Relationships: [
                    
                  ]
                },"personas_documentos": {
                  Row: {
                    "created_at": string,"id": number,"nombre_archivo": string,"persona_id": number,"storage_path": string,"tipo": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: never,"nombre_archivo": string,"persona_id": number,"storage_path": string,"tipo": string
                  }
                  Update: {
                    "created_at"?: string,"id"?: never,"nombre_archivo"?: string,"persona_id"?: number,"storage_path"?: string,"tipo"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "personas_documentos_persona_id_fkey"
      columns: ["persona_id"]
isOneToOne: false
      referencedRelation: "personas"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "personas_documentos_persona_id_fkey"
      columns: ["persona_id"]
isOneToOne: false
      referencedRelation: "v_historial_laboral_completo"
      referencedColumns: ["persona_id"]
    },{
      foreignKeyName: "personas_documentos_persona_id_fkey"
      columns: ["persona_id"]
isOneToOne: false
      referencedRelation: "v_personal_activo"
      referencedColumns: ["persona_id"]
    }
                  ]
                },"sucursales": {
                  Row: {
                    "activo": boolean,"ciudad": string,"created_at": string,"direccion": string | null,"id": number,"nombre": string
                  }
                  ComputedFields: never
                  Insert: {
                    "activo"?: boolean,"ciudad": string,"created_at"?: string,"direccion"?: string | null,"id"?: never,"nombre": string
                  }
                  Update: {
                    "activo"?: boolean,"ciudad"?: string,"created_at"?: string,"direccion"?: string | null,"id"?: never,"nombre"?: string
                  }
                  Relationships: [
                    
                  ]
                },"tipos_cargo": {
                  Row: {
                    "activo": boolean,"created_at": string,"descripcion": string | null,"id": number,"nombre": string
                  }
                  ComputedFields: never
                  Insert: {
                    "activo"?: boolean,"created_at"?: string,"descripcion"?: string | null,"id"?: never,"nombre": string
                  }
                  Update: {
                    "activo"?: boolean,"created_at"?: string,"descripcion"?: string | null,"id"?: never,"nombre"?: string
                  }
                  Relationships: [
                    
                  ]
                },"unidades_administrativas": {
                  Row: {
                    "activo": boolean,"created_at": string,"descripcion": string | null,"id": number,"nombre": string
                  }
                  ComputedFields: never
                  Insert: {
                    "activo"?: boolean,"created_at"?: string,"descripcion"?: string | null,"id"?: never,"nombre": string
                  }
                  Update: {
                    "activo"?: boolean,"created_at"?: string,"descripcion"?: string | null,"id"?: never,"nombre"?: string
                  }
                  Relationships: [
                    
                  ]
                }
          }
          Views: {
            "v_historial_laboral_completo": {
                  Row: {
                    "area": string | null,"asignacion_id": number,"cantidad_anulaciones": number | null,"cantidad_tramos_salariales": number | null,"cargo": string,"departamento": string,"estado": string,"fecha_fin": string | null,"fecha_inicio": string,"modalidad_trabajo": string,"motivo_fin": string | null,"nombre_completo": string | null,"nota_fin": string | null,"nro_documento": string,"persona_id": number,"sucursal": string,"tipo_jornada": string,"tipo_relacion": string,"ultimo_sueldo_valido": number | null
                  }
                  ComputedFields: never
                  Relationships: [
                    
                  ]
                },"v_personal_activo": {
                  Row: {
                    "area": string | null,"asignacion_fecha_inicio": string,"asignacion_id": number,"cargo": string,"celular": string | null,"ci_complemento": string | null,"ci_expedicion": string | null,"compensacion_fecha_inicio": string | null,"compensacion_id": number | null,"departamento": string,"email_personal": string | null,"frecuencia_pago": string,"genero": string,"modalidad_trabajo": string,"moneda": string | null,"nombre_completo": string | null,"nro_documento": string,"persona_id": number,"sucursal": string,"sucursal_ciudad": string,"sueldo_base": number | null,"tipo_cargo": string,"tipo_documento_identidad": string,"tipo_jornada": string,"tipo_pago": string | null,"tipo_relacion": string,"unidad_administrativa": string
                  }
                  ComputedFields: never
                  Relationships: [
                    
                  ]
                },"v_resumen_por_departamento": {
                  Row: {
                    "activo": boolean,"departamento": string,"departamento_id": number,"masa_salarial_vigente": number | null,"sueldo_maximo": number | null,"sueldo_minimo": number | null,"total_asignaciones_vigentes": number | null,"total_personas": number | null,"unidad_administrativa": string
                  }
                  ComputedFields: never
                  Relationships: [
                    
                  ]
                },"v_resumen_por_sucursal": {
                  Row: {
                    "activo": boolean,"ciudad": string,"masa_salarial_vigente": number | null,"sucursal": string,"sucursal_id": number,"sueldo_promedio": number | null,"total_asignaciones_vigentes": number | null,"total_personas": number | null
                  }
                  ComputedFields: never
                  Relationships: [
                    
                  ]
                }
          }
          Functions: {
            [_ in never]: never
          }
          Enums: {
            [_ in never]: never
          }
          CompositeTypes: {
            [_ in never]: never
          }
        }
}

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
  ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
      Row: infer R
    }
    ? R
    : never
  : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
  ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
      Insert: infer I
    }
    ? I
    : never
  : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
  ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
      Update: infer U
    }
    ? U
    : never
  : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
  ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
  : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
  ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
  : never

export const Constants = {
  "public": {
          Enums: {
            
          }
        },"rrhh": {
          Enums: {
            
          }
        }
} as const
