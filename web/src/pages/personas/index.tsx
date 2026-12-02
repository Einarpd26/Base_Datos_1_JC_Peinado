"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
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
import {
  EMPTY_PERSONA_FORM,
  PersonaFormFields,
  type PersonaFormState,
} from "@/components/rrhh/PersonaFormFields";
import type { CatalogosBundle, PageWithLayout, PersonaListado } from "@/types";

const DOC_LABEL: Record<string, string> = {
  ci: "CI",
  carnet_extranjeria: "CE",
  pasaporte: "Pasaporte",
};

const RELACION_LABEL: Record<string, string> = {
  dependiente: "Dependiente",
  freelance: "Freelance",
  contrato_servicio: "Servicio",
  pasantia: "Pasantía",
};

const PersonasPage: PageWithLayout = () => {
  const { user } = useAuth();
  const canManage = user?.permisos.includes("personas:gestionar") ?? false;

  const [personas, setPersonas] = useState<PersonaListado[]>([]);
  const [catalogos, setCatalogos] = useState<CatalogosBundle | null>(null);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; text: string; rule?: string } | null>(null);

  const [search, setSearch] = useState("");
  const [sucursalId, setSucursalId] = useState("");
  const [departamentoId, setDepartamentoId] = useState("");
  const [cargoId, setCargoId] = useState("");
  const [estadoLaboral, setEstadoLaboral] = useState("todos");

  const [createOpen, setCreateOpen] = useState(false);
  const [form, setForm] = useState<PersonaFormState>(EMPTY_PERSONA_FORM);
  const [submitting, setSubmitting] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<PersonaListado | null>(null);
  const [deleting, setDeleting] = useState(false);

  const [reloadTick, setReloadTick] = useState(0);
  const loadData = useCallback(() => {
    setReloadTick((n) => n + 1);
  }, []);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const params = new URLSearchParams();
        if (search.trim()) params.set("search", search.trim());
        if (sucursalId) params.set("sucursal_id", sucursalId);
        if (departamentoId) params.set("departamento_id", departamentoId);
        if (cargoId) params.set("cargo_id", cargoId);
        if (estadoLaboral !== "todos") params.set("estado_laboral", estadoLaboral);

        const [personasRes, catalogosRes] = await Promise.all([
          fetch(`/api/rrhh/personas?${params.toString()}`),
          catalogos ? Promise.resolve(null) : fetch("/api/rrhh/catalogos"),
        ]);

        if (!personasRes.ok) throw new Error("Error al listar personas");
        const personasJson = (await personasRes.json()) as { items: PersonaListado[] };
        if (!active) return;
        setPersonas(personasJson.items);

        if (catalogosRes && catalogosRes.ok) {
          const catJson = (await catalogosRes.json()) as CatalogosBundle;
          if (active) setCatalogos(catJson);
        }
      } catch (err: unknown) {
        if (active) {
          setFeedback({ type: "error", text: err instanceof Error ? err.message : "Error cargando directorio" });
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, [search, sucursalId, departamentoId, cargoId, estadoLaboral, catalogos, reloadTick]);

  const handleCreate = async () => {
    setSubmitting(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/rrhh/personas", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const json = (await res.json()) as { error?: string; sqlRule?: string; nombre_completo?: string };
      if (!res.ok) {
        setFeedback({ type: "error", text: json.error ?? "No se pudo registrar", rule: json.sqlRule });
        return;
      }
      setCreateOpen(false);
      setForm(EMPTY_PERSONA_FORM);
      setFeedback({
        type: "success",
        text: `Persona registrada: ${json.nombre_completo ?? "OK"}. Ahora podés abrir su legajo para asignarle cargo y salario.`,
      });
      await loadData();
    } catch {
      setFeedback({ type: "error", text: "Error de conexión al crear persona." });
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    setFeedback(null);
    try {
      const res = await fetch(`/api/rrhh/personas/${deleteTarget.id}`, { method: "DELETE" });
      const json = (await res.json()) as { error?: string; sqlRule?: string };
      if (!res.ok) {
        setFeedback({ type: "error", text: json.error ?? "No se pudo eliminar", rule: json.sqlRule });
        setDeleteTarget(null);
        return;
      }
      setDeleteTarget(null);
      setFeedback({ type: "success", text: `Persona "${deleteTarget.nombre_completo}" eliminada.` });
      await loadData();
    } catch {
      setFeedback({ type: "error", text: "Error de conexión al eliminar." });
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-xl font-extrabold tracking-tight text-gray-900">Directorio de Personal</h1>
          <p className="text-sm text-gray-600">
            Tabla <span className="font-mono">rrhh.personas</span> con su asignación laboral vigente y acceso al legajo completo.
          </p>
        </div>
        {canManage && (
          <Button
            onClick={() => {
              setForm(EMPTY_PERSONA_FORM);
              setCreateOpen(true);
            }}
          >
            + Nueva Persona
          </Button>
        )}
      </div>

      {feedback && (
        <Alert state={feedback.type} onClose={() => setFeedback(null)}>
          <p>{feedback.text}</p>
          {feedback.rule && <p className="mt-1 font-mono text-xs opacity-80">Regla BD: {feedback.rule}</p>}
        </Alert>
      )}

      <div className="grid grid-cols-1 gap-3 rounded-card bg-white p-4 shadow-card sm:grid-cols-2 lg:grid-cols-5">
        <Input
          label="Buscar nombre o documento"
          compact
          placeholder="Ej. Mamani o 4521873"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <Select label="Sucursal" compact value={sucursalId} onChange={(e) => setSucursalId(e.target.value)}>
          <option value="">Todas las sucursales</option>
          {(catalogos?.sucursales ?? []).map((s) => (
            <option key={s.id} value={s.id}>
              {s.nombre}
            </option>
          ))}
        </Select>
        <Select
          label="Departamento"
          compact
          value={departamentoId}
          onChange={(e) => setDepartamentoId(e.target.value)}
        >
          <option value="">Todos los departamentos</option>
          {(catalogos?.departamentos ?? []).map((d) => (
            <option key={d.id} value={d.id}>
              {d.nombre}
            </option>
          ))}
        </Select>
        <Select label="Cargo" compact value={cargoId} onChange={(e) => setCargoId(e.target.value)}>
          <option value="">Todos los cargos</option>
          {(catalogos?.cargos ?? []).map((c) => (
            <option key={c.id} value={c.id}>
              {c.nombre}
            </option>
          ))}
        </Select>
        <Select
          label="Situación Laboral"
          compact
          value={estadoLaboral}
          onChange={(e) => setEstadoLaboral(e.target.value)}
        >
          <option value="todos">Todos</option>
          <option value="con_asignacion">Con asignación vigente</option>
          <option value="sin_asignacion">Sin asignación vigente</option>
        </Select>
      </div>

      {loading ? (
        <PageLoader />
      ) : (
        <div className="overflow-hidden rounded-card bg-white shadow-card">
          <div className="border-b border-gray-100 px-4 py-2.5 text-xs font-semibold text-gray-500">
            Mostrando {personas.length} persona(s)
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-gray-200 bg-gray-50 text-xs uppercase text-gray-500">
                <tr>
                  <th className="px-4 py-3">Nombre Completo</th>
                  <th className="px-4 py-3">Documento</th>
                  <th className="px-4 py-3">Cargo / Departamento</th>
                  <th className="px-4 py-3">Sucursal</th>
                  <th className="px-4 py-3">Vínculo</th>
                  <th className="px-4 py-3 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {personas.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-8 text-center text-gray-500">
                      No se encontraron personas con los filtros seleccionados.
                    </td>
                  </tr>
                ) : (
                  personas.map((p) => (
                    <tr key={p.id} className="hover:bg-gray-50/70">
                      <td className="px-4 py-3">
                        <Link href={`/personas/${p.id}`} className="font-bold text-gray-900 hover:text-primary-600">
                          {p.nombre_completo}
                        </Link>
                        {p.email_personal && <p className="text-xs text-gray-500">{p.email_personal}</p>}
                      </td>
                      <td className="px-4 py-3 font-mono text-xs text-gray-700">
                        <Badge tone="gray">{DOC_LABEL[p.tipo_documento_identidad] ?? p.tipo_documento_identidad}</Badge>{" "}
                        {p.nro_documento}
                        {p.ci_complemento ? `-${p.ci_complemento}` : ""}
                        {p.ci_expedicion ? ` ${p.ci_expedicion}` : ""}
                      </td>
                      <td className="px-4 py-3">
                        {p.asignacion_vigente ? (
                          <div>
                            <p className="font-medium text-gray-900">{p.asignacion_vigente.cargo_nombre}</p>
                            <p className="text-xs text-gray-500">
                              {p.asignacion_vigente.departamento_nombre}
                              {p.asignacion_vigente.area_nombre ? ` · ${p.asignacion_vigente.area_nombre}` : ""}
                            </p>
                          </div>
                        ) : (
                          <span className="text-xs text-gray-400">Sin asignación vigente</span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-gray-700">
                        {p.asignacion_vigente?.sucursal_nombre ?? "—"}
                      </td>
                      <td className="px-4 py-3">
                        {p.asignacion_vigente ? (
                          <div className="flex flex-wrap gap-1">
                            <Badge tone="green">
                              {RELACION_LABEL[p.asignacion_vigente.tipo_relacion] ?? p.asignacion_vigente.tipo_relacion}
                            </Badge>
                            {p.asignaciones_vigentes_count > 1 && (
                              <Badge tone="purple">+{p.asignaciones_vigentes_count - 1} más</Badge>
                            )}
                          </div>
                        ) : (
                          <Badge tone="amber">Sin asignar</Badge>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-3">
                          <Link
                            href={`/personas/${p.id}`}
                            className="text-xs font-bold text-primary-600 hover:underline"
                          >
                            Ver legajo →
                          </Link>
                          {canManage && (
                            <button
                              type="button"
                              onClick={() => setDeleteTarget(p)}
                              className="text-xs font-semibold text-gray-400 hover:text-red-600"
                            >
                              Eliminar
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <HojaFormulario
        abierta={createOpen}
        titulo="Registrar Nueva Persona"
        subtitulo="Tabla rrhh.personas — nombre_completo es generado automáticamente por PostgreSQL"
        bloqueada={submitting}
        onEnviar={() => void handleCreate()}
        onCerrar={() => setCreateOpen(false)}
        pie={
          <>
            <Button type="button" variant="secondary" onClick={() => setCreateOpen(false)} disabled={submitting} className="flex-1">
              Cancelar
            </Button>
            <Button type="submit" isLoading={submitting} className="flex-1">
              Registrar Persona
            </Button>
          </>
        }
      >
        <PersonaFormFields form={form} onChange={setForm} disabled={submitting} />
      </HojaFormulario>

      <ModalConfirmacion
        abierto={deleteTarget !== null}
        titulo="Eliminar Persona"
        confirmLabel="Eliminar"
        cargando={deleting}
        onConfirmar={() => void handleDelete()}
        onCancelar={() => setDeleteTarget(null)}
      >
        <p>
          ¿Querés eliminar a <strong>{deleteTarget?.nombre_completo}</strong>?
        </p>
        <p className="text-xs text-gray-500">
          Si la persona tiene al menos una asignación laboral histórica o vigente, PostgreSQL lo impedirá con{" "}
          <span className="font-mono">ON DELETE RESTRICT</span>.
        </p>
      </ModalConfirmacion>
    </div>
  );
};

PersonasPage.getLayout = (page) => <AppLayout>{page}</AppLayout>;

export default PersonasPage;
