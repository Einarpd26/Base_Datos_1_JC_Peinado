"use client";

import Input from "@/components/ui/Input";
import Select from "@/components/ui/Select";
import type { CiExpedicion, Genero, TipoCuenta, TipoDocumentoIdentidad } from "@/types";

export interface PersonaFormState {
  primer_nombre: string;
  segundo_nombre: string;
  apellido_paterno: string;
  apellido_materno: string;
  tipo_documento_identidad: TipoDocumentoIdentidad;
  nro_documento: string;
  ci_complemento: string;
  ci_expedicion: CiExpedicion | "";
  nacionalidad: string;
  fecha_nacimiento: string;
  genero: Genero;
  celular: string;
  celular_alternativo: string;
  email_personal: string;
  direccion: string;
  banco: string;
  nro_cuenta: string;
  tipo_cuenta: TipoCuenta | "";
  emergencia_nombre: string;
  emergencia_celular: string;
  emergencia_parentesco: string;
}

export const EMPTY_PERSONA_FORM: PersonaFormState = {
  primer_nombre: "",
  segundo_nombre: "",
  apellido_paterno: "",
  apellido_materno: "",
  tipo_documento_identidad: "ci",
  nro_documento: "",
  ci_complemento: "",
  ci_expedicion: "",
  nacionalidad: "boliviana",
  fecha_nacimiento: "",
  genero: "M",
  celular: "",
  celular_alternativo: "",
  email_personal: "",
  direccion: "",
  banco: "",
  nro_cuenta: "",
  tipo_cuenta: "",
  emergencia_nombre: "",
  emergencia_celular: "",
  emergencia_parentesco: "",
};

const EXPEDICIONES: CiExpedicion[] = ["SC", "LP", "CB", "OR", "PT", "TJ", "CH", "BE", "PD", "EXT"];

