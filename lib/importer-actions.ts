"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { getSessionUser } from "@/lib/auth";
import { uploadImage } from "@/lib/cloudinary";
import { revalidateImportersCache } from "@/lib/cached";
import { toLocale } from "@/i18n/config";
import type { ImporterOrderStatus } from "@/lib/importer-types";

export type FormState = {
  ok?: boolean;
  error?: string;
};

export type DeleteResult = {
  ok: boolean;
  error?: string;
};

async function requireStaff(): Promise<boolean> {
  const user = await getSessionUser();
  return !!user && (user.role === "admin" || user.role === "employee");
}

function str(fd: FormData, key: string): string {
  const v = fd.get(key);
  return typeof v === "string" ? v.trim() : "";
}

function revalidateImporterPaths(locale: string) {
  revalidateImportersCache();
  revalidatePath(`/${locale}/importers`);
  revalidatePath(`/${locale}/dashboard/importers`);
}

export async function saveImporter(
  _prevState: FormState,
  formData: FormData,
): Promise<FormState> {
  try {
    if (!(await requireStaff())) {
      return { ok: false, error: "غير مصرح لك بتنفيذ هذا الإجراء" };
    }

    const locale = toLocale(str(formData, "locale"));
    const id = str(formData, "id");
    const name_ar = str(formData, "name_ar");
    const name_en = str(formData, "name_en") || null;
    const description_ar = str(formData, "description_ar");
    const description_en = str(formData, "description_en") || null;
    const specialties_ar = str(formData, "specialties_ar");
    const specialties_en = str(formData, "specialties_en") || null;
    const phone = str(formData, "phone") || null;
    const whatsapp = str(formData, "whatsapp") || null;
    const email = str(formData, "email") || null;
    const website = str(formData, "website") || null;
    const is_active = formData.get("is_active") === "on" || formData.get("is_active") === "true";
    const is_pinned = formData.get("is_pinned") === "on" || formData.get("is_pinned") === "true";
    const sort_order = Number(str(formData, "sort_order") || 0);

    if (!name_ar || !description_ar || !specialties_ar) {
      return { ok: false, error: "يرجى ملء جميع الحقول الإلزامية (اسم المستورد، الوصف، والمنتجات المتخصص بها)" };
    }

    // Process kept images
    const rawKept = str(formData, "kept_images");
    let images: string[] = [];
    if (rawKept) {
      try {
        const parsed = JSON.parse(rawKept);
        if (Array.isArray(parsed)) {
          images = parsed.map((item: any) => (typeof item === "string" ? item : item.url)).filter(Boolean);
        }
      } catch {
        images = [];
      }
    }

    // Process new images (max 2 total)
    const newFiles = formData.getAll("newImages") as File[];
    for (const f of newFiles) {
      if (f && typeof f === "object" && "size" in f && f.size > 0 && images.length < 2) {
        const url = await uploadImage(f, "mosaad-baba/importers");
        images.push(url);
      }
    }

    const supabase = await createClient();
    const payload = {
      name_ar,
      name_en,
      description_ar,
      description_en,
      specialties_ar,
      specialties_en,
      images,
      phone,
      whatsapp,
      email,
      website,
      is_active,
      is_pinned,
      sort_order,
      updated_at: new Date().toISOString(),
    };

    if (id) {
      const { error } = await supabase
        .from("mb_importers")
        .update(payload)
        .eq("id", id);
      if (error) return { ok: false, error: error.message };
    } else {
      const { error } = await supabase
        .from("mb_importers")
        .insert(payload);
      if (error) return { ok: false, error: error.message };
    }

    revalidateImporterPaths(locale);
    return { ok: true };
  } catch (err: any) {
    return { ok: false, error: err?.message || "حدث خطأ غير متوقع أثناء الحفظ" };
  }
}

export async function deleteImporter(formData: FormData): Promise<DeleteResult> {
  try {
    if (!(await requireStaff())) {
      return { ok: false, error: "unauthorized" };
    }

    const id = str(formData, "id");
    const locale = toLocale(str(formData, "locale"));
    if (!id) return { ok: false, error: "invalid_id" };

    const supabase = await createClient();
    const { error } = await supabase
      .from("mb_importers")
      .delete()
      .eq("id", id);

    if (error) return { ok: false, error: error.message };

    revalidateImporterPaths(locale);
    return { ok: true };
  } catch {
    return { ok: false, error: "generic" };
  }
}

