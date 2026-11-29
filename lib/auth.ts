import "server-only";
import { toMarket, type Market } from "@/lib/market";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export type UserRole = "user" | "admin" | "seller" | "employee";

export type SellerStatus = "pending" | "approved" | "rejected";

export type SessionUser = {
  id: string;
  email?: string;
  role: UserRole;
  sellerStatus: SellerStatus | null;
  fullName: string | null;
  phone: string | null;
  city: string | null;
  /** Market the account belongs to (sellers sell only there). */
  market: Market;
};

/**
 * Returns the signed-in user together with their role from `mb_profiles`,
 * or null when there is no session. Reads cookies → call inside a Suspense
 * boundary (cacheComponents is enabled).
 */
export async function getSessionUser(): Promise<SessionUser | null> {
  const supabase = await createClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) return null;

  const { data: profile } = await supabase
    .from("mb_profiles")
    .select("role, seller_status, full_name, phone, city, market")
    .eq("id", user.id)
    .maybeSingle();

  const metadataName =
    (user.user_metadata?.full_name as string) ||
    (user.user_metadata?.name as string) ||
    null;

  return {
    id: user.id,
    email: user.email,
    role: (profile?.role as UserRole) ?? "user",
    sellerStatus: (profile?.seller_status as SellerStatus | null) ?? null,
    fullName: (profile?.full_name as string | null) ?? metadataName,
    phone: (profile?.phone as string | null) ?? (user.phone as string | null) ?? null,
    city: (profile?.city as string | null) ?? null,
    market: toMarket(profile?.market),
  };
}

/** Staff = admin or employee. */
export function isStaff(role: UserRole | null | undefined): boolean {
  return role === "admin" || role === "employee";
}

export function isAdmin(role: UserRole | null | undefined): boolean {
  return role === "admin";
}

/** Seller whose account an admin has approved. */
export function isApprovedSeller(user: SessionUser | null): boolean {
  return user?.role === "seller" && user.sellerStatus === "approved";
}

export function isEmployee(role: UserRole | null | undefined): boolean {
  return role === "employee";
}

/** Anyone allowed into the dashboard shell: admin, approved seller, or employee. */
export function canAccessDashboard(user: SessionUser | null): boolean {
  return user?.role === "admin" || user?.role === "employee" || isApprovedSeller(user);
}

/** Anyone allowed to view the exclusive Importers section: admin, employee, or seller. */
export function canViewImporters(user: SessionUser | null): boolean {
  return user?.role === "admin" || user?.role === "employee" || user?.role === "seller";
}

/** Page guard for admin-only dashboard routes; bounces sellers to the overview. */
export async function requireAdminPage(locale: string): Promise<SessionUser> {
  const user = await getSessionUser();
  if (!user || user.role !== "admin") redirect(`/${locale}/dashboard`);
  return user;
}

/** Page guard for staff dashboard routes (admin or employee). */
export async function requireStaffPage(locale: string): Promise<SessionUser> {
  const user = await getSessionUser();
  if (!user || (user.role !== "admin" && user.role !== "employee")) {
    redirect(`/${locale}/dashboard`);
  }
  return user;
}

/** Page guard for traders/partners routes (admin, employee, seller). */
export async function requireTraderPage(locale: string): Promise<SessionUser> {
  const user = await getSessionUser();
  if (!user || (user.role !== "admin" && user.role !== "employee" && user.role !== "seller")) {
    redirect(`/${locale}/auth/login?next=/${locale}/importers`);
  }
  return user;
}
