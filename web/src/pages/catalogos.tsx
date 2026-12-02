"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/router";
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
import type { CatalogoTipoSlug } from "@/lib/catalogosConfig";
import type { CatalogosBundle, PageWithLayout } from "@/types";

interface CatalogoRowBase {
  id: number;
  nombre: string;
  activo: boolean;
  descripcion?: string | null;
  ciudad?: string;
  direccion?: string | null;
  unidad_administrativa_id?: number;
  unidad_nombre?: string | null;
  departamento_id?: number;
  departamento_nombre?: string | null;
  tipo_cargo_id?: number;
  tipo_cargo_nombre?: string | null;
}

const TABS: {
  slug: CatalogoTipoSlug;
  label: string;
  tablaSql: string;
  explicacionSql: string;
}[] = [
  {
    slug: "unidades",
    label: "Unidades",
    tablaSql: "rrhh.unidades_administrativas",
    explicacionSql: "Nivel 1 del organigrama. PK identity, nombre UNIQUE con CHECK de espacios. Referenciada por departamentos con ON DELETE RESTRICT.",
  },
  {
    slug: "departamentos",
    label: "Departamentos",
    tablaSql: "rrhh.departamentos",
    explicacionSql: "Nivel 2 del organigrama. FK unidad_administrativa_id ON DELETE RESTRICT. Referenciada por áreas (CASCADE) y asignaciones (RESTRICT).",
  },
  {
    slug: "areas",
    label: "Áreas",
    tablaSql: "rrhh.areas",
    explicacionSql: "Nivel 3 opcional. Tiene UNIQUE (departamento_id, nombre) y UNIQUE (id, departamento_id) para la FK compuesta desde asignaciones_laborales.",
  },
  {
    slug: "sucursales",
    label: "Sucursales",
    tablaSql: "rrhh.sucursales",
    explicacionSql: "Sedes físicas. Restricción UNIQUE (ciudad, nombre) que permite sucursales con mismo nombre en ciudades distintas.",
  },
  {
    slug: "tipos-cargo",
    label: "Tipos de Cargo",
    tablaSql: "rrhh.tipos_cargo",
    explicacionSql: "Clasificación superior de puestos (Directivo, Administrativo, Operativo, Comercial). Referenciada por cargos ON DELETE RESTRICT.",
  },
  {
    slug: "cargos",
    label: "Cargos",
    tablaSql: "rrhh.cargos",
    explicacionSql: "Catálogo parametrizado de puestos. FK tipo_cargo_id ON DELETE RESTRICT. Referenciada por asignaciones_laborales ON DELETE RESTRICT.",
  },
];

