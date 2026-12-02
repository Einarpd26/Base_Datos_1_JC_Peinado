"use client";

import { useEffect, useState } from "react";
import AppLayout from "@/components/layout/AppLayout";
import Alert from "@/components/ui/Alert";
import PageLoader from "@/components/ui/PageLoader";
import { Badge } from "@/components/ui/Badge";
import { cn } from "@/utils/cn";
import type {
  PageWithLayout,
  VistaHistorialLaboral,
  VistaPersonalActivo,
  VistaResumenDepartamento,
  VistaResumenSucursal,
} from "@/types";

type VistaSlug = "personal" | "sucursales" | "departamentos" | "historial";

const VISTAS_INFO: Record<VistaSlug, { title: string; viewName: string; sql: string }> = {
  personal: {
    title: "Personal Activo",
    viewName: "rrhh.v_personal_activo",
    sql: `SELECT p.id AS persona_id, p.nombre_completo, p.nro_documento,
       al.tipo_relacion, al.modalidad_trabajo, c.nombre AS cargo,
       u.nombre AS unidad_administrativa, d.nombre AS departamento,
       a.nombre AS area, s.nombre AS sucursal,
       comp.sueldo_base, comp.moneda, comp.tipo_pago
FROM rrhh.asignaciones_laborales al
JOIN rrhh.personas p ON p.id = al.persona_id
JOIN rrhh.cargos c ON c.id = al.cargo_id
JOIN rrhh.departamentos d ON d.id = al.departamento_id
JOIN rrhh.unidades_administrativas u ON u.id = d.unidad_administrativa_id
LEFT JOIN rrhh.areas a ON a.id = al.area_id
JOIN rrhh.sucursales s ON s.id = al.sucursal_id
LEFT JOIN rrhh.compensaciones comp
  ON comp.asignacion_laboral_id = al.id
 AND comp.fecha_fin IS NULL AND comp.anulado_en IS NULL
WHERE al.fecha_fin IS NULL AND al.estado = 'activo';`,
  },
  sucursales: {
    title: "Resumen por Sucursal",
    viewName: "rrhh.v_resumen_por_sucursal",
    sql: `SELECT s.id AS sucursal_id, s.nombre AS sucursal, s.ciudad,
       COUNT(DISTINCT al.persona_id) AS total_personas,
       COUNT(al.id) AS total_asignaciones_vigentes,
       COALESCE(SUM(comp.sueldo_base), 0) AS masa_salarial_vigente,
       COALESCE(ROUND(AVG(comp.sueldo_base), 2), 0) AS sueldo_promedio
FROM rrhh.sucursales s
LEFT JOIN rrhh.asignaciones_laborales al
  ON al.sucursal_id = s.id AND al.fecha_fin IS NULL AND al.estado = 'activo'
LEFT JOIN rrhh.compensaciones comp
  ON comp.asignacion_laboral_id = al.id AND comp.fecha_fin IS NULL AND comp.anulado_en IS NULL
GROUP BY s.id, s.nombre, s.ciudad, s.activo;`,
  },
  departamentos: {
    title: "Resumen por Departamento",
    viewName: "rrhh.v_resumen_por_departamento",
    sql: `SELECT d.id AS departamento_id, u.nombre AS unidad_administrativa, d.nombre AS departamento,
       COUNT(DISTINCT al.persona_id) AS total_personas,
       COUNT(al.id) AS total_asignaciones_vigentes,
       COALESCE(SUM(comp.sueldo_base), 0) AS masa_salarial_vigente,
       COALESCE(MIN(comp.sueldo_base), 0) AS sueldo_minimo,
       COALESCE(MAX(comp.sueldo_base), 0) AS sueldo_maximo
FROM rrhh.departamentos d
JOIN rrhh.unidades_administrativas u ON u.id = d.unidad_administrativa_id
LEFT JOIN rrhh.asignaciones_laborales al
  ON al.departamento_id = d.id AND al.fecha_fin IS NULL AND al.estado = 'activo'
LEFT JOIN rrhh.compensaciones comp
  ON comp.asignacion_laboral_id = al.id AND comp.fecha_fin IS NULL AND comp.anulado_en IS NULL
GROUP BY d.id, u.nombre, d.nombre, d.activo;`,
  },
  historial: {
    title: "Historial Laboral Completo",
    viewName: "rrhh.v_historial_laboral_completo",
    sql: `SELECT al.id AS asignacion_id, p.nombre_completo, p.nro_documento,
       c.nombre AS cargo, d.nombre AS departamento, a.nombre AS area,
       s.nombre AS sucursal, al.tipo_relacion, al.fecha_inicio, al.fecha_fin,
       al.motivo_fin, al.estado,
       (SELECT comp.sueldo_base FROM rrhh.compensaciones comp
        WHERE comp.asignacion_laboral_id = al.id AND comp.anulado_en IS NULL
        ORDER BY comp.fecha_inicio DESC, comp.id DESC LIMIT 1) AS ultimo_sueldo_valido
FROM rrhh.asignaciones_laborales al
JOIN rrhh.personas p ON p.id = al.persona_id
JOIN rrhh.cargos c ON c.id = al.cargo_id
JOIN rrhh.departamentos d ON d.id = al.departamento_id
LEFT JOIN rrhh.areas a ON a.id = al.area_id
JOIN rrhh.sucursales s ON s.id = al.sucursal_id;`,
  },
};

