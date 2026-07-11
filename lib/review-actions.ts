"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { getSessionUser, isStaff } from "@/lib/auth";
import { toLocale } from "@/i18n/config";
import { revalidateReviewsCache } from "@/lib/cached";

export type ReviewFormState = {
  ok?: boolean;
  error?: "unauthenticated" | "invalid" | "duplicate" | "generic";
};

function str(fd: FormData, key: string): string {
  const v = fd.get(key);
  return typeof v === "string" ? v.trim() : "";
}

/** Signed-in users submit a review; it stays hidden until staff approves. */
export async function submitReview(
  _prev: ReviewFormState,
  formData: FormData,
): Promise<ReviewFormState> {
  try {
    const user = await getSessionUser();
    if (!user) return { error: "unauthenticated" };

    const productId = str(formData, "product_id");
    const rating = Number(str(formData, "rating"));
    const body = str(formData, "body") || null;
    const authorName =
      str(formData, "author_name") || user.fullName || user.email || "—";

    if (!productId || !Number.isInteger(rating) || rating < 1 || rating > 5) {
      return { error: "invalid" };
    }

    const supabase = await createClient();
    const { error } = await supabase.from("mb_reviews").insert({
      product_id: productId,
      user_id: user.id,
      author_name: authorName.slice(0, 80),
      rating,
      body: body ? body.slice(0, 2000) : null,
    });

    if (error) {
      if (error.code === "23505") return { error: "duplicate" };
      return { error: "generic" };
    }
    return { ok: true };
  } catch {
    return { error: "generic" };
  }
}

export type ModerationResult = { ok: boolean };

async function requireStaff() {
  const user = await getSessionUser();
  if (!user || !isStaff(user.role)) throw new Error("Unauthorized");
}

export async function setReviewApproval(formData: FormData): Promise<ModerationResult> {
  try {
    await requireStaff();
    const supabase = await createClient();
    const locale = toLocale(str(formData, "locale"));
    const approve = str(formData, "approve") === "1";
    const { error } = await supabase
      .from("mb_reviews")
      .update({ is_approved: approve, ...(approve ? {} : { is_featured: false }) })
      .eq("id", str(formData, "id"));
    if (error) return { ok: false };
    revalidateReviewsCache();
    revalidatePath(`/${locale}/dashboard/reviews`);
    revalidatePath(`/${locale}`);
    return { ok: true };
  } catch {
    return { ok: false };
  }
}

export async function setReviewFeatured(formData: FormData): Promise<ModerationResult> {
  try {
    await requireStaff();
    const supabase = await createClient();
    const locale = toLocale(str(formData, "locale"));
    const feature = str(formData, "feature") === "1";
    const { error } = await supabase
      .from("mb_reviews")
      .update({ is_featured: feature })
      .eq("id", str(formData, "id"));
    if (error) return { ok: false };
    revalidateReviewsCache();
    revalidatePath(`/${locale}/dashboard/reviews`);
    revalidatePath(`/${locale}`);
    return { ok: true };
  } catch {
    return { ok: false };
  }
}

export async function deleteReview(formData: FormData): Promise<ModerationResult> {
  try {
    await requireStaff();
    const supabase = await createClient();
    const locale = toLocale(str(formData, "locale"));
    const { error } = await supabase
      .from("mb_reviews")
      .delete()
      .eq("id", str(formData, "id"));
    if (error) return { ok: false };
    revalidateReviewsCache();
    revalidatePath(`/${locale}/dashboard/reviews`);
    revalidatePath(`/${locale}`);
    return { ok: true };
  } catch {
    return { ok: false };
  }
}