const CatalogosPage: PageWithLayout = () => {
  const { user, isLoading: authLoading } = useAuth();
  const router = useRouter();
  const [tab, setTab] = useState<CatalogoTipoSlug>("unidades");
  const [bundle, setBundle] = useState<CatalogosBundle | null>(null);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; text: string; rule?: string } | null>(null);

  // Estado del formulario lateral
  const [sheetOpen, setSheetOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<CatalogoRowBase | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [nombre, setNombre] = useState("");
  const [descripcion, setDescripcion] = useState("");
  const [ciudad, setCiudad] = useState("");
  const [direccion, setDireccion] = useState("");
  const [fkId, setFkId] = useState("");
  const [activo, setActivo] = useState(true);

  // Confirmación de eliminación
  const [deleteTarget, setDeleteTarget] = useState<CatalogoRowBase | null>(null);
  const [deleting, setDeleting] = useState(false);

  const canManage = user?.permisos.includes("catalogos:gestionar") ?? false;

  useEffect(() => {
    if (!authLoading && user && !canManage) {
      void router.replace("/");
    }
  }, [authLoading, user, canManage, router]);

  const [reloadTick, setReloadTick] = useState(0);
  const loadCatalogos = useCallback(() => {
    setReloadTick((n) => n + 1);
  }, []);

  useEffect(() => {
    if (!canManage) return;
    let active = true;
    async function load() {
      try {
        const res = await fetch("/api/rrhh/catalogos");
        if (!res.ok) throw new Error("Error al cargar catálogos");
        const json = (await res.json()) as CatalogosBundle;
        if (active) setBundle(json);
      } catch (err: unknown) {
        if (active) {
          setFeedback({ type: "error", text: err instanceof Error ? err.message : "Error cargando catálogos" });
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, [canManage, reloadTick]);

  if (authLoading || !user || !canManage) return null;

  const activeTabInfo = TABS.find((t) => t.slug === tab)!;

  const rowsByTab: Record<CatalogoTipoSlug, CatalogoRowBase[]> = {
    unidades: bundle?.unidades ?? [],
    departamentos: bundle?.departamentos ?? [],
    areas: bundle?.areas ?? [],
    sucursales: bundle?.sucursales ?? [],
    "tipos-cargo": bundle?.tiposCargo ?? [],
    cargos: bundle?.cargos ?? [],
  };
  const currentRows = rowsByTab[tab];

  const openCreate = () => {
    setEditingItem(null);
    setNombre("");
    setDescripcion("");
    setCiudad("");
    setDireccion("");
    setFkId("");
    setActivo(true);
    setSheetOpen(true);
  };

  const openEdit = (item: CatalogoRowBase) => {
    setEditingItem(item);
    setNombre(item.nombre);
    setDescripcion(item.descripcion ?? "");
    setCiudad(item.ciudad ?? "");
    setDireccion(item.direccion ?? "");
    setActivo(item.activo);
    if (tab === "departamentos") setFkId(String(item.unidad_administrativa_id ?? ""));
    else if (tab === "areas") setFkId(String(item.departamento_id ?? ""));
    else if (tab === "cargos") setFkId(String(item.tipo_cargo_id ?? ""));
    else setFkId("");
    setSheetOpen(true);
  };

  const handleSave = async () => {
    setSubmitting(true);
    setFeedback(null);
    try {
      const body: Record<string, unknown> = { nombre, activo };
      if (tab === "sucursales") {
        body.ciudad = ciudad;
        body.direccion = direccion;
      } else {
        body.descripcion = descripcion;
      }
      if (tab === "departamentos") body.unidad_administrativa_id = Number(fkId);
      if (tab === "areas") body.departamento_id = Number(fkId);
      if (tab === "cargos") body.tipo_cargo_id = Number(fkId);

      const url = editingItem
        ? `/api/rrhh/catalogos/${tab}/${editingItem.id}`
        : `/api/rrhh/catalogos/${tab}`;
      const res = await fetch(url, {
        method: editingItem ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const json = (await res.json()) as { error?: string; sqlRule?: string };

      if (!res.ok) {
        setFeedback({ type: "error", text: json.error ?? "No se pudo guardar", rule: json.sqlRule });
        return;
      }

      setSheetOpen(false);
      setFeedback({
        type: "success",
        text: editingItem ? "Registro actualizado correctamente." : "Registro creado correctamente.",
      });
      await loadCatalogos();
    } catch {
      setFeedback({ type: "error", text: "Error de conexión al guardar." });
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    setFeedback(null);
    try {
      const res = await fetch(`/api/rrhh/catalogos/${tab}/${deleteTarget.id}`, {
        method: "DELETE",
      });
      const json = (await res.json()) as { error?: string; sqlRule?: string };
      if (!res.ok) {
        setFeedback({ type: "error", text: json.error ?? "No se pudo eliminar", rule: json.sqlRule });
        setDeleteTarget(null);
        return;
      }
      setDeleteTarget(null);
      setFeedback({ type: "success", text: `Registro "${deleteTarget.nombre}" eliminado.` });
      await loadCatalogos();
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
          <h1 className="text-xl font-extrabold tracking-tight text-gray-900">Catálogos Organizacionales y Puestos</h1>
          <p className="text-sm text-gray-600">
            Gestión de las 6 tablas maestras del esquema `rrhh` en Tercera Forma Normal (3FN).
          </p>
        </div>
        <Button onClick={openCreate}>+ Nuevo registro</Button>
      </div>

      {feedback && (
        <Alert state={feedback.type} onClose={() => setFeedback(null)}>
          <p>{feedback.text}</p>
          {feedback.rule && <p className="mt-1 font-mono text-xs opacity-80">Regla BD: {feedback.rule}</p>}
        </Alert>
      )}

      <div className="flex gap-1 overflow-x-auto border-b border-gray-200">
        {TABS.map((t) => (
          <button
            key={t.slug}
            type="button"
            onClick={() => {
              setTab(t.slug);
              setFeedback(null);
            }}
            className={cn(
              "-mb-px shrink-0 border-b-2 px-4 py-2.5 text-sm font-semibold transition-colors",
              tab === t.slug
                ? "border-primary-600 text-primary-700"
                : "border-transparent text-gray-500 hover:text-gray-800"
            )}
          >
            {t.label} ({rowsByTab[t.slug].length})
          </button>
        ))}
      </div>

      <div className="rounded-xl border border-blue-200 bg-blue-50/70 px-4 py-3 text-xs text-blue-900">
        <span className="font-mono font-bold">{activeTabInfo.tablaSql}</span>: {activeTabInfo.explicacionSql}
      </div>

      {loading ? (
        <PageLoader />
      ) : (
        <div className="overflow-hidden rounded-card bg-white shadow-card">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-gray-200 bg-gray-50 text-xs uppercase text-gray-500">
                <tr>
                  <th className="px-4 py-3">ID</th>
                  <th className="px-4 py-3">Nombre</th>
                  {tab === "departamentos" && <th className="px-4 py-3">Unidad Administrativa (FK)</th>}
                  {tab === "areas" && <th className="px-4 py-3">Departamento (FK)</th>}
                  {tab === "cargos" && <th className="px-4 py-3">Tipo de Cargo (FK)</th>}
                  {tab === "sucursales" && (
                    <>
                      <th className="px-4 py-3">Ciudad</th>
                      <th className="px-4 py-3">Dirección</th>
                    </>
                  )}
                  {tab !== "sucursales" && <th className="px-4 py-3">Descripción</th>}
                  <th className="px-4 py-3">Estado</th>
                  <th className="px-4 py-3 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {currentRows.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-8 text-center text-gray-500">
                      No hay registros en este catálogo.
                    </td>
                  </tr>
                ) : (
                  currentRows.map((row) => (
                    <tr key={row.id} className="hover:bg-gray-50/70">
                      <td className="px-4 py-3 font-mono text-xs text-gray-500">{row.id}</td>
                      <td className="px-4 py-3 font-semibold text-gray-900">{row.nombre}</td>
                      {tab === "departamentos" && (
                        <td className="px-4 py-3 text-gray-700">{row.unidad_nombre ?? "—"}</td>
                      )}
                      {tab === "areas" && (
                        <td className="px-4 py-3 text-gray-700">{row.departamento_nombre ?? "—"}</td>
                      )}
                      {tab === "cargos" && (
                        <td className="px-4 py-3 text-gray-700">{row.tipo_cargo_nombre ?? "—"}</td>
                      )}
                      {tab === "sucursales" && (
                        <>
                          <td className="px-4 py-3 text-gray-700">{row.ciudad}</td>
                          <td className="px-4 py-3 text-gray-500">{row.direccion ?? "—"}</td>
                        </>
                      )}
                      {tab !== "sucursales" && (
                        <td className="px-4 py-3 text-gray-500">{row.descripcion ?? "—"}</td>
                      )}
                      <td className="px-4 py-3">
                        <Badge tone={row.activo ? "green" : "gray"}>
                          {row.activo ? "Activo" : "Inactivo"}
                        </Badge>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex gap-2">
                          <button
                            type="button"
                            onClick={() => openEdit(row)}
                            className="text-xs font-semibold text-primary-600 hover:underline"
                          >
                            Editar
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(row)}
                            className="text-xs font-semibold text-gray-500 hover:text-red-600"
                          >
                            Eliminar
                          </button>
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
        abierta={sheetOpen}
        titulo={`${editingItem ? "Editar" : "Nuevo"} — ${activeTabInfo.label}`}
        subtitulo={`Tabla: ${activeTabInfo.tablaSql}`}
        bloqueada={submitting}
        onEnviar={() => void handleSave()}
        onCerrar={() => setSheetOpen(false)}
        pie={
          <>
            <Button type="button" variant="secondary" onClick={() => setSheetOpen(false)} disabled={submitting} className="flex-1">
              Cancelar
            </Button>
            <Button type="submit" isLoading={submitting} className="flex-1">
              Guardar
            </Button>
          </>
        }
      >
        {tab === "departamentos" && (
          <Select label="Unidad Administrativa (FK)" value={fkId} onChange={(e) => setFkId(e.target.value)} required>
            <option value="">Seleccionar unidad...</option>
            {(bundle?.unidades ?? []).map((u) => (
              <option key={u.id} value={u.id}>
                {u.nombre}
              </option>
            ))}
          </Select>
        )}

        {tab === "areas" && (
          <Select label="Departamento (FK)" value={fkId} onChange={(e) => setFkId(e.target.value)} required>
            <option value="">Seleccionar departamento...</option>
            {(bundle?.departamentos ?? []).map((d) => (
              <option key={d.id} value={d.id}>
                {d.nombre}
              </option>
            ))}
          </Select>
        )}

        {tab === "cargos" && (
          <Select label="Tipo de Cargo (FK)" value={fkId} onChange={(e) => setFkId(e.target.value)} required>
            <option value="">Seleccionar tipo...</option>
            {(bundle?.tiposCargo ?? []).map((tc) => (
              <option key={tc.id} value={tc.id}>
                {tc.nombre}
              </option>
            ))}
          </Select>
        )}

        <Input label="Nombre" value={nombre} onChange={(e) => setNombre(e.target.value)} required />

        {tab === "sucursales" ? (
          <>
            <Input label="Ciudad" value={ciudad} onChange={(e) => setCiudad(e.target.value)} required />
            <Input label="Dirección" value={direccion} onChange={(e) => setDireccion(e.target.value)} />
          </>
        ) : (
          <Input label="Descripción" value={descripcion} onChange={(e) => setDescripcion(e.target.value)} />
        )}

        <label className="flex items-center gap-2 pt-1 text-sm text-gray-700">
          <input
            type="checkbox"
            checked={activo}
            onChange={(e) => setActivo(e.target.checked)}
            className="h-4 w-4 rounded border-gray-300 text-primary-600 focus:ring-primary-500"
          />
          Registro activo
        </label>
      </HojaFormulario>

      <ModalConfirmacion
        abierto={deleteTarget !== null}
        titulo={`Eliminar de ${activeTabInfo.label}`}
        confirmLabel="Eliminar"
        cargando={deleting}
        onConfirmar={() => void handleDelete()}
        onCancelar={() => setDeleteTarget(null)}
      >
        <p>
          ¿Seguro que querés eliminar <strong>{deleteTarget?.nombre}</strong>?
        </p>
        <p className="text-xs text-gray-500">
          Si existen registros relacionados con <span className="font-mono">ON DELETE RESTRICT</span>, PostgreSQL bloqueará el borrado para proteger la integridad referencial.
        </p>
      </ModalConfirmacion>
    </div>
  );
};

CatalogosPage.getLayout = (page) => <AppLayout>{page}</AppLayout>;

export default CatalogosPage;
