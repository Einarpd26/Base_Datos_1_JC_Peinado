"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/router";
import { useState, type ReactNode } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { logger } from "@/lib/logger";
import { cn } from "@/utils/cn";
import { useEscapeKey } from "@/hooks/useEscapeKey";
import {
  MANAGEMENT_GROUP,
  MANAGEMENT_GROUP_LABEL,
  OPERATION_GROUP,
  OPERATION_GROUP_LABEL,
  hasNavPermission,
  type NavItem,
} from "./navItems";

const NAV_ICONS: Record<string, ReactNode> = {
  "/": (
    <svg className="h-full w-full" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5.5v-6h-5v6H4a1 1 0 0 1-1-1v-9.5Z" />
    </svg>
  ),
  "/personas": (
    <svg className="h-full w-full" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="9" cy="8" r="3" />
      <path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6" />
      <path d="M16 5.5a3 3 0 0 1 0 6M21 20c0-2.6-1.7-4.9-4-5.6" />
    </svg>
  ),
  "/reportes": (
    <svg className="h-full w-full" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M4 19h16M7 16V9m5 7V5m5 11v-4" />
    </svg>
  ),
  "/catalogos": (
    <svg className="h-full w-full" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="m12 3 9 5-9 5-9-5 9-5Z" />
      <path d="m3 13 9 5 9-5" />
      <path d="m3 17.5 9 5 9-5" />
    </svg>
  ),
  "/admin/usuarios": (
    <svg className="h-full w-full" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 2 4 6v6c0 4.4 3.4 8.5 8 9.5 4.6-1 8-5.1 8-9.5V6L12 2Z" />
    </svg>
  ),
  "/admin/bitacora": (
    <svg className="h-full w-full" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2" />
      <rect x="9" y="3" width="6" height="4" rx="1" />
      <path d="m9 14 2 2 4-4" />
    </svg>
  ),
};

const DESKTOP_TAB = {
  base: "inline-flex items-center border-b-2 px-1 pb-1.5 text-xs font-semibold transition",
  active: "border-white text-white",
  inactive: "border-transparent text-white/65 hover:text-white",
};

const MOBILE_ITEM = {
  base: "block rounded-xl px-3 py-2 text-sm transition",
  active: "bg-red-50 font-semibold text-red-700",
  inactive: "text-gray-700 hover:bg-gray-50",
};

function NavLink({
  item,
  styles,
  pathname,
  onNavigate,
  iconSize = "h-[18px] w-[18px]",
}: {
  item: NavItem;
  styles: typeof DESKTOP_TAB;
  pathname: string;
  onNavigate?: () => void;
  iconSize?: string;
}) {
  const isActive =
    item.href === "/" ? pathname === "/" : pathname === item.href || pathname.startsWith(`${item.href}/`);
  const icon = NAV_ICONS[item.href];

  return (
    <Link
      href={item.href}
      onClick={onNavigate}
      aria-current={isActive ? "page" : undefined}
      className={cn(styles.base, isActive ? styles.active : styles.inactive, "flex items-center gap-2")}
    >
      {icon && <span className={cn("shrink-0", iconSize)}>{icon}</span>}
      {item.label}
    </Link>
  );
}

