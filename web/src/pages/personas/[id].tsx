"use client";

import Link from "next/link";
import { useRouter } from "next/router";
import { useCallback, useEffect, useMemo, useState } from "react";
import AppLayout from "@/components/layout/AppLayout";
import { useAuth } from "@/contexts/AuthContext";
import Alert from "@/components/ui/Alert";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import Select from "@/components/ui/Select";
import PageLoader from "@/components/ui/PageLoader";
import { HojaFormulario } from "@/components/ui/HojaFormulario";
import { ModalConfirmacion } from "@/components/ui/ModalConfirmacion";
import { Badge } from "@/components/ui/Badge";
import { cn } from "@/utils/cn";
import {
  PersonaFormFields,
  type PersonaFormState,
} from "@/components/rrhh/PersonaFormFields";
import type {
  AsignacionLaboral,
  CatalogosBundle,
  Compensacion,
  MotivoFin,
  PageWithLayout,
  Persona,
} from "@/types";

type LegajoTab = "datos" | "asignaciones" | "compensaciones";

function personaToForm(p: Persona): PersonaFormState {
  return {
    primer_nombre: p.primer_nombre,
    segundo_nombre: p.segundo_nombre ?? "",
    apellido_paterno: p.apellido_paterno,
    apellido_materno: p.apellido_materno ?? "",
    tipo_documento_identidad: p.tipo_documento_identidad,
    nro_documento: p.nro_documento,
    ci_complemento: p.ci_complemento ?? "",
    ci_expedicion: p.ci_expedicion ?? "",
    nacionalidad: p.nacionalidad,
    fecha_nacimiento: p.fecha_nacimiento ?? "",
    genero: p.genero,
    celular: p.celular ?? "",
    celular_alternativo: p.celular_alternativo ?? "",
    email_personal: p.email_personal ?? "",
    direccion: p.direccion ?? "",
    banco: p.banco ?? "",
    nro_cuenta: p.nro_cuenta ?? "",
    tipo_cuenta: p.tipo_cuenta ?? "",
    emergencia_nombre: p.emergencia_nombre ?? "",
    emergencia_celular: p.emergencia_celular ?? "",
    emergencia_parentesco: p.emergencia_parentesco ?? "",
  };
}

