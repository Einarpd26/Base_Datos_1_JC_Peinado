"use client";

import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { useRouter } from "next/router";
import type { UserSession } from "@/types";
import { createClient } from "@/lib/supabase/client";
import { logger } from "@/lib/logger";
import { logAuthEvent } from "@/utils/logAuthEvent";

export type RefreshUserResult = {
  success: boolean;
  user?: UserSession;
  error?: string;
  code?: string;
  status?: number;
};

type AuthContextType = {
  user: UserSession | null;
  isLoading: boolean;
  refreshUser: () => Promise<RefreshUserResult>;
  logout: () => Promise<void>;
};

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<UserSession | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const router = useRouter();

  const refreshUser = useCallback(async (): Promise<RefreshUserResult> => {
    try {
      const response = await fetch("/api/auth/me");

      if (response.ok) {
        const data = await response.json();
        setUser(data.user);
        return { success: true, user: data.user };
      }

      let errorData: { error?: string; code?: string } = {};
      try {
        errorData = await response.json();
      } catch (jsonErr) {
        logger.error("Error parseando respuesta JSON de /api/auth/me:", jsonErr);
      }

      setUser(null);
      return {
        success: false,
        error: errorData.error || "Sesión no válida",
        code: errorData.code,
        status: response.status,
      };
    } catch (error) {
      logger.error("Error obteniendo la sesión:", error);
      setUser(null);
      return { success: false, error: "Error de conexión con el servidor de autenticación" };
    }
  }, []);

  const logout = useCallback(async (): Promise<void> => {
    setIsLoading(true);
    try {
      await logAuthEvent({ accion: "CIERRE_SESION" });
      const supabase = createClient();
      await supabase.auth.signOut();
    } catch (error) {
      logger.error("Error cerrando sesión:", error);
    } finally {
      setUser(null);
      setIsLoading(false);
      await router.replace("/login");
    }
  }, [router]);

  useEffect(() => {
    const supabase = createClient();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event) => {
      if (event === "SIGNED_OUT") {
        setUser(null);
        return;
      }
      if (event !== "SIGNED_IN" && event !== "TOKEN_REFRESHED") {
        return;
      }
      void refreshUser();
    });

    let ignore = false;
    async function loadInitialSession() {
      await refreshUser();
      if (!ignore) {
        setIsLoading(false);
      }
    }
    void loadInitialSession();

    const handlePageShow = (event: PageTransitionEvent) => {
      if (event.persisted) {
        void refreshUser();
      }
    };
    window.addEventListener("pageshow", handlePageShow);

    return () => {
      ignore = true;
      subscription.unsubscribe();
      window.removeEventListener("pageshow", handlePageShow);
    };
  }, [refreshUser]);

  return (
    <AuthContext.Provider value={{ user, isLoading, refreshUser, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth debe ser usado dentro de un AuthProvider");
  }
  return context;
}
