export type PasswordChangeState = "none" | "required" | "expired";

export function getPasswordChangeState(
  appMetadata: Record<string, unknown> | undefined,
  now = Date.now()
): PasswordChangeState {
  if (appMetadata?.must_change_password !== true) return "none";

  const expiresAt = appMetadata.temp_password_expires_at;
  if (typeof expiresAt === "string" && now > Date.parse(expiresAt)) return "expired";

  return "required";
}

const RECOVERY_AMR_METHODS = ["recovery", "otp", "magiclink"];

export function isRecoverySession(accessToken: string | undefined): boolean {
  if (!accessToken) return false;

  try {
    const payload = accessToken.split(".")[1];
    if (!payload) return false;

    const json = atob(payload.replace(/-/g, "+").replace(/_/g, "/"));
    const { amr } = JSON.parse(json) as { amr?: unknown };
    if (!Array.isArray(amr)) return false;

    const methods = amr.map((entry) =>
      typeof entry === "string" ? entry : (entry as { method?: unknown })?.method
    );

    return (
      !methods.includes("password") &&
      methods.some((m) => typeof m === "string" && RECOVERY_AMR_METHODS.includes(m))
    );
  } catch {
    return false;
  }
}

export const PASSWORD_CHANGE_REQUIRED = "PASSWORD_CHANGE_REQUIRED";
export const TEMP_PASSWORD_EXPIRED = "TEMP_PASSWORD_EXPIRED";
