"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { getSessionUser, isAdmin, isStaff } from "@/lib/auth";
import { createServiceClient } from "@/lib/supabase/service";
import { toLocale } from "@/i18n/config";

export type AccountActionResult = { ok: boolean };

function str(fd: FormData, key: string): string {
  const v = fd.get(key);
  return typeof v === "string" ? v.trim() : "";
}

export async function setUserRole(
  formData: FormData,
): Promise<AccountActionResult> {
  try {
    const user = await getSessionUser();
    if (!user || !isAdmin(user.role)) return { ok: false };

    const targetRole = str(formData, "role");
    if (!["user", "employee"].includes(targetRole)) return { ok: false };

    const targetId = str(formData, "id");
    if (targetId === user.id) return { ok: false };

    const supabase = await createClient();
    const { error } = await supabase
      .from("mb_profiles")
      .update({ role: targetRole })
      .eq("id", targetId)
      .in("role", ["user", "employee"]);

    if (error) return { ok: false };
    const locale = toLocale(str(formData, "locale"));
    revalidatePath(`/${locale}/dashboard/accounts`);
    return { ok: true };
  } catch {
    return { ok: false };
  }
}

export type DeleteAccountResult = { ok: true } | { ok: false; error: string };

/**
 * Permanently deletes the signed-in user's account (required by the App Store
 * for any app that lets people sign up).
 *
 * - The profile row cascades away; orders and reviews keep their history with
 *   user_id set to null.
 * - A seller's products would otherwise fall back to seller_id = null, which
 *   means "store product". They are hidden first so a deleted seller's items
 *   never turn into the store's own listings.
 * - Staff accounts are not self-deletable, so an admin can't lock the store out.
 */
export async function deleteMyAccount(locale: string): Promise<DeleteAccountResult> {
  const isAr = locale === "ar";
  const user = await getSessionUser();
  if (!user) {
    return { ok: false, error: isAr ? "سجّل الدخول أولاً." : "Please sign in first." };
  }
  if (isStaff(user.role)) {
    return {
      ok: false,
      error: isAr
        ? "حسابات الإدارة والموظفين لا تُحذف من هنا. تواصل مع مدير المتجر."
        : "Admin and staff accounts can't be deleted here. Contact the store owner.",
    };
  }

  const admin = createServiceClient();
  if (!admin) {
    return {
      ok: false,
      error: isAr ? "حذف الحساب غير متاح حالياً." : "Account deletion is unavailable right now.",
    };
  }

  if (user.role === "seller") {
    const { error } = await admin
      .from("mb_products")
      .update({ is_active: false })
      .eq("seller_id", user.id);
    if (error) return { ok: false, error: error.message };
  }

  const { error } = await admin.auth.admin.deleteUser(user.id);
  if (error) return { ok: false, error: error.message };
  return { ok: true };
}
