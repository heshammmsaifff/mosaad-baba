import "server-only";
import { createClient } from "@/lib/supabase/server";

export type UserRole = "user" | "admin" | "moderator";

export type SessionUser = {
  id: string;
  email?: string;
  role: UserRole;
  fullName: string | null;
  phone: string | null;
  city: string | null;
};

/**
 * Returns the signed-in user together with their role from `mb_profiles`,
 * or null when there is no session. Reads cookies → call inside a Suspense
 * boundary (cacheComponents is enabled).
 */
export async function getSessionUser(): Promise<SessionUser | null> {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const claims = data?.claims;
  if (!claims?.sub) return null;

  const { data: profile } = await supabase
    .from("mb_profiles")
    .select("role, full_name, phone, city")
    .eq("id", claims.sub)
    .single();

  return {
    id: claims.sub as string,
    email: claims.email as string | undefined,
    role: (profile?.role as UserRole) ?? "user",
    fullName: (profile?.full_name as string | null) ?? null,
    phone: (profile?.phone as string | null) ?? null,
    city: (profile?.city as string | null) ?? null,
  };
}

/** admin or moderator — the roles allowed into the dashboard. */
export function isStaff(role: UserRole | null | undefined): boolean {
  return role === "admin" || role === "moderator";
}