export default function Navbar() {
  const { user, logout } = useAuth();
  const router = useRouter();
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const permisos = user?.permisos ?? [];
  const operationItems = OPERATION_GROUP.filter((item) => hasNavPermission(permisos, item));
  const managementItems = MANAGEMENT_GROUP.filter((item) => hasNavPermission(permisos, item));

  const closeDrawer = () => setIsDrawerOpen(false);
  useEscapeKey(closeDrawer, isDrawerOpen);

  const initials = `${user?.nombres?.[0] ?? ""}${user?.apellidos?.[0] ?? ""}`.toUpperCase();

  const handleLogout = async () => {
    setIsLoggingOut(true);
    try {
      await logout();
    } catch (err: unknown) {
      logger.error("Error cerrando sesión:", err);
      setIsLoggingOut(false);
    }
  };

  return (
    <header className="bg-gradient-to-br from-red-900 to-red-600">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-2.5">
        <Link href="/" className="flex items-center gap-2.5">
          <Image
            src="/watts_logo_blanco.png"
            alt="Caramelos Watts"
            width={94}
            height={28}
            priority
            className="h-6 w-auto"
          />
          <span aria-hidden="true" className="hidden h-5 w-px bg-white/20 sm:block" />
          <span className="hidden text-sm font-extrabold tracking-tight text-white sm:block">
            RRHH · INF-312 BD1
          </span>
        </Link>

        <div className="hidden items-center gap-3 lg:flex">
          {user && (
            <>
              <div className="flex h-7 w-7 items-center justify-center rounded-full border border-white/30 bg-white/25 text-xs font-bold text-white">
                {initials}
              </div>
              <div className="text-right leading-tight">
                <p className="text-xs font-semibold text-white">{user.nombre_completo}</p>
                <p className="text-[11px] text-white/75">{user.rol_nombre}</p>
              </div>
            </>
          )}
          <span aria-hidden="true" className="h-5 w-px bg-white/20" />
          <button
            type="button"
            onClick={() => void handleLogout()}
            disabled={isLoggingOut}
            className="text-xs font-semibold text-white/80 transition hover:text-white disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isLoggingOut ? "Cerrando..." : "Cerrar sesión"}
          </button>
        </div>

        <button
          type="button"
          onClick={() => setIsDrawerOpen(true)}
          aria-label="Abrir menú"
          className="rounded-md border border-white/40 p-2 text-white lg:hidden"
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
            <path d="M4 7h16M4 12h16M4 17h16" />
          </svg>
        </button>
      </div>

      <nav className="mx-auto hidden max-w-7xl items-center gap-5 border-t border-white/15 px-6 pt-2 lg:flex">
        {operationItems.map((item) => (
          <NavLink
            key={item.href}
            item={item}
            styles={DESKTOP_TAB}
            pathname={router.pathname}
            iconSize="h-3.5 w-3.5"
          />
        ))}
        {managementItems.length > 0 && (
          <>
            <span aria-hidden="true" className="mb-1.5 h-4 w-px bg-white/20" />
            {managementItems.map((item) => (
              <NavLink
                key={item.href}
                item={item}
                styles={DESKTOP_TAB}
                pathname={router.pathname}
                iconSize="h-3.5 w-3.5"
              />
            ))}
          </>
        )}
      </nav>

      {isDrawerOpen && (
        <>
          <div className="fixed inset-0 z-40 bg-black/40" onClick={closeDrawer} aria-hidden="true" />
          <aside className="fixed right-0 top-0 z-50 flex h-full w-72 flex-col bg-white shadow-2xl">
            <header className="flex items-center justify-between bg-gradient-to-br from-red-900 to-red-600 px-4 py-4">
              <Image
                src="/watts_logo_blanco.png"
                alt="Caramelos Watts"
                width={94}
                height={28}
                className="h-7 w-auto"
              />
              <button
                type="button"
                onClick={closeDrawer}
                aria-label="Cerrar menú"
                className="text-white/80 transition hover:text-white"
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                  <path d="M6 6l12 12M18 6L6 18" />
                </svg>
              </button>
            </header>

            {user && (
              <div className="flex items-center gap-3 border-b border-gray-100 px-4 py-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary-50 text-sm font-bold text-primary-600">
                  {initials}
                </div>
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-gray-900">{user.nombre_completo}</p>
                  <p className="truncate text-xs text-gray-500">{user.rol_nombre}</p>
                </div>
              </div>
            )}

            <nav className="flex-1 space-y-1 overflow-y-auto p-4">
              <p className="px-3 pb-1 text-[10px] font-bold uppercase tracking-[0.08em] text-gray-400">
                {OPERATION_GROUP_LABEL}
              </p>
              {operationItems.map((item) => (
                <NavLink
                  key={item.href}
                  item={item}
                  styles={MOBILE_ITEM}
                  pathname={router.pathname}
                  onNavigate={closeDrawer}
                />
              ))}

              {managementItems.length > 0 && (
                <div className="pt-3">
                  <p className="px-3 pb-1 text-[10px] font-bold uppercase tracking-[0.08em] text-gray-400">
                    {MANAGEMENT_GROUP_LABEL}
                  </p>
                  {managementItems.map((item) => (
                    <NavLink
                      key={item.href}
                      item={item}
                      styles={MOBILE_ITEM}
                      pathname={router.pathname}
                      onNavigate={closeDrawer}
                    />
                  ))}
                </div>
              )}
            </nav>

            <footer className="border-t border-gray-100 p-4">
              <button
                type="button"
                disabled={isLoggingOut}
                onClick={() => {
                  closeDrawer();
                  void handleLogout();
                }}
                className="w-full rounded-xl bg-gray-50 px-3 py-2 text-left text-sm font-semibold text-gray-700 transition hover:bg-gray-100 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {isLoggingOut ? "Cerrando sesión..." : "Cerrar sesión"}
              </button>
            </footer>
          </aside>
        </>
      )}
    </header>
  );
}
