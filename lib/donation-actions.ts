"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { getSessionUser, isAdmin } from "@/lib/auth";
import { toLocale } from "@/i18n/config";

import { revalidateDonationCache } from "@/lib/cached";
import { createAnonClient } from "@/lib/supabase/anon";

export type DonationResult = { ok: boolean; error?: string };

function str(fd: FormData, key: string): string {
  const v = fd.get(key);
  return typeof v === "string" ? v.trim() : "";
}

async function requireAdmin(): Promise<boolean> {
  const user = await getSessionUser();
  return !!user && isAdmin(user.role);
}

/** Admin: add or edit a donation channel. */
export async function saveDonationMethod(
  formData: FormData,
): Promise<DonationResult> {
  try {
    if (!(await requireAdmin())) return { ok: false, error: "unauthorized" };

    const kind = str(formData, "kind");
    const label = str(formData, "label");
    const value = str(formData, "value");
    if (!["wallet", "instapay"].includes(kind) || !label || !value) {
      return { ok: false, error: "invalid" };
    }

    const supabase = await createClient();
    const locale = toLocale(str(formData, "locale"));
    const id = str(formData, "id");
    const payload = {
      kind,
      label,
      value,
      is_visible: str(formData, "is_visible") !== "0",
      sort_order: Number(str(formData, "sort_order") || 0),
    };

    const { error } = id
      ? await supabase.from("mb_donation_methods").update(payload).eq("id", id)
      : await supabase.from("mb_donation_methods").insert(payload);
    if (error) return { ok: false, error: error.message };

    revalidateDonationCache();
    revalidatePath(`/${locale}/dashboard/donations`);
    revalidatePath(`/${locale}/donate`);
    return { ok: true };
  } catch {
    return { ok: false, error: "generic" };
  }
}

export async function deleteDonationMethod(
  formData: FormData,
): Promise<DonationResult> {
  try {
    if (!(await requireAdmin())) return { ok: false, error: "unauthorized" };
    const supabase = await createClient();
    const locale = toLocale(str(formData, "locale"));
    const { error } = await supabase
      .from("mb_donation_methods")
      .delete()
      .eq("id", str(formData, "id"));
    if (error) return { ok: false, error: error.message };
    revalidateDonationCache();
    revalidatePath(`/${locale}/dashboard/donations`);
    revalidatePath(`/${locale}/donate`);
    return { ok: true };
  } catch {
    return { ok: false, error: "generic" };
  }
}

/** Public: count a visit to the donate page (whitelisted metric RPC). */
export async function trackDonationView(): Promise<void> {
  try {
    const supabase = createAnonClient();
    await supabase.rpc("mb_increment_metric", { p_key: "donation_page_views" });
  } catch {
    // never let analytics break the page
  }
}