export async function toggleImporterActive(
  id: string,
  isActive: boolean,
  locale: string,
): Promise<{ ok: boolean; error?: string }> {
  try {
    if (!(await requireStaff())) {
      return { ok: false, error: "unauthorized" };
    }

    const supabase = await createClient();
    const { error } = await supabase
      .from("mb_importers")
      .update({ is_active: isActive, updated_at: new Date().toISOString() })
      .eq("id", id);

    if (error) return { ok: false, error: error.message };

    revalidateImporterPaths(locale);
    return { ok: true };
  } catch {
    return { ok: false, error: "generic" };
  }
}

export async function toggleImporterPinned(
  id: string,
  isPinned: boolean,
  locale: string,
): Promise<{ ok: boolean; error?: string }> {
  try {
    if (!(await requireStaff())) {
      return { ok: false, error: "unauthorized" };
    }

    const supabase = await createClient();
    const { error } = await supabase
      .from("mb_importers")
      .update({ is_pinned: isPinned, updated_at: new Date().toISOString() })
      .eq("id", id);

    if (error) return { ok: false, error: error.message };

    revalidateImporterPaths(locale);
    return { ok: true };
  } catch {
    return { ok: false, error: "generic" };
  }
}

// ─── Trader Importer Orders (طلب بضاعة من المستورد) ───────────────────────────

export async function submitImporterOrder(
  _prevState: FormState,
  formData: FormData,
): Promise<FormState> {
  try {
    const user = await getSessionUser();
    if (!user) {
      return { ok: false, error: "يجب تسجيل الدخول لتقديم طلب استيراد" };
    }

    const locale = toLocale(str(formData, "locale"));
    const importer_id = str(formData, "importer_id") || null;
    const importer_name = str(formData, "importer_name");
    const trader_name = str(formData, "trader_name") || user.fullName || "تاجر";
    const trader_phone = str(formData, "trader_phone") || user.phone || "";
    const trader_whatsapp = str(formData, "trader_whatsapp") || null;
    const trader_email = str(formData, "trader_email") || user.email || null;
    const items_description = str(formData, "items_description");
    const quantity_notes = str(formData, "quantity_notes") || null;

    if (!importer_name || !trader_phone || !items_description) {
      return { ok: false, error: "يرجى ملء رقم الهاتف وتفاصيل البضائع المطلوبة" };
    }

    const supabase = await createClient();
    const { error } = await supabase.from("mb_importer_orders").insert({
      importer_id,
      importer_name,
      trader_id: user.id,
      trader_name,
      trader_phone,
      trader_whatsapp,
      trader_email,
      items_description,
      quantity_notes,
      status: "new",
      updated_at: new Date().toISOString(),
    });

    if (error) return { ok: false, error: error.message };

    revalidatePath(`/${locale}/dashboard/importers`);
    revalidatePath(`/${locale}/dashboard/my-importer-orders`);
    return { ok: true };
  } catch (err: any) {
    return { ok: false, error: err?.message || "فشل إرسال الطلب، حاول مرة أخرى" };
  }
}

export async function updateImporterOrderStatus(
  orderId: string,
  status: ImporterOrderStatus,
  adminNotes?: string,
  locale = "ar",
): Promise<{ ok: boolean; error?: string }> {
  try {
    if (!(await requireStaff())) {
      return { ok: false, error: "unauthorized" };
    }

    const supabase = await createClient();
    const payload: any = {
      status,
      updated_at: new Date().toISOString(),
    };
    if (adminNotes !== undefined) {
      payload.admin_notes = adminNotes;
    }

    const { error } = await supabase
      .from("mb_importer_orders")
      .update(payload)
      .eq("id", orderId);

    if (error) return { ok: false, error: error.message };

    revalidatePath(`/${locale}/dashboard/importers`);
    revalidatePath(`/${locale}/dashboard/my-importer-orders`);
    return { ok: true };
  } catch {
    return { ok: false, error: "generic" };
  }
}

export async function deleteImporterOrder(
  formData: FormData,
): Promise<DeleteResult> {
  try {
    if (!(await requireStaff())) {
      return { ok: false, error: "unauthorized" };
    }

    const id = str(formData, "id");
    const locale = toLocale(str(formData, "locale"));
    if (!id) return { ok: false, error: "invalid_id" };

    const supabase = await createClient();
    const { error } = await supabase
      .from("mb_importer_orders")
      .delete()
      .eq("id", id);

    if (error) return { ok: false, error: error.message };

    revalidatePath(`/${locale}/dashboard/importers`);
    return { ok: true };
  } catch {
    return { ok: false, error: "generic" };
  }
}
