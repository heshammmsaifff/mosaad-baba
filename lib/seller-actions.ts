"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { getSessionUser, isAdmin } from "@/lib/auth";
import { toLocale } from "@/i18n/config";

export type SellerActionResult = { ok: boolean };

function str(fd: FormData, key: string): string {
  const v = fd.get(key);
  return typeof v === "string" ? v.trim() : "";
}

/** Admin approves / rejects / re-pends a seller account. */
export async function setSellerStatus(
  formData: FormData,
): Promise<SellerActionResult> {
  try {
    const user = await getSessionUser();
    if (!user || !isAdmin(user.role)) return { ok: false };

    const status = str(formData, "status");
    if (!["pending", "approved", "rejected"].includes(status)) return { ok: false };

    const supabase = await createClient();
    const locale = toLocale(str(formData, "locale"));
    const { error } = await supabase
      .from("mb_profiles")
      .update({ seller_status: status })
      .eq("id", str(formData, "id"))
      .eq("role", "seller");

    if (error) return { ok: false };
    revalidatePath(`/${locale}/dashboard/sellers`);
    return { ok: true };
  } catch {
    return { ok: false };
  }
}
