"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/router";
import AppLayout from "@/components/layout/AppLayout";
import { useAuth } from "@/contexts/AuthContext";
import Alert from "@/components/ui/Alert";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import Select from "@/components/ui/Select";
import PageLoader from "@/components/ui/PageLoader";
import {
  ACCIONES_BITACORA,
  MODULOS_BITACORA,
  formatToUtcString,
  getAccionBadgeClasses,
  getModuloBadgeClasses,
  type BitacoraRow,
} from "@/utils/bitacoraUtils";
import { cn } from "@/utils/cn";
import type { PageWithLayout } from "@/types";

const BitacoraPage: PageWithLayout = () => {
  const { user, isLoading: authLoading } = useAuth();
  const router = useRouter();
  const canView = user?.permisos.includes("bitacora:consultar") ?? false;

  const [rows, setRows] = useState<BitacoraRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);

  const [modulo, setModulo] = useState("TODOS");
  const [accion, setAccion] = useState("TODAS");
  const [search, setSearch] = useState("");
  const [fechaDesde, setFechaDesde] = useState("");
  const [fechaHasta, setFechaHasta] = useState("");

  useEffect(() => {
    if (!authLoading && user && !canView) {
      void router.replace("/");
    }
  }, [authLoading, user, canView, router]);

  useEffect(() => {
    if (!canView) return;
    let active = true;
    async function load() {
      try {
        const params = new URLSearchParams({ page: String(page), limit: "20" });
        if (modulo !== "TODOS") params.set("modulo", modulo);
        if (accion !== "TODAS") params.set("accion", accion);
        if (search.trim()) params.set("search", search.trim());
        if (fechaDesde) params.set("fecha_desde", fechaDesde);
        if (fechaHasta) params.set("fecha_hasta", fechaHasta);

        const res = await fetch(`/api/admin/bitacora?${params.toString()}`);
        if (!res.ok) throw new Error("Error consultando bitácora");
        const json = (await res.json()) as {
          data: BitacoraRow[];
          pagination: { page: number; totalPages: number; total: number };
        };
        if (!active) return;
        setError(null);
        setRows(json.data);
        setTotalPages(json.pagination.totalPages);
        setTotal(json.pagination.total);
      } catch (err: unknown) {
        if (active) setError(err instanceof Error ? err.message : "Error cargando bitácora");
      } finally {
        if (active) setLoading(false);
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, [canView, page, modulo, accion, search, fechaDesde, fechaHasta]);

  if (authLoading || !user || !canView) return null;

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-extrabold tracking-tight text-gray-900">Bitácora de Auditoría (UTC 0)</h1>
        <p className="text-sm text-gray-600">
          Registro inmutable de inicios de sesión, bloqueos de seguridad y operaciones CRUD en <span className="font-mono">public.bitacora</span>.
        </p>
      </div>

      {error && <Alert state="error">{error}</Alert>}

      <div className="grid grid-cols-1 gap-3 rounded-card bg-white p-4 shadow-card sm:grid-cols-2 lg:grid-cols-5">
        <Input
          label="Buscar correo o detalle"
          compact
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(1);
          }}
          placeholder="correo o descripción..."
        />
        <Select
          label="Módulo"
          compact
          value={modulo}
          onChange={(e) => {
            setModulo(e.target.value);
            setPage(1);
          }}
        >
          <option value="TODOS">Todos los módulos</option>
          {MODULOS_BITACORA.map((m) => (
            <option key={m} value={m}>
              {m}
            </option>
          ))}
        </Select>
        <Select
          label="Acción"
          compact
          value={accion}
          onChange={(e) => {
            setAccion(e.target.value);
            setPage(1);
          }}
        >
          <option value="TODAS">Todas las acciones</option>
          {ACCIONES_BITACORA.map((a) => (
            <option key={a} value={a}>
              {a}
            </option>
          ))}
        </Select>
        <Input
          label="Desde (UTC)"
          compact
          type="date"
          value={fechaDesde}
          onChange={(e) => {
            setFechaDesde(e.target.value);
            setPage(1);
          }}
        />
        <Input
          label="Hasta (UTC)"
          compact
          type="date"
          value={fechaHasta}
          onChange={(e) => {
            setFechaHasta(e.target.value);
            setPage(1);
          }}
        />
      </div>

      {loading ? (
        <PageLoader />
      ) : (
        <div className="overflow-hidden rounded-card bg-white shadow-card">
          <div className="flex items-center justify-between border-b border-gray-100 px-4 py-2.5 text-xs text-gray-500">
            <span>{total} evento(s) registrados</span>
            <span>
              Página {page} de {totalPages}
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-gray-200 bg-gray-50 uppercase text-gray-500">
                <tr>
                  <th className="px-4 py-3">Fecha / Hora (UTC 0)</th>
                  <th className="px-4 py-3">Módulo</th>
                  <th className="px-4 py-3">Acción</th>
                  <th className="px-4 py-3">Usuario</th>
                  <th className="px-4 py-3">Descripción</th>
                  <th className="px-4 py-3">IP</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {rows.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-8 text-center text-gray-500">
                      No hay eventos que coincidan con los filtros.
                    </td>
                  </tr>
                ) : (
                  rows.map((r) => (
                    <tr key={r.id} className="hover:bg-gray-50/70">
                      <td className="whitespace-nowrap px-4 py-2.5 font-mono text-gray-600">
                        {formatToUtcString(r.created_at)}
                      </td>
                      <td className="px-4 py-2.5">
                        <span
                          className={cn(
                            "inline-block rounded-full border px-2 py-0.5 text-[11px] font-semibold",
                            getModuloBadgeClasses(r.modulo)
                          )}
                        >
                          {r.modulo}
                        </span>
                      </td>
                      <td className="px-4 py-2.5">
                        <span
                          className={cn(
                            "inline-block rounded-md px-2 py-0.5 text-[11px] font-bold",
                            getAccionBadgeClasses(r.accion)
                          )}
                        >
                          {r.accion}
                        </span>
                      </td>
                      <td className="px-4 py-2.5">
                        <p className="font-mono text-gray-800">{r.usuario_email}</p>
                        {r.usuario_rol && <p className="text-[11px] text-gray-400">{r.usuario_rol}</p>}
                      </td>
                      <td className="px-4 py-2.5 text-gray-700">{r.descripcion}</td>
                      <td className="px-4 py-2.5 font-mono text-gray-500">{r.direccion_ip ?? "—"}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {totalPages > 1 && (
            <div className="flex items-center justify-end gap-2 border-t border-gray-100 px-4 py-3">
              <Button variant="secondary" size="sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
                Anterior
              </Button>
              <Button variant="secondary" size="sm" disabled={page >= totalPages} onClick={() => setPage((p) => p + 1)}>
                Siguiente
              </Button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

BitacoraPage.getLayout = (page) => <AppLayout>{page}</AppLayout>;

export default BitacoraPage;