export function PersonaFormFields({
  form,
  onChange,
  disabled = false,
}: {
  form: PersonaFormState;
  onChange: (next: PersonaFormState) => void;
  disabled?: boolean;
}) {
  const isCi = form.tipo_documento_identidad === "ci";

  const set = <K extends keyof PersonaFormState>(field: K, value: PersonaFormState[K]) => {
    onChange({ ...form, [field]: value });
  };

  return (
    <div className="space-y-5">
      <div>
        <p className="mb-2 text-xs font-bold uppercase tracking-wider text-gray-500">
          1. Identidad y Documento (CHECK personas_ci_campos_coherencia_chk)
        </p>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Input
            label="Primer Nombre"
            value={form.primer_nombre}
            onChange={(e) => set("primer_nombre", e.target.value)}
            required
            disabled={disabled}
            placeholder="Ej. Carlos"
          />
          <Input
            label="Segundo Nombre"
            value={form.segundo_nombre}
            onChange={(e) => set("segundo_nombre", e.target.value)}
            disabled={disabled}
            placeholder="Opcional"
          />
          <Input
            label="Apellido Paterno"
            value={form.apellido_paterno}
            onChange={(e) => set("apellido_paterno", e.target.value)}
            required
            disabled={disabled}
            placeholder="Ej. Mamani"
          />
          <Input
            label="Apellido Materno"
            value={form.apellido_materno}
            onChange={(e) => set("apellido_materno", e.target.value)}
            disabled={disabled}
            placeholder="Opcional"
          />

          <Select
            label="Tipo Documento"
            value={form.tipo_documento_identidad}
            onChange={(e) => {
              const nextTipo = e.target.value as TipoDocumentoIdentidad;
              onChange({
                ...form,
                tipo_documento_identidad: nextTipo,
                ci_complemento: nextTipo === "ci" ? form.ci_complemento : "",
                ci_expedicion: nextTipo === "ci" ? form.ci_expedicion : "",
              });
            }}
            required
            disabled={disabled}
          >
            <option value="ci">Cédula de Identidad (CI)</option>
            <option value="carnet_extranjeria">Carnet de Extranjería</option>
            <option value="pasaporte">Pasaporte</option>
          </Select>

          <Input
            label="Nro. Documento"
            value={form.nro_documento}
            onChange={(e) => set("nro_documento", e.target.value)}
            required
            disabled={disabled}
            placeholder="Sin espacios (ej. 4521873)"
          />

          {isCi && (
            <>
              <Input
                label="Complemento SEGIP"
                value={form.ci_complemento}
                onChange={(e) => set("ci_complemento", e.target.value.toUpperCase())}
                disabled={disabled}
                placeholder="Ej. 1A (opcional)"
              />
              <Select
                label="Expedición CI"
                value={form.ci_expedicion}
                onChange={(e) => set("ci_expedicion", e.target.value as CiExpedicion | "")}
                disabled={disabled}
              >
                <option value="">Sin especificar</option>
                {EXPEDICIONES.map((exp) => (
                  <option key={exp} value={exp}>
                    {exp}
                  </option>
                ))}
              </Select>
            </>
          )}

          <Select
            label="Género"
            value={form.genero}
            onChange={(e) => set("genero", e.target.value as Genero)}
            required
            disabled={disabled}
          >
            <option value="M">Masculino (M)</option>
            <option value="F">Femenino (F)</option>
            <option value="otro">Otro</option>
          </Select>

          <Input
            label="Fecha de Nacimiento"
            type="date"
            value={form.fecha_nacimiento}
            onChange={(e) => set("fecha_nacimiento", e.target.value)}
            disabled={disabled}
          />

          <Input
            label="Nacionalidad"
            value={form.nacionalidad}
            onChange={(e) => set("nacionalidad", e.target.value)}
            required
            disabled={disabled}
          />
        </div>
      </div>

      <div>
        <p className="mb-2 text-xs font-bold uppercase tracking-wider text-gray-500">
          2. Contacto y Domicilio
        </p>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Input
            label="Celular"
            value={form.celular}
            onChange={(e) => set("celular", e.target.value)}
            disabled={disabled}
            placeholder="71234567"
          />
          <Input
            label="Celular Alternativo"
            value={form.celular_alternativo}
            onChange={(e) => set("celular_alternativo", e.target.value)}
            disabled={disabled}
          />
          <Input
            label="Correo Personal"
            type="email"
            value={form.email_personal}
            onChange={(e) => set("email_personal", e.target.value)}
            disabled={disabled}
            placeholder="nombre@ejemplo.com"
          />
          <Input
            label="Dirección"
            value={form.direccion}
            onChange={(e) => set("direccion", e.target.value)}
            disabled={disabled}
          />
        </div>
      </div>

      <div>
        <p className="mb-2 text-xs font-bold uppercase tracking-wider text-gray-500">
          3. Datos Bancarios (CHECK personas_cuenta_bancaria_chk)
        </p>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <Input
            label="Banco"
            value={form.banco}
            onChange={(e) => set("banco", e.target.value)}
            disabled={disabled}
            placeholder="Ej. BNB / Unión"
          />
          <Input
            label="Nro. Cuenta"
            value={form.nro_cuenta}
            onChange={(e) => set("nro_cuenta", e.target.value)}
            disabled={disabled}
            placeholder="Solo si hay banco"
          />
          <Select
            label="Tipo de Cuenta"
            value={form.tipo_cuenta}
            onChange={(e) => set("tipo_cuenta", e.target.value as TipoCuenta | "")}
            disabled={disabled}
          >
            <option value="">Sin cuenta</option>
            <option value="ahorro">Ahorro</option>
            <option value="corriente">Corriente</option>
          </Select>
        </div>
      </div>

      <div>
        <p className="mb-2 text-xs font-bold uppercase tracking-wider text-gray-500">
          4. Contacto de Emergencia
        </p>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <Input
            label="Nombre"
            value={form.emergencia_nombre}
            onChange={(e) => set("emergencia_nombre", e.target.value)}
            disabled={disabled}
          />
          <Input
            label="Celular"
            value={form.emergencia_celular}
            onChange={(e) => set("emergencia_celular", e.target.value)}
            disabled={disabled}
          />
          <Input
            label="Parentesco"
            value={form.emergencia_parentesco}
            onChange={(e) => set("emergencia_parentesco", e.target.value)}
            disabled={disabled}
            placeholder="Madre / Esposo / ..."
          />
        </div>
      </div>
    </div>
  );
}