const PersonaDetallePage: PageWithLayout = () => {
  const router = useRouter();
  const { user } = useAuth();
  const personaId = typeof router.query.id === "string" ? router.query.id : null;

  const canEditPersona = user?.permisos.includes("personas:gestionar") ?? false;
  const canManageAsig = user?.permisos.includes("asignaciones:gestionar") ?? false;
  const canManageComp = user?.permisos.includes("compensaciones:gestionar") ?? false;
  const canAnularComp = user?.permisos.includes("compensaciones:anular") ?? false;

  const [tab, setTab] = useState<LegajoTab>("datos");
  const [persona, setPersona] = useState<Persona | null>(null);
  const [form, setForm] = useState<PersonaFormState | null>(null);
  const [asignaciones, setAsignaciones] = useState<AsignacionLaboral[]>([]);
  const [compensaciones, setCompensaciones] = useState<Compensacion[]>([]);
  const [catalogos, setCatalogos] = useState<CatalogosBundle | null>(null);
  const [loading, setLoading] = useState(true);
  const [savingDatos, setSavingDatos] = useState(false);
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; text: string; rule?: string } | null>(null);

  // Nueva asignación
  const [asigOpen, setAsigOpen] = useState(false);
  const [asigSubmitting, setAsigSubmitting] = useState(false);
  const [asigCargoId, setAsigCargoId] = useState("");
  const [asigSucursalId, setAsigSucursalId] = useState("");
  const [asigDeptoId, setAsigDeptoId] = useState("");
  const [asigAreaId, setAsigAreaId] = useState("");
  const [asigRelacion, setAsigRelacion] = useState("dependiente");
  const [asigJornada, setAsigJornada] = useState("tiempo_completo");
  const [asigModalidad, setAsigModalidad] = useState("presencial");
  const [asigFrecuencia, setAsigFrecuencia] = useState("mensual");
  const [asigInicio, setAsigInicio] = useState(new Date().toISOString().slice(0, 10));
  const [incluirComp, setIncluirComp] = useState(true);
  const [asigSueldo, setAsigSueldo] = useState("");
  const [asigTipoPago, setAsigTipoPago] = useState("fijo");

  // Finalizar asignación
  const [finTarget, setFinTarget] = useState<AsignacionLaboral | null>(null);
  const [finFecha, setFinFecha] = useState(new Date().toISOString().slice(0, 10));
  const [finMotivo, setFinMotivo] = useState<MotivoFin>("renuncia");
  const [finNota, setFinNota] = useState("");
  const [cerrarCompAuto, setCerrarCompAuto] = useState(true);
  const [finSubmitting, setFinSubmitting] = useState(false);

  // Compensaciones
  const [mostrarAnuladas, setMostrarAnuladas] = useState(true);
  const [compOpen, setCompOpen] = useState(false);
  const [compAsigId, setCompAsigId] = useState("");
  const [compSueldo, setCompSueldo] = useState("");
  const [compMoneda, setCompMoneda] = useState("BOB");
  const [compTipoPago, setCompTipoPago] = useState("fijo");
  const [compInicio, setCompInicio] = useState(new Date().toISOString().slice(0, 10));
  const [compMotivo, setCompMotivo] = useState("");
  const [compReemplazar, setCompReemplazar] = useState(true);
  const [compSubmitting, setCompSubmitting] = useState(false);

  // Cerrar compensación vigente
  const [closeCompTarget, setCloseCompTarget] = useState<Compensacion | null>(null);
  const [closeCompFecha, setCloseCompFecha] = useState(new Date().toISOString().slice(0, 10));
  const [closeCompMotivo, setCloseCompMotivo] = useState("");
  const [closeCompSubmitting, setCloseCompSubmitting] = useState(false);

  // Anular compensación lógicamente
  const [anularTarget, setAnularTarget] = useState<Compensacion | null>(null);
  const [anularSubmitting, setAnularSubmitting] = useState(false);

  const [reloadTick, setReloadTick] = useState(0);
  const loadAll = useCallback(() => {
    setReloadTick((n) => n + 1);
  }, []);

  useEffect(() => {
    if (!personaId) return;
    let active = true;
    async function load() {
      try {
        const [detailRes, catRes] = await Promise.all([
          fetch(`/api/rrhh/personas/${personaId}`),
          fetch("/api/rrhh/catalogos"),
        ]);
        if (!detailRes.ok) {
          const body = (await detailRes.json().catch(() => ({}))) as { error?: string };
          throw new Error(body.error ?? "No se pudo cargar el legajo");
        }
        const detail = (await detailRes.json()) as {
          persona: Persona;
          asignaciones: AsignacionLaboral[];
          compensaciones: Compensacion[];
        };
        if (!active) return;
        setPersona(detail.persona);
        setForm(personaToForm(detail.persona));
        setAsignaciones(detail.asignaciones);
        setCompensaciones(detail.compensaciones);

        if (catRes.ok) {
          const cat = (await catRes.json()) as CatalogosBundle;
          if (active) setCatalogos(cat);
        }
      } catch (err: unknown) {
        if (active) {
          setFeedback({ type: "error", text: err instanceof Error ? err.message : "Error cargando legajo" });
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, [personaId, reloadTick]);

  // Áreas filtradas por el departamento elegido (refleja la FK compuesta asignaciones_area_departamento_fk)
  const areasDelDepartamento = useMemo(() => {
    if (!catalogos || !asigDeptoId) return [];
    const deptoNum = Number(asigDeptoId);
    return catalogos.areas.filter((a) => a.departamento_id === deptoNum && a.activo);
  }, [catalogos, asigDeptoId]);

  const asignacionesActivas = useMemo(
    () => asignaciones.filter((a) => a.fecha_fin === null && a.estado === "activo"),
    [asignaciones]
  );

  const asigMap = useMemo(() => new Map(asignaciones.map((a) => [a.id, a])), [asignaciones]);

  const compensacionesVisibles = useMemo(
    () => (mostrarAnuladas ? compensaciones : compensaciones.filter((c) => c.anulado_en === null)),
    [compensaciones, mostrarAnuladas]
  );

  const handleSaveDatos = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form || !personaId) return;
    setSavingDatos(true);
    setFeedback(null);
    try {
      const res = await fetch(`/api/rrhh/personas/${personaId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const json = (await res.json()) as Persona & { error?: string; sqlRule?: string };
      if (!res.ok) {
        setFeedback({ type: "error", text: json.error ?? "No se pudieron guardar los datos", rule: json.sqlRule });
        return;
      }
      setFeedback({ type: "success", text: "Datos personales actualizados en PostgreSQL." });
      await loadAll();
    } catch {
      setFeedback({ type: "error", text: "Error de conexión al guardar datos." });
    } finally {
      setSavingDatos(false);
    }
  };

  const handleCrearAsignacion = async () => {
    if (!personaId) return;
    setAsigSubmitting(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/rrhh/asignaciones", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          persona_id: Number(personaId),
          cargo_id: Number(asigCargoId),
          sucursal_id: Number(asigSucursalId),
          departamento_id: Number(asigDeptoId),
          area_id: asigAreaId ? Number(asigAreaId) : null,
          tipo_relacion: asigRelacion,
          tipo_jornada: asigJornada,
          modalidad_trabajo: asigModalidad,
          frecuencia_pago: asigFrecuencia,
          fecha_inicio: asigInicio,
          incluir_compensacion: incluirComp,
          sueldo_base: asigSueldo,
          tipo_pago: asigTipoPago,
        }),
      });
      const json = (await res.json()) as { error?: string; sqlRule?: string };
      if (!res.ok) {
        setFeedback({ type: "error", text: json.error ?? "Error al crear asignación", rule: json.sqlRule });
        return;
      }
      setAsigOpen(false);
      setFeedback({ type: "success", text: "Asignación laboral registrada correctamente." });
      await loadAll();
    } catch {
      setFeedback({ type: "error", text: "Error de conexión al crear asignación." });
    } finally {
      setAsigSubmitting(false);
    }
  };

  const handleFinalizarAsignacion = async () => {
    if (!finTarget) return;
    setFinSubmitting(true);
    setFeedback(null);
    try {
      const res = await fetch(`/api/rrhh/asignaciones/${finTarget.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          accion: "finalizar",
          fecha_fin: finFecha,
          motivo_fin: finMotivo,
          nota_fin: finNota,
          cerrar_compensacion_vigente: cerrarCompAuto,
        }),
      });
      const json = (await res.json()) as { error?: string; sqlRule?: string };
      if (!res.ok) {
        setFeedback({ type: "error", text: json.error ?? "No se pudo finalizar", rule: json.sqlRule });
        return;
      }
      setFinTarget(null);
      setFeedback({ type: "success", text: "Asignación laboral finalizada y conservada en el historial." });
      await loadAll();
    } catch {
      setFeedback({ type: "error", text: "Error de conexión al finalizar asignación." });
    } finally {
      setFinSubmitting(false);
    }
  };

  const handleCrearCompensacion = async () => {
    setCompSubmitting(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/rrhh/compensaciones", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          asignacion_laboral_id: Number(compAsigId),
          sueldo_base: Number(compSueldo),
          moneda: compMoneda,
          tipo_pago: compTipoPago,
          fecha_inicio: compInicio,
          motivo_cambio: compMotivo,
          reemplazar_vigente: compReemplazar,
        }),
      });
      const json = (await res.json()) as { error?: string; sqlRule?: string };
      if (!res.ok) {
        setFeedback({ type: "error", text: json.error ?? "No se pudo registrar compensación", rule: json.sqlRule });
        return;
      }
      setCompOpen(false);
      setFeedback({ type: "success", text: "Nueva compensación registrada en el historial salarial." });
      await loadAll();
    } catch {
      setFeedback({ type: "error", text: "Error de conexión al registrar compensación." });
    } finally {
      setCompSubmitting(false);
    }
  };

  const handleCerrarCompensacion = async () => {
    if (!closeCompTarget) return;
    setCloseCompSubmitting(true);
    setFeedback(null);
    try {
      const res = await fetch(`/api/rrhh/compensaciones/${closeCompTarget.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fecha_fin: closeCompFecha,
          motivo_cambio: closeCompMotivo || closeCompTarget.motivo_cambio,
        }),
      });
      const json = (await res.json()) as { error?: string; sqlRule?: string };
      if (!res.ok) {
        setFeedback({ type: "error", text: json.error ?? "No se pudo cerrar", rule: json.sqlRule });
        return;
      }
      setCloseCompTarget(null);
      setFeedback({ type: "success", text: "Vigencia salarial cerrada correctamente." });
      await loadAll();
    } catch {
      setFeedback({ type: "error", text: "Error de conexión al cerrar compensación." });
    } finally {
      setCloseCompSubmitting(false);
    }
  };

  const handleAnularCompensacion = async () => {
    if (!anularTarget) return;
    setAnularSubmitting(true);
    setFeedback(null);
    try {
      const res = await fetch(`/api/rrhh/compensaciones/${anularTarget.id}`, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ motivo_cambio: "Anulado desde gestión RRHH por error de carga" }),
      });
      const json = (await res.json()) as { error?: string; sqlRule?: string };
      if (!res.ok) {
        setFeedback({ type: "error", text: json.error ?? "No se pudo anular", rule: json.sqlRule });
        setAnularTarget(null);
        return;
      }
      setAnularTarget(null);
      setFeedback({
        type: "success",
        text: "Compensación anulada lógicamente (anulado_en + anulado_por). El registro permanece para auditoría.",
      });
      await loadAll();
    } catch {
      setFeedback({ type: "error", text: "Error de conexión al anular compensación." });
    } finally {
      setAnularSubmitting(false);
    }
  };

  if (loading) return <PageLoader />;
  if (!persona || !form) {
    return (
      <div className="space-y-4">
        <Alert state="error">No se encontró la persona solicitada.</Alert>
        <Link href="/personas" className="text-sm font-bold text-primary-600 hover:underline">
          ← Volver al directorio
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col justify-between gap-3 rounded-card bg-white p-5 shadow-card sm:flex-row sm:items-center">
        <div>
          <Link href="/personas" className="text-xs font-semibold text-primary-600 hover:underline">
            ← Volver a Personal
          </Link>
          <h1 className="mt-1 text-xl font-extrabold text-gray-900">{persona.nombre_completo}</h1>
          <p className="font-mono text-xs text-gray-500">
            ID #{persona.id} · {persona.tipo_documento_identidad.toUpperCase()}: {persona.nro_documento}
            {persona.ci_complemento ? `-${persona.ci_complemento}` : ""}
            {persona.ci_expedicion ? ` (${persona.ci_expedicion})` : ""}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Badge tone={asignacionesActivas.length > 0 ? "green" : "amber"}>
            {asignacionesActivas.length} asignación(es) vigente(s)
          </Badge>
          {persona.usuario_id && <Badge tone="blue">Cuenta web vinculada</Badge>}
        </div>
      </div>

      {feedback && (
        <Alert state={feedback.type} onClose={() => setFeedback(null)}>
          <p>{feedback.text}</p>
          {feedback.rule && <p className="mt-1 font-mono text-xs opacity-80">Regla BD: {feedback.rule}</p>}
        </Alert>
      )}

      <div className="flex gap-1 border-b border-gray-200">
        {(
          [
            { id: "datos", label: "Datos Personales" },
            { id: "asignaciones", label: `Asignaciones Laborales (${asignaciones.length})` },
            { id: "compensaciones", label: `Compensaciones (${compensaciones.length})` },
          ] as { id: LegajoTab; label: string }[]
        ).map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={cn(
              "-mb-px border-b-2 px-4 py-2.5 text-sm font-semibold transition-colors",
              tab === t.id
                ? "border-primary-600 text-primary-700"
                : "border-transparent text-gray-500 hover:text-gray-800"
            )}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === "datos" && (
        <form onSubmit={(e) => void handleSaveDatos(e)} className="space-y-5 rounded-card bg-white p-6 shadow-card">
          <div className="rounded-xl border border-blue-200 bg-blue-50/70 px-4 py-2.5 text-xs text-blue-900">
            Columna calculada: <span className="font-mono font-bold">nombre_completo</span> es{" "}
            <span className="font-mono">GENERATED ALWAYS AS (...) STORED</span> en PostgreSQL; el frontend nunca la escribe directamente.
          </div>

          <PersonaFormFields form={form} onChange={setForm} disabled={!canEditPersona || savingDatos} />

          {canEditPersona && (
            <div className="flex justify-end border-t border-gray-100 pt-4">
              <Button type="submit" isLoading={savingDatos}>
                Guardar Cambios del Legajo
              </Button>
            </div>
          )}
        </form>
      )}

      {tab === "asignaciones" && (
        <div className="space-y-4">
          <div className="flex flex-col justify-between gap-3 rounded-xl border border-blue-200 bg-blue-50/70 px-4 py-3 text-xs text-blue-900 sm:flex-row sm:items-center">
            <div>
              <strong>Reglas 3FN activas:</strong> A lo sumo 1 asignación vigente por{" "}
              <span className="font-mono">(persona_id, tipo_relacion)</span> y FK compuesta{" "}
              <span className="font-mono">(area_id, departamento_id)</span>.
            </div>
            {canManageAsig && (
              <Button
                size="sm"
                onClick={() => {
                  setAsigCargoId("");
                  setAsigSucursalId("");
                  setAsigDeptoId("");
                  setAsigAreaId("");
                  setAsigSueldo("");
                  setAsigOpen(true);
                }}
              >
                + Nueva Asignación
              </Button>
            )}
          </div>

          {asignaciones.length === 0 ? (
            <div className="rounded-card bg-white p-8 text-center text-sm text-gray-500 shadow-card">
              Esta persona aún no tiene asignaciones laborales registradas.
            </div>
          ) : (
            <div className="space-y-3">
              {asignaciones.map((a) => {
                const vigente = a.fecha_fin === null && a.estado === "activo";
                return (
                  <div key={a.id} className="rounded-card bg-white p-5 shadow-card">
                    <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-base font-bold text-gray-900">{a.cargo_nombre}</h3>
                          <Badge tone={vigente ? "green" : "gray"}>{vigente ? "Vigente" : "Finalizada"}</Badge>
                          <Badge tone="blue">{a.tipo_relacion}</Badge>
                          <Badge tone="purple">{a.modalidad_trabajo}</Badge>
                        </div>
                        <p className="mt-1 text-sm text-gray-700">
                          {a.departamento_nombre}
                          {a.area_nombre ? ` · ${a.area_nombre}` : ""} — <strong>{a.sucursal_nombre}</strong>
                        </p>
                        <p className="mt-1 font-mono text-xs text-gray-500">
                          Vigencia: {a.fecha_inicio} → {a.fecha_fin ?? "Actualidad"} · Jornada: {a.tipo_jornada} · Pago: {a.frecuencia_pago}
                        </p>
                        {a.motivo_fin && (
                          <p className="mt-1 text-xs text-red-700">
                            Motivo fin: <strong>{a.motivo_fin}</strong>
                            {a.nota_fin ? ` (${a.nota_fin})` : ""}
                          </p>
                        )}
                      </div>

                      {vigente && canManageAsig && (
                        <Button
                          variant="danger"
                          size="sm"
                          onClick={() => {
                            setFinTarget(a);
                            setFinFecha(new Date().toISOString().slice(0, 10));
                            setFinMotivo("renuncia");
                            setFinNota("");
                            setCerrarCompAuto(true);
                          }}
                        >
                          Finalizar Asignación
                        </Button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {tab === "compensaciones" && (
        <div className="space-y-4">
          <div className="flex flex-col justify-between gap-3 rounded-xl border border-blue-200 bg-blue-50/70 px-4 py-3 text-xs text-blue-900 sm:flex-row sm:items-center">
            <div>
              <strong>Historial Salarial Inmutable (ADR-002):</strong> El trigger{" "}
              <span className="font-mono">compensaciones_historial_inmutable</span> impide cambiar monto o fecha de inicio; los errores se corrigen mediante anulación lógica.
            </div>
            <div className="flex items-center gap-3">
              <label className="flex items-center gap-1.5 text-xs font-semibold">
                <input
                  type="checkbox"
                  checked={mostrarAnuladas}
                  onChange={(e) => setMostrarAnuladas(e.target.checked)}
                  className="h-3.5 w-3.5 rounded"
                />
                Mostrar anuladas
              </label>
              {canManageComp && asignacionesActivas.length > 0 && (
                <Button
                  size="sm"
                  onClick={() => {
                    setCompAsigId(String(asignacionesActivas[0].id));
                    setCompSueldo("");
                    setCompMotivo("");
                    setCompReemplazar(true);
                    setCompOpen(true);
                  }}
                >
                  + Registrar Compensación
                </Button>
              )}
            </div>
          </div>

          <div className="overflow-hidden rounded-card bg-white shadow-card">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-gray-200 bg-gray-50 text-xs uppercase text-gray-500">
                  <tr>
                    <th className="px-4 py-3">Asignación</th>
                    <th className="px-4 py-3">Sueldo Base</th>
                    <th className="px-4 py-3">Tipo Pago</th>
                    <th className="px-4 py-3">Vigencia</th>
                    <th className="px-4 py-3">Motivo</th>
                    <th className="px-4 py-3">Estado</th>
                    <th className="px-4 py-3 text-right">Acciones</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {compensacionesVisibles.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="px-4 py-8 text-center text-gray-500">
                        No hay registros de compensaciones.
                      </td>
                    </tr>
                  ) : (
                    compensacionesVisibles.map((c) => {
                      const asig = asigMap.get(c.asignacion_laboral_id);
                      const isAnulada = c.anulado_en !== null;
                      const isVigente = !isAnulada && c.fecha_fin === null;

                      return (
                        <tr key={c.id} className={isAnulada ? "bg-red-50/40 opacity-75" : undefined}>
                          <td className="px-4 py-3 text-xs">
                            <p className="font-semibold text-gray-900">{asig?.cargo_nombre ?? `Asig #${c.asignacion_laboral_id}`}</p>
                            <p className="text-gray-500">{asig?.tipo_relacion}</p>
                          </td>
                          <td className={cn("px-4 py-3 font-mono font-bold", isAnulada ? "line-through text-gray-500" : "text-gray-900")}>
                            {c.moneda} {Number(c.sueldo_base).toLocaleString("es-BO", { minimumFractionDigits: 2 })}
                          </td>
                          <td className="px-4 py-3 capitalize text-gray-700">{c.tipo_pago}</td>
                          <td className="px-4 py-3 font-mono text-xs text-gray-600">
                            {c.fecha_inicio} → {c.fecha_fin ?? "Vigente"}
                          </td>
                          <td className="px-4 py-3 text-xs text-gray-600">{c.motivo_cambio ?? "—"}</td>
                          <td className="px-4 py-3">
                            {isAnulada ? (
                              <Badge tone="red">Anulada</Badge>
                            ) : isVigente ? (
                              <Badge tone="green">Vigente</Badge>
                            ) : (
                              <Badge tone="gray">Histórica</Badge>
                            )}
                          </td>
                          <td className="px-4 py-3 text-right">
                            <div className="inline-flex gap-3">
                              {isVigente && canManageComp && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setCloseCompTarget(c);
                                    setCloseCompFecha(new Date().toISOString().slice(0, 10));
                                    setCloseCompMotivo(c.motivo_cambio ?? "");
                                  }}
                                  className="text-xs font-semibold text-amber-700 hover:underline"
                                >
                                  Cerrar
                                </button>
                              )}
                              {!isAnulada && canAnularComp && (
                                <button
                                  type="button"
                                  onClick={() => setAnularTarget(c)}
                                  className="text-xs font-semibold text-red-600 hover:underline"
                                >
                                  Anular
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Hoja: Nueva Asignación */}
      <HojaFormulario
        abierta={asigOpen}
        titulo="Nueva Asignación Laboral"
        subtitulo="Departamento → Área filtrada por FK compuesta"
        bloqueada={asigSubmitting}
        onEnviar={() => void handleCrearAsignacion()}
        onCerrar={() => setAsigOpen(false)}
        pie={
          <>
            <Button type="button" variant="secondary" onClick={() => setAsigOpen(false)} className="flex-1">
              Cancelar
            </Button>
            <Button type="submit" isLoading={asigSubmitting} className="flex-1">
              Registrar Asignación
            </Button>
          </>
        }
      >
        <Select label="Cargo" value={asigCargoId} onChange={(e) => setAsigCargoId(e.target.value)} required>
          <option value="">Seleccionar cargo...</option>
          {(catalogos?.cargos ?? []).filter((c) => c.activo).map((c) => (
            <option key={c.id} value={c.id}>
              {c.nombre}
            </option>
          ))}
        </Select>

        <Select label="Sucursal" value={asigSucursalId} onChange={(e) => setAsigSucursalId(e.target.value)} required>
          <option value="">Seleccionar sucursal...</option>
          {(catalogos?.sucursales ?? []).filter((s) => s.activo).map((s) => (
            <option key={s.id} value={s.id}>
              {s.nombre} ({s.ciudad})
            </option>
          ))}
        </Select>

        <Select
          label="Departamento"
          value={asigDeptoId}
          onChange={(e) => {
            setAsigDeptoId(e.target.value);
            setAsigAreaId("");
          }}
          required
        >
          <option value="">Seleccionar departamento...</option>
          {(catalogos?.departamentos ?? []).filter((d) => d.activo).map((d) => (
            <option key={d.id} value={d.id}>
              {d.nombre}
            </option>
          ))}
        </Select>

        <Select label="Área (opcional)" value={asigAreaId} onChange={(e) => setAsigAreaId(e.target.value)}>
          <option value="">Sin área específica</option>
          {areasDelDepartamento.map((a) => (
            <option key={a.id} value={a.id}>
              {a.nombre}
            </option>
          ))}
        </Select>

        <div className="grid grid-cols-2 gap-3">
          <Select label="Tipo Relación" value={asigRelacion} onChange={(e) => setAsigRelacion(e.target.value)} required>
            <option value="dependiente">Dependiente</option>
            <option value="freelance">Freelance</option>
            <option value="contrato_servicio">Contrato Servicio</option>
            <option value="pasantia">Pasantía</option>
          </Select>
          <Select label="Jornada" value={asigJornada} onChange={(e) => setAsigJornada(e.target.value)} required>
            <option value="tiempo_completo">Tiempo completo</option>
            <option value="medio_tiempo">Medio tiempo</option>
            <option value="por_horas">Por horas</option>
          </Select>
          <Select label="Modalidad" value={asigModalidad} onChange={(e) => setAsigModalidad(e.target.value)} required>
            <option value="presencial">Presencial</option>
            <option value="remoto">Remoto</option>
            <option value="hibrido">Híbrido</option>
          </Select>
          <Select label="Frecuencia Pago" value={asigFrecuencia} onChange={(e) => setAsigFrecuencia(e.target.value)} required>
            <option value="mensual">Mensual</option>
            <option value="quincenal">Quincenal</option>
          </Select>
        </div>

        <Input label="Fecha Inicio" type="date" value={asigInicio} onChange={(e) => setAsigInicio(e.target.value)} required />

        <div className="rounded-xl border border-gray-200 bg-gray-50 p-3 space-y-3">
          <label className="flex items-center gap-2 text-xs font-bold text-gray-800">
            <input
              type="checkbox"
              checked={incluirComp}
              onChange={(e) => setIncluirComp(e.target.checked)}
              className="h-4 w-4 rounded"
            />
            Registrar compensación salarial inicial
          </label>
          {incluirComp && (
            <div className="grid grid-cols-2 gap-3">
              <Input
                label="Sueldo Base (BOB)"
                type="number"
                min="0"
                step="0.01"
                value={asigSueldo}
                onChange={(e) => setAsigSueldo(e.target.value)}
                required
              />
              <Select label="Tipo de Pago" value={asigTipoPago} onChange={(e) => setAsigTipoPago(e.target.value)}>
                <option value="fijo">Fijo</option>
                <option value="mixto">Mixto</option>
                <option value="comisionista">Comisionista</option>
              </Select>
            </div>
          )}
        </div>
      </HojaFormulario>

      {/* Hoja: Finalizar Asignación */}
      <HojaFormulario
        abierta={finTarget !== null}
        titulo="Finalizar Asignación Laboral"
        subtitulo={finTarget?.cargo_nombre}
        bloqueada={finSubmitting}
        onEnviar={() => void handleFinalizarAsignacion()}
        onCerrar={() => setFinTarget(null)}
        pie={
          <>
            <Button type="button" variant="secondary" onClick={() => setFinTarget(null)} className="flex-1">
              Cancelar
            </Button>
            <Button type="submit" variant="danger" isLoading={finSubmitting} className="flex-1">
              Confirmar Baja
            </Button>
          </>
        }
      >
        <Input label="Fecha de Fin" type="date" value={finFecha} onChange={(e) => setFinFecha(e.target.value)} required />
        <Select label="Motivo de Fin" value={finMotivo} onChange={(e) => setFinMotivo(e.target.value as MotivoFin)} required>
          <option value="renuncia">Renuncia</option>
          <option value="despido">Despido</option>
          <option value="fin_contrato">Fin de contrato</option>
          <option value="jubilacion">Jubilación</option>
          <option value="mutuo_acuerdo">Mutuo acuerdo</option>
          <option value="abandono">Abandono</option>
          <option value="otro">Otro (requiere nota)</option>
        </Select>
        <Input
          label="Nota Explicativa"
          value={finNota}
          onChange={(e) => setFinNota(e.target.value)}
          required={finMotivo === "otro"}
          placeholder={finMotivo === "otro" ? "Obligatoria cuando el motivo es 'otro'" : "Opcional"}
        />
        <label className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
          <input
            type="checkbox"
            checked={cerrarCompAuto}
            onChange={(e) => setCerrarCompAuto(e.target.checked)}
            className="mt-0.5 h-4 w-4 rounded"
          />
          <span>
            Cerrar automáticamente la compensación vigente con esta misma fecha fin (requerido por el trigger{" "}
            <span className="font-mono font-bold">asignaciones_compensaciones_chk</span>).
          </span>
        </label>
      </HojaFormulario>

      {/* Hoja: Nueva Compensación */}
      <HojaFormulario
        abierta={compOpen}
        titulo="Registrar Compensación / Incremento"
        subtitulo="Tabla rrhh.compensaciones"
        bloqueada={compSubmitting}
        onEnviar={() => void handleCrearCompensacion()}
        onCerrar={() => setCompOpen(false)}
        pie={
          <>
            <Button type="button" variant="secondary" onClick={() => setCompOpen(false)} className="flex-1">
              Cancelar
            </Button>
            <Button type="submit" isLoading={compSubmitting} className="flex-1">
              Registrar
            </Button>
          </>
        }
      >
        <Select label="Asignación Vigente" value={compAsigId} onChange={(e) => setCompAsigId(e.target.value)} required>
          {asignacionesActivas.map((a) => (
            <option key={a.id} value={a.id}>
              {a.cargo_nombre} ({a.tipo_relacion})
            </option>
          ))}
        </Select>
        <div className="grid grid-cols-2 gap-3">
          <Input
            label="Sueldo Base"
            type="number"
            min="0"
            step="0.01"
            value={compSueldo}
            onChange={(e) => setCompSueldo(e.target.value)}
            required
          />
          <Input label="Moneda (ISO)" value={compMoneda} onChange={(e) => setCompMoneda(e.target.value.toUpperCase())} maxLength={3} required />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Select label="Tipo de Pago" value={compTipoPago} onChange={(e) => setCompTipoPago(e.target.value)}>
            <option value="fijo">Fijo</option>
            <option value="mixto">Mixto</option>
            <option value="comisionista">Comisionista</option>
          </Select>
          <Input label="Fecha de Inicio" type="date" value={compInicio} onChange={(e) => setCompInicio(e.target.value)} required />
        </div>
        <Input
          label="Motivo del Cambio"
          value={compMotivo}
          onChange={(e) => setCompMotivo(e.target.value)}
          placeholder="Ej. Incremento salarial anual"
        />
        <label className="flex items-start gap-2 rounded-xl border border-gray-200 bg-gray-50 p-3 text-xs text-gray-700">
          <input
            type="checkbox"
            checked={compReemplazar}
            onChange={(e) => setCompReemplazar(e.target.checked)}
            className="mt-0.5 h-4 w-4 rounded"
          />
          <span>
            Cerrar automáticamente la compensación vigente previa (evita conflicto con{" "}
            <span className="font-mono font-bold">compensaciones_vigente_uidx</span>).
          </span>
        </label>
      </HojaFormulario>

      {/* Hoja: Cerrar Compensación */}
      <HojaFormulario
        abierta={closeCompTarget !== null}
        titulo="Cerrar Vigencia Salarial"
        subtitulo="Solo fecha_fin y motivo_cambio son editables por el trigger de inmutabilidad"
        bloqueada={closeCompSubmitting}
        onEnviar={() => void handleCerrarCompensacion()}
        onCerrar={() => setCloseCompTarget(null)}
        pie={
          <>
            <Button type="button" variant="secondary" onClick={() => setCloseCompTarget(null)} className="flex-1">
              Cancelar
            </Button>
            <Button type="submit" isLoading={closeCompSubmitting} className="flex-1">
              Cerrar Vigencia
            </Button>
          </>
        }
      >
        <Input label="Fecha de Fin" type="date" value={closeCompFecha} onChange={(e) => setCloseCompFecha(e.target.value)} required />
        <Input label="Motivo" value={closeCompMotivo} onChange={(e) => setCloseCompMotivo(e.target.value)} />
      </HojaFormulario>

      {/* Modal: Anulación Lógica */}
      <ModalConfirmacion
        abierto={anularTarget !== null}
        titulo="Anular Compensación Lógicamente"
        confirmLabel="Anular Registro"
        cargando={anularSubmitting}
        onConfirmar={() => void handleAnularCompensacion()}
        onCancelar={() => setAnularTarget(null)}
      >
        <p>
          ¿Confirmás anular lógicamente el sueldo de{" "}
          <strong>
            {anularTarget?.moneda} {anularTarget?.sueldo_base}
          </strong>
          ?
        </p>
        <p className="text-xs text-gray-500">
          No se ejecutará un <span className="font-mono">DELETE</span> físico. PostgreSQL registrará{" "}
          <span className="font-mono">anulado_en</span> y <span className="font-mono">anulado_por</span> para conservar la trazabilidad de auditoría.
        </p>
      </ModalConfirmacion>
    </div>
  );
};

PersonaDetallePage.getLayout = (page) => <AppLayout>{page}</AppLayout>;

export default PersonaDetallePage;
