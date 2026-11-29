"use server";

import { revalidatePath } from "next/cache";
import { requestMarket } from "@/lib/market-server";
import { createClient } from "@/lib/supabase/server";
import { getSessionUser, isStaff } from "@/lib/auth";
import { uploadImage, HERO_FOLDER } from "@/lib/cloudinary";
import { revalidateHeroCache } from "@/lib/cached";
import { toLocale } from "@/i18n/config";
import { HERO_TEXT_SIZES, type HeroTextSize } from "@/lib/catalog";

export type HeroFormState = {
  ok?: boolean;
  error?: string;
  fieldErrors?: Record<string, string>;
};

export type HeroDeleteResult = { ok: boolean; error?: string };

async function requireStaffUser() {
  const user = await getSessionUser();
  if (!user || !isStaff(user.role)) {
    throw new Error("UNAUTHORIZED");
  }
  return user;
}

function str(fd: FormData, key: string): string {
  const v = fd.get(key);
  return typeof v === "string" ? v.trim() : "";
}

function bool(fd: FormData, key: string): boolean {
  return fd.get(key) === "on";
}

/** Hex colour picked in the dashboard; empty/invalid falls back to the theme default. */
function color(fd: FormData, key: string): string | null {
  const v = str(fd, key);
  return /^#[0-9a-f]{3}([0-9a-f]{3})?$/i.test(v) ? v.toLowerCase() : null;
}

function textSize(fd: FormData, key: string): HeroTextSize {
  const v = str(fd, key) as HeroTextSize;
  return HERO_TEXT_SIZES.includes(v) ? v : "md";
}

function num(fd: FormData, key: string, fallback = 0): number {
  const v = fd.get(key);
  const n = Number(v);
  return isNaN(n) ? fallback : n;
}

export async function saveHeroSlide(
  _prev: HeroFormState,
  formData: FormData,
): Promise<HeroFormState> {
  try {
    await requireStaffUser();
    const supabase = await createClient();
    const locale = toLocale(str(formData, "locale"));
    const id = str(formData, "id");

    const payload: Record<string, unknown> = {
      title_ar: str(formData, "title_ar") || null,
      title_en: str(formData, "title_en") || null,
      subtitle_ar: str(formData, "subtitle_ar") || null,
      subtitle_en: str(formData, "subtitle_en") || null,
      kicker_ar: str(formData, "kicker_ar") || null,
      kicker_en: str(formData, "kicker_en") || null,
      badge_ar: str(formData, "badge_ar") || null,
      badge_en: str(formData, "badge_en") || null,
      cta_text_ar: str(formData, "cta_text_ar") || null,
      cta_text_en: str(formData, "cta_text_en") || null,
      cta_link: str(formData, "cta_link") || "/shop",
      title_color: color(formData, "title_color"),
      title_size: textSize(formData, "title_size"),
      subtitle_color: color(formData, "subtitle_color"),
      subtitle_size: textSize(formData, "subtitle_size"),
      sort_order: num(formData, "sort_order", 0),
      is_active: bool(formData, "is_active"),
    };

    const file = formData.get("image");
    if (file instanceof File && file.size > 0) {
      payload.image_url = await uploadImage(file, HERO_FOLDER);
    } else if (!id) {
      return {
        error:
          locale === "ar"
            ? "من فضلك اختر صورة لسلايد الهيرو."
            : "Please choose an image for the hero slide.",
      };
    }

    if (id) {
      const { error } = await supabase
        .from("mb_hero_slides")
        .update(payload)
        .eq("id", id)
        .eq("market", await requestMarket());
      if (error) return { error: error.message };
    } else {
      const { error } = await supabase
        .from("mb_hero_slides")
        .insert({ ...payload, market: await requestMarket() });
      if (error) return { error: error.message };
    }

    revalidateHeroCache();
    revalidatePath(`/${locale}`);
    revalidatePath(`/${locale}/dashboard/hero`);
    return { ok: true };
  } catch (e) {
    return { error: e instanceof Error ? e.message : "error" };
  }
}

export async function deleteHeroSlide(formData: FormData): Promise<HeroDeleteResult> {
  try {
    await requireStaffUser();
    const supabase = await createClient();
    const locale = toLocale(str(formData, "locale"));
    const id = str(formData, "id");

    const { error } = await supabase.from("mb_hero_slides").delete().eq("id", id);
    if (error) return { ok: false, error: error.message };

    revalidateHeroCache();
    revalidatePath(`/${locale}`);
    revalidatePath(`/${locale}/dashboard/hero`);
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "error" };
  }
}
