"use client";

import PageLoader from "@/components/ui/PageLoader";
import { useEffect, type ReactNode } from "react";
import { useRouter } from "next/router";
import { useAuth } from "@/contexts/AuthContext";
import Navbar from "./Navbar";
import { logger } from "@/lib/logger";
import { cn } from "@/utils/cn";

export default function AppLayout({
  children,
  flush = false,
}: {
  children: ReactNode;
  flush?: boolean;
}) {
  const { user, isLoading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!isLoading && !user) {
      router.replace("/login").catch((err: unknown) => {
        logger.error("Error redirigiendo a login:", err);
      });
    }
  }, [isLoading, user, router]);

  if (isLoading || !user) {
    return <PageLoader className="min-h-screen bg-gray-50" />;
  }

  return (
    <div className="flex min-h-screen flex-col bg-gray-50">
      <Navbar />
      <main className={cn("mx-auto w-full max-w-7xl flex-1", !flush && "p-4 md:p-6")}>
        {children}
      </main>
    </div>
  );
}
