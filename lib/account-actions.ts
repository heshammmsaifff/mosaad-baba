"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { getSessionUser, isAdmin } from "@/lib/auth";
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
