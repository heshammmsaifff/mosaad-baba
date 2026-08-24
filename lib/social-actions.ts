"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { getSessionUser, isAdmin } from "@/lib/auth";
import { SOCIAL_PLATFORMS, type SocialPlatform } from "@/lib/social-types";
import { toLocale } from "@/i18n/config";
import { revalidateSocialCache } from "@/lib/cached";

export type SocialActionResult = { ok: boolean; error?: string };

function str(fd: FormData, key: string): string {
  const v = fd.get(key);
  return typeof v === "string" ? v.trim() : "";
}

async function requireAdmin(): Promise<boolean> {
  const user = await getSessionUser();
  return !!user && isAdmin(user.role);
}

/** Social links render in root layout, footer, contact page, and floating button. */
function revalidateSite(locale: string) {
  revalidatePath("/", "layout");
  revalidatePath(`/${locale}`);
  revalidatePath(`/${locale}/contact`);
  revalidatePath(`/${locale}/dashboard/social`);
}

/** Add or update one platform's link (value / visibility / order). */
export async function saveSocialLink(
  formData: FormData,
): Promise<SocialActionResult> {
  try {
    if (!(await requireAdmin())) return { ok: false, error: "unauthorized" };

    const platform = str(formData, "platform") as SocialPlatform;
    const value = str(formData, "value");
    if (!SOCIAL_PLATFORMS.includes(platform) || !value) {
      return { ok: false, error: "invalid" };
    }

    const supabase = await createClient();
    const locale = toLocale(str(formData, "locale"));
    const { error } = await supabase.from("mb_social_links").upsert(
      {
        platform,
        value,
        is_visible: str(formData, "is_visible") === "1",
        sort_order: Number(str(formData, "sort_order") || 0),
      },
      { onConflict: "platform" },
    );
    if (error) return { ok: false, error: error.message };

    revalidateSocialCache();
    revalidateSite(locale);
    return { ok: true };
  } catch {
    return { ok: false, error: "generic" };
  }
}

/** Remove a platform entirely. */
export async function deleteSocialLink(
  formData: FormData,
): Promise<SocialActionResult> {
  try {
    if (!(await requireAdmin())) return { ok: false, error: "unauthorized" };

    const supabase = await createClient();
    const locale = toLocale(str(formData, "locale"));
    const { error } = await supabase
      .from("mb_social_links")
      .delete()
      .eq("platform", str(formData, "platform"));
    if (error) return { ok: false, error: error.message };

    revalidateSocialCache();
    revalidateSite(locale);
    return { ok: true };
  } catch {
    return { ok: false, error: "generic" };
  }
}