interface ReportesResponse {
  v_personal_activo: VistaPersonalActivo[];
  v_resumen_por_sucursal: VistaResumenSucursal[];
  v_resumen_por_departamento: VistaResumenDepartamento[];
  v_historial_laboral_completo: VistaHistorialLaboral[];
}

const ReportesPage: PageWithLayout = () => {
  const [vista, setVista] = useState<VistaSlug>("personal");
  const [showSql, setShowSql] = useState(false);
  const [data, setData] = useState<ReportesResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const res = await fetch("/api/rrhh/reportes");
        if (!res.ok) throw new Error("No se pudieron cargar los reportes");
        const json = (await res.json()) as ReportesResponse;
        if (active) setData(json);
      } catch (err: unknown) {
        if (active) setError(err instanceof Error ? err.message : "Error cargando vistas");
      } finally {
        if (active) setLoading(false);
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, []);

  const currentInfo = VISTAS_INFO[vista];

  return (
    <div className="space-y-5">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-xl font-extrabold tracking-tight text-gray-900">Reportes y Vistas SQL (INF-312)</h1>
          <p className="text-sm text-gray-600">
            Consultas en tiempo real directamente sobre las vistas definidas en PostgreSQL (`CREATE VIEW`).
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowSql((v) => !v)}
          className="self-start rounded-btn border border-gray-200 bg-white px-3.5 py-2 text-xs font-bold text-gray-700 hover:bg-gray-50"
        >
          {showSql ? "Ocultar SQL de la vista" : "Ver SQL de la vista"}
        </button>
      </div>

      {error && <Alert state="error">{error}</Alert>}

      <div className="flex gap-1 overflow-x-auto border-b border-gray-200">
        {(Object.keys(VISTAS_INFO) as VistaSlug[]).map((slug) => (
          <button
            key={slug}
            type="button"
            onClick={() => setVista(slug)}
            className={cn(
              "-mb-px shrink-0 border-b-2 px-4 py-2.5 text-sm font-semibold transition-colors",
              vista === slug
                ? "border-primary-600 text-primary-700"
                : "border-transparent text-gray-500 hover:text-gray-800"
            )}
          >
            {VISTAS_INFO[slug].title}
          </button>
        ))}
      </div>

      {showSql && (
        <div className="rounded-xl border border-gray-800 bg-gray-900 p-4 text-xs text-gray-100">
          <p className="mb-2 font-mono font-bold text-emerald-400">-- {currentInfo.viewName}</p>
          <pre className="overflow-x-auto font-mono leading-relaxed">{currentInfo.sql}</pre>
        </div>
      )}

      {loading ? (
        <PageLoader />
      ) : data ? (
        <div className="overflow-hidden rounded-card bg-white shadow-card">
          <div className="border-b border-gray-100 px-4 py-3 text-xs font-semibold text-gray-500">
            Origen: <span className="font-mono text-gray-800">{currentInfo.viewName}</span>
          </div>

          <div className="overflow-x-auto">
            {vista === "personal" && (
              <table className="w-full text-left text-sm">
                <thead className="border-b border-gray-200 bg-gray-50 text-xs uppercase text-gray-500">
                  <tr>
                    <th className="px-4 py-3">Persona</th>
                    <th className="px-4 py-3">Documento</th>
                    <th className="px-4 py-3">Cargo</th>
                    <th className="px-4 py-3">Departamento / Área</th>
                    <th className="px-4 py-3">Sucursal</th>
                    <th className="px-4 py-3">Relación</th>
                    <th className="px-4 py-3 text-right">Sueldo Base</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {data.v_personal_activo.map((row) => (
                    <tr key={row.asignacion_id}>
                      <td className="px-4 py-2.5 font-semibold text-gray-900">{row.nombre_completo}</td>
                      <td className="px-4 py-2.5 font-mono text-xs text-gray-600">{row.nro_documento}</td>
                      <td className="px-4 py-2.5 text-gray-800">{row.cargo}</td>
                      <td className="px-4 py-2.5 text-gray-600">
                        {row.departamento}
                        {row.area ? ` · ${row.area}` : ""}
                      </td>
                      <td className="px-4 py-2.5 text-gray-600">{row.sucursal}</td>
                      <td className="px-4 py-2.5">
                        <Badge tone="blue">{row.tipo_relacion}</Badge>
                      </td>
                      <td className="px-4 py-2.5 text-right font-mono font-semibold text-gray-900">
                        {row.sueldo_base != null
                          ? `${row.moneda ?? "BOB"} ${Number(row.sueldo_base).toLocaleString("es-BO", { minimumFractionDigits: 2 })}`
                          : "Sin compensación"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}

            {vista === "sucursales" && (
              <table className="w-full text-left text-sm">
                <thead className="border-b border-gray-200 bg-gray-50 text-xs uppercase text-gray-500">
                  <tr>
                    <th className="px-4 py-3">Sucursal</th>
                    <th className="px-4 py-3">Ciudad</th>
                    <th className="px-4 py-3 text-right">Personas Únicas</th>
                    <th className="px-4 py-3 text-right">Asignaciones Vigentes</th>
                    <th className="px-4 py-3 text-right">Masa Salarial (Bs)</th>
                    <th className="px-4 py-3 text-right">Sueldo Promedio (Bs)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {data.v_resumen_por_sucursal.map((row) => (
                    <tr key={row.sucursal_id}>
                      <td className="px-4 py-2.5 font-semibold text-gray-900">{row.sucursal}</td>
                      <td className="px-4 py-2.5 text-gray-600">{row.ciudad}</td>
                      <td className="px-4 py-2.5 text-right">{row.total_personas}</td>
                      <td className="px-4 py-2.5 text-right font-semibold">{row.total_asignaciones_vigentes}</td>
                      <td className="px-4 py-2.5 text-right font-mono">
                        {Number(row.masa_salarial_vigente).toLocaleString("es-BO", { minimumFractionDigits: 2 })}
                      </td>
                      <td className="px-4 py-2.5 text-right font-mono">
                        {Number(row.sueldo_promedio).toLocaleString("es-BO", { minimumFractionDigits: 2 })}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}

            {vista === "departamentos" && (
              <table className="w-full text-left text-sm">
                <thead className="border-b border-gray-200 bg-gray-50 text-xs uppercase text-gray-500">
                  <tr>
                    <th className="px-4 py-3">Unidad Administrativa</th>
                    <th className="px-4 py-3">Departamento</th>
                    <th className="px-4 py-3 text-right">Personas</th>
                    <th className="px-4 py-3 text-right">Masa Salarial</th>
                    <th className="px-4 py-3 text-right">Mínimo</th>
                    <th className="px-4 py-3 text-right">Máximo</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {data.v_resumen_por_departamento.map((row) => (
                    <tr key={row.departamento_id}>
                      <td className="px-4 py-2.5 text-xs text-gray-500">{row.unidad_administrativa}</td>
                      <td className="px-4 py-2.5 font-semibold text-gray-900">{row.departamento}</td>
                      <td className="px-4 py-2.5 text-right font-semibold">{row.total_personas}</td>
                      <td className="px-4 py-2.5 text-right font-mono">
                        {Number(row.masa_salarial_vigente).toLocaleString("es-BO", { minimumFractionDigits: 2 })}
                      </td>
                      <td className="px-4 py-2.5 text-right font-mono">
                        {Number(row.sueldo_minimo).toLocaleString("es-BO", { minimumFractionDigits: 2 })}
                      </td>
                      <td className="px-4 py-2.5 text-right font-mono">
                        {Number(row.sueldo_maximo).toLocaleString("es-BO", { minimumFractionDigits: 2 })}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}

            {vista === "historial" && (
              <table className="w-full text-left text-sm">
                <thead className="border-b border-gray-200 bg-gray-50 text-xs uppercase text-gray-500">
                  <tr>
                    <th className="px-4 py-3">Persona</th>
                    <th className="px-4 py-3">Cargo</th>
                    <th className="px-4 py-3">Departamento</th>
                    <th className="px-4 py-3">Inicio / Fin</th>
                    <th className="px-4 py-3">Estado</th>
                    <th className="px-4 py-3 text-right">Último Sueldo</th>
                    <th className="px-4 py-3 text-right">Tramos / Anul.</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {data.v_historial_laboral_completo.map((row) => (
                    <tr key={row.asignacion_id}>
                      <td className="px-4 py-2.5 font-semibold text-gray-900">{row.nombre_completo}</td>
                      <td className="px-4 py-2.5 text-gray-800">{row.cargo}</td>
                      <td className="px-4 py-2.5 text-gray-600">{row.departamento}</td>
                      <td className="px-4 py-2.5 font-mono text-xs text-gray-600">
                        {row.fecha_inicio} → {row.fecha_fin ?? "Vigente"}
                      </td>
                      <td className="px-4 py-2.5">
                        <Badge tone={row.estado === "activo" ? "green" : "gray"}>
                          {row.estado === "activo" ? "Vigente" : row.motivo_fin ?? "Cerrada"}
                        </Badge>
                      </td>
                      <td className="px-4 py-2.5 text-right font-mono">
                        {row.ultimo_sueldo_valido != null
                          ? `Bs ${Number(row.ultimo_sueldo_valido).toLocaleString("es-BO", { minimumFractionDigits: 2 })}`
                          : "—"}
                      </td>
                      <td className="px-4 py-2.5 text-right text-xs text-gray-600">
                        {row.cantidad_tramos_salariales} / {row.cantidad_anulaciones}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
};

ReportesPage.getLayout = (page) => <AppLayout>{page}</AppLayout>;

export default ReportesPage;
