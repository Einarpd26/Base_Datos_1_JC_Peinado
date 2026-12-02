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
import type { PageWithLayout, RolCatalogo, Sucursal } from "@/types";

interface CuentaItem {
  persona_id: number;
  usuario_id: string;
  nombre_completo: string;
  nro_documento: string;
  email: string;
  rol_id: number | null;
  rol_codigo: string;
  rol_nombre: string;
  alcance_tipo: "GLOBAL" | "SUCURSAL";
  sucursal_id: number | null;
  sucursal_nombre: string | null;
  bloqueado: boolean;
  estado_bloqueo: "LIBRE" | "BLOQUEO_TEMPORAL" | "BLOQUEO_PERMANENTE";
  mensaje_bloqueo: string | null;
}

interface SinCuentaItem {
  id: number;
  nombre_completo: string;
  nro_documento: string;
  email_personal: string | null;
}

const UsuariosAdminPage: PageWithLayout = () => {
  const { user, isLoading: authLoading } = useAuth();
  const router = useRouter();
  const canManage = user?.permisos.includes("usuarios:gestionar") ?? false;

  const [cuentas, setCuentas] = useState<CuentaItem[]>([]);
  const [sinCuenta, setSinCuenta] = useState<SinCuentaItem[]>([]);
  const [roles, setRoles] = useState<RolCatalogo[]>([]);
  const [sucursales, setSucursales] = useState<Sucursal[]>([]);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const [tempCreated, setTempCreated] = useState<{ email: string; tempPassword: string } | null>(null);

  // Crear acceso
  const [createOpen, setCreateOpen] = useState(false);
  const [personaId, setPersonaId] = useState("");
  const [email, setEmail] = useState("");
  const [rolId, setRolId] = useState("");
  const [alcance, setAlcance] = useState<"GLOBAL" | "SUCURSAL">("GLOBAL");
  const [sucursalId, setSucursalId] = useState("");
  const [submitting, setSubmitting] = useState(false);

  // Editar rol
  const [editTarget, setEditTarget] = useState<CuentaItem | null>(null);

  // Revocar acceso
  const [revokeTarget, setRevokeTarget] = useState<CuentaItem | null>(null);
  const [revoking, setRevoking] = useState(false);

  useEffect(() => {
    if (!authLoading && user && !canManage) {
      void router.replace("/");
    }
  }, [authLoading, user, canManage, router]);

  const [reloadTick, setReloadTick] = useState(0);
  const loadData = useCallback(() => {
    setReloadTick((n) => n + 1);
  }, []);

  useEffect(() => {
    if (!canManage) return;
    let active = true;
    async function load() {
      try {
        const res = await fetch("/api/admin/usuarios");
        if (!res.ok) throw new Error("No se pudo cargar usuarios");
        const json = (await res.json()) as {
          roles: RolCatalogo[];
          sucursales: Sucursal[];
          cuentas: CuentaItem[];
          sinCuenta: SinCuentaItem[];
        };
        if (!active) return;
        setRoles(json.roles);
        setSucursales(json.sucursales);
        setCuentas(json.cuentas);
        setSinCuenta(json.sinCuenta);
      } catch (err: unknown) {
        if (active) {
          setFeedback({ type: "error", text: err instanceof Error ? err.message : "Error cargando usuarios" });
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

  const handleCreateAccess = async () => {
    setSubmitting(true);
    setFeedback(null);
    setTempCreated(null);
    try {
      const res = await fetch("/api/admin/usuarios", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          persona_id: Number(personaId),
          email,
          rol_id: Number(rolId),
          alcance_tipo: alcance,
          sucursal_id: alcance === "SUCURSAL" ? Number(sucursalId) : null,
        }),
      });
      const json = (await res.json()) as {
        error?: string;
        email?: string;
        tempPassword?: string;
      };
      if (!res.ok) {
        setFeedback({ type: "error", text: json.error ?? "No se pudo crear el acceso" });
        return;
      }
      setCreateOpen(false);
      if (json.email && json.tempPassword) {
        setTempCreated({ email: json.email, tempPassword: json.tempPassword });
      }
      setFeedback({ type: "success", text: "Cuenta creada con cambio obligatorio de contraseña en el primer ingreso." });
      await loadData();
    } catch {
      setFeedback({ type: "error", text: "Error de conexión al crear cuenta." });
    } finally {
      setSubmitting(false);
    }
  };

  const handleChangeRole = async () => {
    if (!editTarget) return;
    setSubmitting(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/admin/usuarios", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          persona_id: editTarget.persona_id,
          accion: "cambiar_rol",
          rol_id: Number(rolId),
          alcance_tipo: alcance,
          sucursal_id: alcance === "SUCURSAL" ? Number(sucursalId) : null,
        }),
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) {
        setFeedback({ type: "error", text: json.error ?? "No se pudo actualizar rol" });
        return;
      }
      setEditTarget(null);
      setFeedback({ type: "success", text: "Rol y alcance actualizados correctamente." });
      await loadData();
    } catch {
      setFeedback({ type: "error", text: "Error de conexión al actualizar rol." });
    } finally {
      setSubmitting(false);
    }
  };

  const handleRevoke = async () => {
    if (!revokeTarget) return;
    setRevoking(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/admin/usuarios", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ persona_id: revokeTarget.persona_id, accion: "revocar" }),
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) {
        setFeedback({ type: "error", text: json.error ?? "No se pudo revocar acceso" });
        setRevokeTarget(null);
        return;
      }
      setRevokeTarget(null);
      setFeedback({ type: "success", text: `Acceso web revocado para ${revokeTarget.nombre_completo}.` });
      await loadData();
    } catch {
      setFeedback({ type: "error", text: "Error de conexión al revocar acceso." });
    } finally {
      setRevoking(false);
    }
  };

  const handleUnlock = async (cuenta: CuentaItem) => {
    setFeedback(null);
    try {
      const res = await fetch("/api/admin/unlock-user", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: cuenta.email }),
      });
      const json = (await res.json()) as { error?: string; message?: string };
      if (!res.ok) {
        setFeedback({ type: "error", text: json.error ?? "No se pudo desbloquear" });
        return;
      }
      setFeedback({ type: "success", text: json.message ?? "Cuenta desbloqueada." });
      await loadData();
    } catch {
      setFeedback({ type: "error", text: "Error de conexión al desbloquear cuenta." });
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-xl font-extrabold tracking-tight text-gray-900">Usuarios, Roles y Seguridad</h1>
          <p className="text-sm text-gray-600">
            Gestión de accesos web (`auth.users` + `public.usuario_roles`) y desbloqueo de intentos fallidos (`public.intentos_login`).
          </p>
        </div>
        <Button
          onClick={() => {
            setPersonaId(sinCuenta[0] ? String(sinCuenta[0].id) : "");
            setEmail(sinCuenta[0]?.email_personal ?? "");
            setRolId(roles[0] ? String(roles[0].id) : "");
            setAlcance("GLOBAL");
            setSucursalId("");
            setCreateOpen(true);
          }}
          disabled={sinCuenta.length === 0}
        >
          + Otorgar Acceso Web
        </Button>
      </div>

      {feedback && (
        <Alert state={feedback.type} onClose={() => setFeedback(null)}>
          {feedback.text}
        </Alert>
      )}

      {tempCreated && (
        <Alert state="warning" title="Contraseña Temporal Generada (se muestra una sola vez)" onClose={() => setTempCreated(null)}>
          <p>
            Correo: <strong className="font-mono">{tempCreated.email}</strong>
          </p>
          <p>
            Contraseña temporal (vigencia 72h): <strong className="font-mono text-base">{tempCreated.tempPassword}</strong>
          </p>
        </Alert>
      )}

      {loading ? (
        <PageLoader />
      ) : (
        <div className="overflow-hidden rounded-card bg-white shadow-card">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-gray-200 bg-gray-50 text-xs uppercase text-gray-500">
                <tr>
                  <th className="px-4 py-3">Persona</th>
                  <th className="px-4 py-3">Correo de Acceso</th>
                  <th className="px-4 py-3">Rol RBAC</th>
                  <th className="px-4 py-3">Alcance</th>
                  <th className="px-4 py-3">Estado Seguridad</th>
                  <th className="px-4 py-3 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {cuentas.map((c) => (
                  <tr key={c.persona_id} className="hover:bg-gray-50/70">
                    <td className="px-4 py-3">
                      <p className="font-semibold text-gray-900">{c.nombre_completo}</p>
                      <p className="font-mono text-xs text-gray-500">Doc: {c.nro_documento}</p>
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-gray-700">{c.email}</td>
                    <td className="px-4 py-3">
                      <Badge tone="blue">{c.rol_nombre}</Badge>
                    </td>
                    <td className="px-4 py-3 text-xs text-gray-700">
                      {c.alcance_tipo === "GLOBAL" ? "GLOBAL" : `SUCURSAL (${c.sucursal_nombre ?? c.sucursal_id})`}
                    </td>
                    <td className="px-4 py-3">
                      {c.bloqueado ? (
                        <Badge tone="red">{c.estado_bloqueo === "BLOQUEO_PERMANENTE" ? "Bloqueo Permanente" : "Bloqueo Temporal"}</Badge>
                      ) : (
                        <Badge tone="green">Activo</Badge>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex gap-3">
                        {c.bloqueado && (
                          <button
                            type="button"
                            onClick={() => void handleUnlock(c)}
                            className="text-xs font-bold text-emerald-700 hover:underline"
                          >
                            Desbloquear
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            setEditTarget(c);
                            setRolId(String(c.rol_id ?? roles[0]?.id ?? ""));
                            setAlcance(c.alcance_tipo);
                            setSucursalId(c.sucursal_id ? String(c.sucursal_id) : "");
                          }}
                          className="text-xs font-semibold text-primary-600 hover:underline"
                        >
                          Cambiar rol
                        </button>
                        {c.persona_id !== user.id_persona && (
                          <button
                            type="button"
                            onClick={() => setRevokeTarget(c)}
                            className="text-xs font-semibold text-gray-500 hover:text-red-600"
                          >
                            Revocar
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Hoja: Crear acceso */}
      <HojaFormulario
        abierta={createOpen}
        titulo="Otorgar Acceso Web a Persona"
        subtitulo="Genera usuario en auth.users con contraseña temporal y asigna rol en public.usuario_roles"
        bloqueada={submitting}
        onEnviar={() => void handleCreateAccess()}
        onCerrar={() => setCreateOpen(false)}
        pie={
          <>
            <Button type="button" variant="secondary" onClick={() => setCreateOpen(false)} className="flex-1">
              Cancelar
            </Button>
            <Button type="submit" isLoading={submitting} className="flex-1">
              Crear Acceso
            </Button>
          </>
        }
      >
        <Select
          label="Persona (sin cuenta web)"
          value={personaId}
          onChange={(e) => {
            const idStr = e.target.value;
            setPersonaId(idStr);
            const found = sinCuenta.find((p) => String(p.id) === idStr);
            if (found?.email_personal) setEmail(found.email_personal);
          }}
          required
        >
          {sinCuenta.map((p) => (
            <option key={p.id} value={p.id}>
              {p.nombre_completo} ({p.nro_documento})
            </option>
          ))}
        </Select>
        <Input label="Correo de Acceso" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        <Select label="Rol RBAC" value={rolId} onChange={(e) => setRolId(e.target.value)} required>
          {roles.map((r) => (
            <option key={r.id} value={r.id}>
              {r.nombre} ({r.codigo})
            </option>
          ))}
        </Select>
        <Select
          label="Alcance Territorial"
          value={alcance}
          onChange={(e) => setAlcance(e.target.value as "GLOBAL" | "SUCURSAL")}
          required
        >
          <option value="GLOBAL">GLOBAL (todas las sucursales)</option>
          <option value="SUCURSAL">SUCURSAL (una sede específica)</option>
        </Select>
        {alcance === "SUCURSAL" && (
          <Select label="Sucursal" value={sucursalId} onChange={(e) => setSucursalId(e.target.value)} required>
            <option value="">Seleccionar sucursal...</option>
            {sucursales.map((s) => (
              <option key={s.id} value={s.id}>
                {s.nombre} ({s.ciudad})
              </option>
            ))}
          </Select>
        )}
      </HojaFormulario>

      {/* Hoja: Editar rol */}
      <HojaFormulario
        abierta={editTarget !== null}
        titulo="Cambiar Rol y Alcance"
        subtitulo={editTarget?.nombre_completo}
        bloqueada={submitting}
        onEnviar={() => void handleChangeRole()}
        onCerrar={() => setEditTarget(null)}
        pie={
          <>
            <Button type="button" variant="secondary" onClick={() => setEditTarget(null)} className="flex-1">
              Cancelar
            </Button>
            <Button type="submit" isLoading={submitting} className="flex-1">
              Actualizar Rol
            </Button>
          </>
        }
      >
        <Select label="Rol RBAC" value={rolId} onChange={(e) => setRolId(e.target.value)} required>
          {roles.map((r) => (
            <option key={r.id} value={r.id}>
              {r.nombre}
            </option>
          ))}
        </Select>
        <Select
          label="Alcance Territorial"
          value={alcance}
          onChange={(e) => setAlcance(e.target.value as "GLOBAL" | "SUCURSAL")}
          required
        >
          <option value="GLOBAL">GLOBAL</option>
          <option value="SUCURSAL">SUCURSAL</option>
        </Select>
        {alcance === "SUCURSAL" && (
          <Select label="Sucursal" value={sucursalId} onChange={(e) => setSucursalId(e.target.value)} required>
            <option value="">Seleccionar sucursal...</option>
            {sucursales.map((s) => (
              <option key={s.id} value={s.id}>
                {s.nombre} ({s.ciudad})
              </option>
            ))}
          </Select>
        )}
      </HojaFormulario>

      <ModalConfirmacion
        abierto={revokeTarget !== null}
        titulo="Revocar Acceso Web"
        confirmLabel="Revocar Acceso"
        cargando={revoking}
        onConfirmar={() => void handleRevoke()}
        onCancelar={() => setRevokeTarget(null)}
      >
        <p>
          ¿Seguro que querés revocar el acceso web de <strong>{revokeTarget?.nombre_completo}</strong>? Su registro laboral en{" "}
          <span className="font-mono">rrhh.personas</span> se mantendrá intacto.
        </p>
      </ModalConfirmacion>
    </div>
  );
};

UsuariosAdminPage.getLayout = (page) => <AppLayout>{page}</AppLayout>;

export default UsuariosAdminPage;
