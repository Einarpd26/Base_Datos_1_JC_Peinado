export interface PgErrorLike {
  code?: string;
  message?: string;
  details?: string;
  hint?: string;
  constraint?: string;
}

export interface MappedPgError {
  status: number;
  error: string;
  sqlRule: string;
}

/**
 * Traduce códigos de error de PostgreSQL (SQLSTATE) y restricciones del esquema `rrhh`
 * a mensajes claros para el usuario y para la defensa de INF-312 Base de Datos I.
 */
export function mapPgError(err: unknown, fallback = "Error al operar sobre la base de datos."): MappedPgError {
  const pgErr = (err ?? {}) as PgErrorLike;
  const code = pgErr.code ?? "";
  const msg = pgErr.message ?? "";
  const constraint = pgErr.constraint ?? "";
  const combined = `${constraint} ${msg} ${pgErr.details ?? ""}`;

  // 23505: UNIQUE VIOLATION
  if (code === "23505") {
    if (combined.includes("personas_identidad_unique")) {
      return {
        status: 409,
        error: "Ya existe una persona registrada con ese tipo de documento, número y complemento.",
        sqlRule: "UNIQUE NULLS NOT DISTINCT (personas_identidad_unique)",
      };
    }
    if (combined.includes("asignaciones_vigente_uidx")) {
      return {
        status: 409,
        error:
          "Esta persona ya tiene una asignación laboral vigente para ese mismo tipo de relación. Finalizá la vigente o usá otro tipo de relación.",
        sqlRule: "UNIQUE INDEX PARCIAL WHERE fecha_fin IS NULL (asignaciones_vigente_uidx)",
      };
    }
    if (combined.includes("compensaciones_vigente_uidx")) {
      return {
        status: 409,
        error:
          "Esta asignación ya tiene una compensación vigente (sin fecha de fin). Cerrá la compensación actual antes de registrar una nueva.",
        sqlRule: "UNIQUE INDEX PARCIAL WHERE fecha_fin IS NULL AND anulado_en IS NULL (compensaciones_vigente_uidx)",
      };
    }
    if (combined.includes("areas_departamento_nombre_key")) {
      return {
        status: 409,
        error: "Ya existe un área con ese nombre dentro del departamento seleccionado.",
        sqlRule: "UNIQUE (departamento_id, nombre)",
      };
    }
    if (combined.includes("sucursales_ciudad_nombre_key")) {
      return {
        status: 409,
        error: "Ya existe una sucursal con ese nombre en esa ciudad.",
        sqlRule: "UNIQUE (ciudad, nombre)",
      };
    }
    return {
      status: 409,
      error: "Ya existe un registro con ese valor único (clave duplicada).",
      sqlRule: "SQLSTATE 23505 (UNIQUE VIOLATION)",
    };
  }

  // 23503: FOREIGN KEY VIOLATION
  if (code === "23503") {
    if (combined.includes("asignaciones_area_departamento_fk")) {
      return {
        status: 422,
        error: "El área seleccionada no pertenece al departamento indicado.",
        sqlRule: "FK COMPUESTA (area_id, departamento_id) -> rrhh.areas (id, departamento_id)",
      };
    }
    if (combined.includes("asignaciones_laborales_persona_id_fkey") || combined.includes("persona_id")) {
      return {
        status: 409,
        error:
          "No se puede eliminar la persona porque tiene historial en asignaciones laborales (ON DELETE RESTRICT).",
        sqlRule: "FOREIGN KEY ON DELETE RESTRICT (protección de historial laboral)",
      };
    }
    if (combined.includes("asignaciones_laborales") || combined.includes("compensaciones")) {
      return {
        status: 409,
        error:
          "No se puede eliminar este registro porque está referenciado por asignaciones o compensaciones (ON DELETE RESTRICT).",
        sqlRule: "FOREIGN KEY ON DELETE RESTRICT",
      };
    }
    return {
      status: 409,
      error:
        "No se puede completar la operación porque violaría la integridad referencial (clave foránea con registros dependientes o inexistentes).",
      sqlRule: "SQLSTATE 23503 (FOREIGN KEY VIOLATION)",
    };
  }

  // 23514: CHECK VIOLATION (incluye triggers con errcode = 'check_violation')
  if (code === "23514") {
    if (combined.includes("es historial") || combined.includes("protect_compensacion_historial")) {
      return {
        status: 422,
        error:
          "El historial salarial es inmutable: no se puede editar monto, moneda, tipo de pago ni fecha de inicio. Solo podés cerrar fecha_fin, editar motivo o anular el registro.",
        sqlRule: "TRIGGER compensaciones_historial_inmutable",
      };
    }
    if (combined.includes("antes de la asignacion") || combined.includes("mas tardar al cierre")) {
      return {
        status: 422,
        error: msg || "Las fechas de la compensación deben quedar dentro del rango de vigencia de su asignación laboral.",
        sqlRule: "TRIGGER compensaciones_vigencia_chk",
      };
    }
    if (combined.includes("dejan compensaciones fuera de su vigencia")) {
      return {
        status: 422,
        error:
          "No podés cerrar o mover las fechas de esta asignación porque tiene una compensación vigente abierta. Cerrá primero la compensación.",
        sqlRule: "TRIGGER asignaciones_compensaciones_chk",
      };
    }
    if (combined.includes("personas_ci_campos_coherencia_chk")) {
      return {
        status: 422,
        error: "El complemento y la expedición solo aplican cuando el documento es Cédula de Identidad (CI).",
        sqlRule: "CHECK personas_ci_campos_coherencia_chk",
      };
    }
    if (combined.includes("personas_cuenta_bancaria_chk")) {
      return {
        status: 422,
        error: "Si registrás cuenta bancaria, banco y número de cuenta deben completarse juntos (y el tipo requiere cuenta).",
        sqlRule: "CHECK personas_cuenta_bancaria_chk",
      };
    }
    if (combined.includes("personas_nro_documento_limpio_chk") || combined.includes("personas_ci_complemento_limpio_chk")) {
      return {
        status: 422,
        error: "El número de documento y el complemento no pueden tener espacios ni estar vacíos.",
        sqlRule: "CHECK de formato limpio (^\\S+$)",
      };
    }
    if (combined.includes("asignaciones_fechas_chk") || combined.includes("compensaciones_fechas_chk")) {
      return {
        status: 422,
        error: "La fecha de fin no puede ser anterior a la fecha de inicio.",
        sqlRule: "CHECK fecha_fin >= fecha_inicio",
      };
    }
    if (combined.includes("asignaciones_motivo_fin_chk") || combined.includes("asignaciones_nota_fin_chk")) {
      return {
        status: 422,
        error:
          "El motivo de fin requiere fecha de fin; y si el motivo es 'otro', la nota explicativa es obligatoria.",
        sqlRule: "CHECK asignaciones_motivo_fin_chk / asignaciones_nota_fin_chk",
      };
    }
    if (combined.includes("compensaciones_sueldo_chk")) {
      return {
        status: 422,
        error: "El sueldo base no puede ser negativo.",
        sqlRule: "CHECK (sueldo_base >= 0)",
      };
    }
    if (combined.includes("compensaciones_moneda_chk")) {
      return {
        status: 422,
        error: "La moneda debe ser un código ISO de 3 letras mayúsculas (ej. BOB, USD).",
        sqlRule: "CHECK (moneda ~ '^[A-Z]{3}$')",
      };
    }
    return {
      status: 422,
      error: msg || "Los datos incumplen una restricción CHECK del esquema relacional.",
      sqlRule: `SQLSTATE 23514 (${constraint || "CHECK VIOLATION"})`,
    };
  }

  // 23502: NOT NULL VIOLATION
  if (code === "23502") {
    const colMatch = msg.match(/column "([^"]+)"/);
    const col = colMatch?.[1];
    return {
      status: 422,
      error: col ? `El campo obligatorio "${col}" no puede quedar vacío.` : "Falta completar un campo obligatorio.",
      sqlRule: "SQLSTATE 23502 (NOT NULL)",
    };
  }

  return {
    status: 500,
    error: fallback,
    sqlRule: code ? `SQLSTATE ${code}` : "ERROR_SERVIDOR",
  };
}
