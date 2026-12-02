"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import AppLayout from "@/components/layout/AppLayout";
import { useAuth } from "@/contexts/AuthContext";
import Alert from "@/components/ui/Alert";
import PageLoader from "@/components/ui/PageLoader";
import { Badge } from "@/components/ui/Badge";
import type {
  PageWithLayout,
  VistaResumenDepartamento,
  VistaResumenSucursal,
} from "@/types";

interface ReportesResumen {
  kpis: {
    totalPersonasRegistradas: number;
    personasConAsignacionVigente: number;
    asignacionesVigentes: number;
    masaSalarialVigente: number;
  };
  v_resumen_por_sucursal: VistaResumenSucursal[];
  v_resumen_por_departamento: VistaResumenDepartamento[];
}

const HomePage: PageWithLayout = () => {
  const { user } = useAuth();
  const [data, setData] = useState<ReportesResumen | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const res = await fetch("/api/rrhh/reportes");
        if (!res.ok) {
          const body = (await res.json().catch(() => ({}))) as { error?: string };
          throw new Error(body.error ?? "No se pudo cargar el resumen");
        }
        const json = (await res.json()) as ReportesResumen;
        if (active) setData(json);
      } catch (err: unknown) {
        if (active) setError(err instanceof Error ? err.message : "Error cargando tablero");
      } finally {
        if (active) setLoading(false);
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, []);

  if (loading) return <PageLoader />;

  const permisos = user?.permisos ?? [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 rounded-card bg-white p-6 shadow-card sm:flex-row sm:items-center">
        <div>
          <h1 className="text-xl font-extrabold tracking-tight text-gray-900">
            Bienvenido, {user?.nombre_completo}
          </h1>
          <p className="mt-1 text-sm text-gray-600">
            Sistema Académico CRUD de Recursos Humanos — Caramelos Watts Casal S.R.L. (INF-312 Base de Datos I).
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone="red">{user?.rol_nombre}</Badge>
          <Badge tone="blue">Alcance: {user?.alcance_tipo}</Badge>
        </div>
      </div>

      {error && <Alert state="error">{error}</Alert>}

      {data && (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-card bg-white p-5 shadow-card">
              <p className="text-xs font-semibold uppercase tracking-wider text-gray-500">Personas Registradas</p>
              <p className="mt-2 text-3xl font-extrabold text-gray-900">{data.kpis.totalPersonasRegistradas}</p>
              <p className="mt-1 text-xs text-gray-500">Tabla `rrhh.personas`</p>
            </div>
            <div className="rounded-card bg-white p-5 shadow-card">
              <p className="text-xs font-semibold uppercase tracking-wider text-gray-500">Colaboradores Activos</p>
              <p className="mt-2 text-3xl font-extrabold text-emerald-700">{data.kpis.personasConAsignacionVigente}</p>
              <p className="mt-1 text-xs text-gray-500">Con al menos 1 asignación vigente</p>
            </div>
            <div className="rounded-card bg-white p-5 shadow-card">
              <p className="text-xs font-semibold uppercase tracking-wider text-gray-500">Asignaciones Vigentes</p>
              <p className="mt-2 text-3xl font-extrabold text-gray-900">{data.kpis.asignacionesVigentes}</p>
              <p className="mt-1 text-xs text-gray-500">Incluye multi-vínculo (dependiente + freelance)</p>
            </div>
            <div className="rounded-card bg-white p-5 shadow-card">
              <p className="text-xs font-semibold uppercase tracking-wider text-gray-500">Masa Salarial Vigente</p>
              <p className="mt-2 text-3xl font-extrabold text-primary-600">
                Bs {data.kpis.masaSalarialVigente.toLocaleString("es-BO", { minimumFractionDigits: 2 })}
              </p>
              <p className="mt-1 text-xs text-gray-500">Suma de sueldos base vigentes no anulados</p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <section className="rounded-card bg-white p-6 shadow-card">
              <div className="mb-4 flex items-center justify-between">
                <div>
                  <h2 className="text-base font-bold text-gray-900">Dotación por Sucursal</h2>
                  <p className="text-xs text-gray-500">Vista SQL: `rrhh.v_resumen_por_sucursal`</p>
                </div>
                <Link href="/reportes" className="text-xs font-semibold text-primary-600 hover:underline">
                  Ver vistas →
                </Link>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-gray-200 text-xs uppercase text-gray-500">
                      <th className="py-2 pr-3">Sucursal</th>
                      <th className="py-2 pr-3">Ciudad</th>
                      <th className="py-2 pr-3 text-right">Vigentes</th>
                      <th className="py-2 text-right">Masa (Bs)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {data.v_resumen_por_sucursal.map((row) => (
                      <tr key={row.sucursal_id}>
                        <td className="py-2.5 pr-3 font-medium text-gray-900">{row.sucursal}</td>
                        <td className="py-2.5 pr-3 text-gray-600">{row.ciudad}</td>
                        <td className="py-2.5 pr-3 text-right font-semibold">{row.total_asignaciones_vigentes}</td>
                        <td className="py-2.5 text-right font-mono text-gray-800">
                          {Number(row.masa_salarial_vigente).toLocaleString("es-BO", { minimumFractionDigits: 2 })}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            <section className="rounded-card bg-white p-6 shadow-card">
              <div className="mb-4 flex items-center justify-between">
                <div>
                  <h2 className="text-base font-bold text-gray-900">Dotación por Departamento</h2>
                  <p className="text-xs text-gray-500">Vista SQL: `rrhh.v_resumen_por_departamento`</p>
                </div>
                <Link href="/personas" className="text-xs font-semibold text-primary-600 hover:underline">
                  Ir a Personal →
                </Link>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-gray-200 text-xs uppercase text-gray-500">
                      <th className="py-2 pr-3">Departamento</th>
                      <th className="py-2 pr-3">Unidad</th>
                      <th className="py-2 pr-3 text-right">Vigentes</th>
                      <th className="py-2 text-right">Masa (Bs)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {data.v_resumen_por_departamento.map((row) => (
                      <tr key={row.departamento_id}>
                        <td className="py-2.5 pr-3 font-medium text-gray-900">{row.departamento}</td>
                        <td className="py-2.5 pr-3 text-xs text-gray-500">{row.unidad_administrativa}</td>
                        <td className="py-2.5 pr-3 text-right font-semibold">{row.total_asignaciones_vigentes}</td>
                        <td className="py-2.5 text-right font-mono text-gray-800">
                          {Number(row.masa_salarial_vigente).toLocaleString("es-BO", { minimumFractionDigits: 2 })}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          </div>
        </>
      )}

      <section className="rounded-card bg-white p-6 shadow-card">
        <h2 className="text-base font-bold text-gray-900">Accesos Directos del Sistema</h2>
        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {permisos.includes("personas:ver") && (
            <Link href="/personas" className="rounded-xl border border-gray-200 p-4 transition hover:border-primary-300 hover:bg-primary-50/40">
              <p className="font-bold text-gray-900">Personal y Legajos</p>
              <p className="mt-1 text-xs text-gray-600">CRUD de `personas`, `asignaciones_laborales` y `compensaciones`.</p>
            </Link>
          )}
          {permisos.includes("catalogos:gestionar") && (
            <Link href="/catalogos" className="rounded-xl border border-gray-200 p-4 transition hover:border-primary-300 hover:bg-primary-50/40">
              <p className="font-bold text-gray-900">Catálogos 3FN</p>
              <p className="mt-1 text-xs text-gray-600">Unidades, Departamentos, Áreas, Sucursales, Tipos y Cargos.</p>
            </Link>
          )}
          {permisos.includes("reportes:ver") && (
            <Link href="/reportes" className="rounded-xl border border-gray-200 p-4 transition hover:border-primary-300 hover:bg-primary-50/40">
              <p className="font-bold text-gray-900">Vistas SQL (Reportes)</p>
              <p className="mt-1 text-xs text-gray-600">Consulta en vivo de las 4 vistas SQL y su código fuente.</p>
            </Link>
          )}
          {permisos.includes("bitacora:consultar") && (
            <Link href="/admin/bitacora" className="rounded-xl border border-gray-200 p-4 transition hover:border-primary-300 hover:bg-primary-50/40">
              <p className="font-bold text-gray-900">Bitácora y Seguridad</p>
              <p className="mt-1 text-xs text-gray-600">Auditoría UTC 0, cuentas RBAC y desbloqueos.</p>
            </Link>
          )}
        </div>
      </section>
    </div>
  );
};

HomePage.getLayout = (page) => <AppLayout>{page}</AppLayout>;

export default HomePage;
