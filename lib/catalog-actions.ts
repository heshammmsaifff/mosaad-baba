"use server";
import { calculateB2G1Savings } from "@/lib/promotions";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { getSessionUser, isStaff, isApprovedSeller, isEmployee, type SessionUser } from "@/lib/auth";
import { uploadImage, uploadVideo } from "@/lib/cloudinary";
import { shippingFee } from "@/lib/shipping";
import { notifyAdminNewOrder } from "@/lib/notify";
import { paymentsActive, buildKashierPaymentUrl } from "@/lib/kashier";
import { revalidateCatalogCache, revalidateHeadersCache } from "@/lib/cached";
import { calcCommission } from "@/lib/commission";
import { toLocale, locales, type Locale } from "@/i18n/config";
import { slugify } from "@/lib/slug";
import { requestMarket } from "@/lib/market-server";
import { sendPushToUser } from "@/lib/push";
import { sendMetaPurchase, purchaseEventId } from "@/lib/meta-capi";
import { SITE_URL } from "@/lib/seo";
import { bostaDistrictsFor } from "@/lib/bosta";
import { createServiceClient } from "@/lib/supabase/service";
import { MARKET_INFO, markets, type Market } from "@/lib/market";
import { VIDEO_UPLOADS_ENABLED } from "@/lib/features";
import { orderImages, type StoredImage } from "@/lib/image-order";
import { MAX_BEST_SELLERS, MAX_FEATURED_PRODUCTS } from "@/lib/featured";
import { getCatalogProductsPaginated, type CatalogFilters } from "@/lib/catalog";
import { getProductRatings } from "@/lib/reviews";
import type { ProductCardData } from "@/components/product-card";
import { toProductCardData } from "@/lib/product-card";

type OrderProduct = {
  id: string;
  price: number;
  stock: number | null;
  is_active: boolean;
  is_b2g1: boolean;
  name_ar: string;
  name_en: string;
  seller_id: string | null;
  seller_price: number | null;
};

export type FormState = {
  ok?: boolean;
  /** The cart no longer matches the catalog; re-sync it. */
  refreshCart?: boolean;
  /** What the browser pixel reports for a confirmed (cash on delivery) order. */
  purchase?: {
    eventId: string;
    value: number;
    currency: string;
    contentIds: string[];
    contents: { id: string; quantity: number; item_price: number }[];
    email: string | null;
    phone: string | null;
  };
  error?: string;
  fieldErrors?: Record<string, string>;
  orderNumber?: string;
  /** Set when the order should continue to Kashier's hosted payment page. */
  paymentUrl?: string;
};
export type DeleteResult = { ok: boolean; error?: "has_products" | "generic" };

async function requireStaff() {
  const user = await getSessionUser();
  if (!user || !isStaff(user.role)) throw new Error("UNAUTHORIZED");
}

/** Products can be managed by admin, employee (store products only), or approved seller (own rows). */
async function requireProductWriter(): Promise<SessionUser> {
  const user = await getSessionUser();
  if (!user) throw new Error("AUTH_REQUIRED");
  if (user.role === "seller" && user.sellerStatus !== "approved") {
    throw new Error("SELLER_PENDING");
  }
  if (!isStaff(user.role) && !isEmployee(user.role) && !isApprovedSeller(user)) {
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

// ===== Products =====
export async function saveProduct(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const locale = toLocale(str(formData, "locale"));
  const isAr = locale === "ar";

  try {
    const user = await requireProductWriter();
    const isSeller = user.role === "seller";
    const isEmp = isEmployee(user.role);
    // Sellers always write to their own market; staff to the market they are viewing.
    const market: Market = isSeller ? user.market : await requestMarket();
    // Only staff may curate, and only when the form carried the controls.
    const canCurate = !isSeller && formData.get("curation_controls") === "1";
    const supabase = await createClient();
    const id = str(formData, "id");
    const name_ar = str(formData, "name_ar");
    const name_en = str(formData, "name_en");
    // Normalise instead of rejecting: pasted titles carry invisible characters
    // (zero-width spaces, bidi marks) that made a valid-looking slug unsaveable.
    // Falls back to the English name when nothing usable is left.
    const slug = slugify(str(formData, "slug")) || slugify(str(formData, "name_en"));
    const priceStr = str(formData, "price");
    const priceNum = Number(priceStr);
    const compareStr = str(formData, "compare_at_price");
    const compareNum = compareStr ? Number(compareStr) : null;
    const stockStr = str(formData, "stock");
    const stockNum = stockStr ? Number(stockStr) : 0;
    const category_id = str(formData, "category_id") || null;
    const sub_category_id = str(formData, "sub_category_id") || null;
    const sku = str(formData, "sku") || null;

    // ── Server-side field validation ──────────────────────────────────────────
    const fieldErrors: Record<string, string> = {};

    if (!name_ar) {
      fieldErrors.name_ar = isAr ? "يرجى إدخال اسم المنتج باللغة العربية." : "Please enter the product name in Arabic.";
    } else if (name_ar.length < 2) {
      fieldErrors.name_ar = isAr ? "اسم المنتج بالعربية يجب أن يكون حرفين على الأقل." : "Arabic product name must be at least 2 characters.";
    }

    if (!name_en) {
      fieldErrors.name_en = isAr ? "يرجى إدخال اسم المنتج باللغة الإنجليزية." : "Please enter the product name in English.";
    } else if (name_en.length < 2) {
      fieldErrors.name_en = isAr ? "اسم المنتج بالإنجليزية يجب أن يكون حرفين على الأقل." : "English product name must be at least 2 characters.";
    }

    if (!slug) {
      fieldErrors.slug = isAr
        ? "معرّف الرابط يجب أن يحتوي على حرف إنجليزي أو رقم واحد على الأقل."
        : "The URL slug must contain at least one English letter or number.";
    }

    if (!priceStr || isNaN(priceNum) || priceNum <= 0) {
      fieldErrors.price = isAr ? "سعر المنتج مطلوب ويجب أن يكون رقماً أكبر من 0." : "Product price is required and must be greater than 0.";
    }

    if (compareStr && compareNum !== null) {
      if (isNaN(compareNum) || compareNum < 0) {
        fieldErrors.compare_at_price = isAr ? "السعر قبل الخصم غير صالح." : "Invalid compare-at price.";
      } else if (compareNum > 0 && compareNum <= priceNum) {
        fieldErrors.compare_at_price = isAr
          ? "السعر قبل الخصم يجب أن يكون أكبر من السعر الحالي ليعتبر خصماً."
          : "Compare-at price must be greater than current price.";
      }
    }

    if (isNaN(stockNum) || stockNum < 0) {
      fieldErrors.stock = isAr ? "كمية المخزون لا يمكن أن تكون رقماً سالباً." : "Stock quantity cannot be negative.";
    }

    if (!category_id) {
      fieldErrors.category_id = isAr ? "يرجى اختيار القسم التابع له المنتج." : "Please select a category for the product.";
    }

    // Images parsing and verification
    const keptStr = str(formData, "kept_images");
    let images: { url: string; alt_ar?: string; alt_en?: string }[] = [];
    try {
      images = keptStr ? JSON.parse(keptStr) : [];
    } catch {
      images = [];
    }
    // Keep the raw list index-aligned with the posted inputs: image_order refers
    // to new images by their position here.
    const rawNewImages = formData.getAll("newImages");
    const newFiles = rawNewImages.filter(
      (f): f is File => f instanceof File && f.size > 0,
    );

    if (images.length === 0 && newFiles.length === 0) {
      fieldErrors.images = isAr ? "يرجى إضافة صورة واحدة على الأقل للمنتج." : "Please add at least one product image.";
    }

    if (newFiles.some((f) => f.size > 10 * 1024 * 1024)) {
      fieldErrors.images = isAr ? "حجم إحدى الصور كبير جداً (الحد الأقصى 10 ميجابايت)." : "One of the images is too large (max 10MB).";
    }

    // Variants verification
    const variantsStr = str(formData, "variants");
    let variants: any = null;
    try {
      const parsed = variantsStr ? JSON.parse(variantsStr) : [];
      if (Array.isArray(parsed) && parsed.length > 0) {
        for (const grp of parsed) {
          if (!grp.name_ar?.trim() || !Array.isArray(grp.values) || grp.values.length === 0) {
            fieldErrors.variants = isAr
              ? "يرجى إضافة قيم للمتغيرات (مثل المقاسات) أو حذف المتغير الفارغ."
              : "Please add values for variants or remove the empty variant group.";
            break;
          }
        }
        variants = parsed;
      }
    } catch {
      variants = null;
    }

    // If any validation errors, return immediately
    if (Object.keys(fieldErrors).length > 0) {
      return {
        ok: false,
        error: isAr ? "يرجى مراجعة وتصحيح الحقول الموضحة أدناه." : "Please review and fix the errors highlighted below.",
        fieldErrors,
      };
    }

    // Upload new images to Cloudinary (max 5 total), then lay the whole set out
    // in the order staff arranged it in the uploader.
    let room = Math.max(0, 5 - images.length);
    const uploaded: (StoredImage | null)[] = [];
    for (const f of rawNewImages) {
      if (room > 0 && f instanceof File && f.size > 0) {
        const url = await uploadImage(f, "mosaad-baba/products");
        uploaded.push({ url, alt_ar: name_ar, alt_en: name_en });
        room--;
      } else {
        uploaded.push(null);
      }
    }
    images = orderImages(images, uploaded, str(formData, "image_order"), 5);

    // Video: 1 optional product video
    const keptVideo = str(formData, "kept_video_url");
    const newVideoFile = formData.get("newVideo");
    let videoUrl: string | null = keptVideo || null;
    // Refused server-side too while disabled, not just hidden in the UI.
    if (VIDEO_UPLOADS_ENABLED && newVideoFile instanceof File && newVideoFile.size > 0) {
      videoUrl = await uploadVideo(newVideoFile, "mosaad-baba/products/videos");
    }

    let finalPrice = priceNum;
    let sellerPrice: number | null = null;
    let finalCompareAt = compareNum;

    if (isSeller) {
      const c = calcCommission(priceNum);
      sellerPrice = priceNum;
      finalPrice = c.finalPrice;

      if (compareNum !== null && compareNum > 0) {
        finalCompareAt = Math.round(compareNum * (1 + c.rate) * 100) / 100;
      }
    }

    const payload: Record<string, unknown> = {
      slug,
      name_ar,
      name_en,
      description_ar: str(formData, "description_ar") || null,
      description_en: str(formData, "description_en") || null,
      price: finalPrice,
      compare_at_price: finalCompareAt,
      seller_price: sellerPrice,
      sku,
      stock: stockNum,
      category_id,
      sub_category_id,
      is_active: bool(formData, "is_active"),
      // Staff (admin + employee) curate the home-page shelves; sellers never can.
      is_featured: canCurate ? bool(formData, "is_featured") : false,
      is_best_seller: canCurate ? bool(formData, "is_best_seller") : false,
      is_b2g1: canCurate ? bool(formData, "is_b2g1") : false,
      images: images.slice(0, 5),
      video_url: videoUrl,
      variants,
    };

    // Cap each curated shelf. Only checked when a flag is actually being turned
    // ON, so re-saving an already-flagged product never trips the limit and
    // clearing a flag always works even while the shelf is full.
    const shelves = [
      {
        column: "is_featured" as const,
        max: MAX_FEATURED_PRODUCTS,
        labelAr: "المنتجات المميزة",
        labelEn: "featured products",
      },
      {
        column: "is_best_seller" as const,
        max: MAX_BEST_SELLERS,
        labelAr: "الأكثر مبيعاً",
        labelEn: "best sellers",
      },
    ];

    for (const shelf of shelves) {
      if (payload[shelf.column] !== true) continue;

      let alreadyOn = false;
      if (id) {
        const { data: current } = await supabase
          .from("mb_products")
          .select(shelf.column)
          .eq("id", id)
          .maybeSingle();
        alreadyOn =
          (current as Record<string, boolean> | null)?.[shelf.column] === true;
      }
      if (alreadyOn) continue;

      let countQuery = supabase
        .from("mb_products")
        .select("id", { count: "exact", head: true })
        .eq(shelf.column, true)
        .eq("market", market);
      if (id) countQuery = countQuery.neq("id", id);
      const { count } = await countQuery;

      if ((count ?? 0) >= shelf.max) {
        return {
          ok: false,
          error: isAr
            ? `لا يمكن تحديد أكثر من ${shelf.max} في «${shelf.labelAr}». أزل التحديد عن منتج آخر أولاً.`
            : `You can select at most ${shelf.max} ${shelf.labelEn}. Un-select another product first.`,
          fieldErrors: {
            [shelf.column]: isAr
              ? `وصلت للحد الأقصى (${shelf.max}).`
              : `Limit reached (${shelf.max}).`,
          },
        };
      }
    }

    if (isSeller && !id) payload.seller_id = user.id;
    // On edit, leave both flags exactly as stored unless this request is from
    // staff AND the form really showed the checkboxes. Previously an employee's
    // form omitted them, the missing fields read as "false", and every save
    // silently un-featured the product — 7 of the 8 featured products were lost
    // that way.
    if (id && !canCurate) {
      delete payload.is_featured;
      delete payload.is_best_seller;
      delete payload.is_b2g1;
    }

    // While video uploads are off, an edit never changes a product's video —
    // whatever the form did or did not send.
    if (id && !VIDEO_UPLOADS_ENABLED) delete payload.video_url;

    // Renaming a slug leaves the old URL cached, so remember it and flush both.
    let previousSlug: string | null = null;
    let wasB2G1 = false;
    if (id) {
      const { data: existing } = await supabase
        .from("mb_products")
        .select("slug, is_b2g1")
        .eq("id", id)
        .maybeSingle();
      previousSlug = (existing as { slug: string } | null)?.slug ?? null;
      wasB2G1 = Boolean((existing as { is_b2g1?: boolean } | null)?.is_b2g1);
    }

    // Keep the original date while the offer stays on; the home page sorts by it.
    if ("is_b2g1" in payload) {
      if (!payload.is_b2g1) payload.b2g1_since = null;
      else if (!wasB2G1) payload.b2g1_since = new Date().toISOString();
    }

    if (id) {
      let update = supabase.from("mb_products").update(payload).eq("id", id).eq("market", market);
      if (isSeller) update = update.eq("seller_id", user.id);
      if (isEmp) update = update.is("seller_id", null);
      const { error, count } = await update;
      if (error) {
        if (error.code === "23505" || error.message.includes("slug_key") || error.message.includes("duplicate key")) {
          return {
            ok: false,
            error: isAr ? "معرّف الرابط (Slug) مستخدم بالفعل لمنتج آخر. يرجى اختيار معرّف مختلف." : "This URL slug is already in use by another product. Please choose a different slug.",
            fieldErrors: { slug: isAr ? "هذا المعرّف مستخدم بالفعل لمنتج آخر" : "This slug is already taken" },
          };
        }
        return { ok: false, error: isAr ? `حدث خطأ أثناء التعديل: ${error.message}` : `Update failed: ${error.message}` };
      }
      if (isSeller && count === 0) {
        const { data: owned } = await supabase
          .from("mb_products")
          .select("id")
          .eq("id", id)
          .eq("seller_id", user.id)
          .maybeSingle();
        if (!owned) {
          return { ok: false, error: isAr ? "ليس لديك صلاحية لتعديل هذا المنتج لأنه يتبع بائعاً آخر." : "You are not authorized to edit this product." };
        }
      }
      if (isEmp && count === 0) {
        const { data: storeProduct } = await supabase
          .from("mb_products")
          .select("id")
          .eq("id", id)
          .is("seller_id", null)
          .maybeSingle();
        if (!storeProduct) {
          return { ok: false, error: isAr ? "الموظفون مصرح لهم بتعديل منتجات المتجر فقط وليس منتجات البائعين." : "Employees can only edit store products." };
        }
      }
    } else {
      const { error } = await supabase.from("mb_products").insert({ ...payload, market });
      if (error) {
        if (error.code === "23505" || error.message.includes("slug_key") || error.message.includes("duplicate key")) {
          return {
            ok: false,
            error: isAr ? "معرّف الرابط (Slug) مستخدم بالفعل لمنتج آخر. يرجى اختيار معرّف مختلف." : "This URL slug is already in use by another product. Please choose a different slug.",
            fieldErrors: { slug: isAr ? "هذا المعرّف مستخدم بالفعل لمنتج آخر" : "This slug is already taken" },
          };
        }
        return { ok: false, error: isAr ? `حدث خطأ أثناء الإضافة: ${error.message}` : `Save failed: ${error.message}` };
      }
    }

    revalidateCatalogCache();
    revalidateProductPaths(slug, previousSlug);
    revalidatePath(`/${locale}`);
    revalidatePath(`/${locale}/dashboard/products`);
    return { ok: true };
  } catch (e) {
    const msg = e instanceof Error ? e.message : "error";
    if (msg === "AUTH_REQUIRED") {
      return { ok: false, error: isAr ? "يجب تسجيل الدخول أولاً للمتابعة." : "Please log in to continue." };
    }
    if (msg === "SELLER_PENDING") {
      return { ok: false, error: isAr ? "حساب البائع قيد المراجعة، لا يمكنك إضافة منتجات حتى تتم الموافقة." : "Your seller account is awaiting approval." };
    }
    if (msg === "UNAUTHORIZED") {
      return { ok: false, error: isAr ? "ليس لديك صلاحية لتنفيذ هذا الإجراء." : "You do not have permission to perform this action." };
    }
    return { ok: false, error: isAr ? "حدث خطأ غير متوقع أثناء الحفظ. يرجى المحاولة مرة أخرى." : (e instanceof Error ? e.message : "An unexpected error occurred.") };
  }
}

/**
 * Invalidate the cached product page(s) for these slugs in both locales.
 *
 * The product route has a long fallback revalidate window (it is pointless to
 * regenerate ~2,000 unchanged pages on a daily timer), so an edit has to
 * invalidate its own path explicitly or it would not surface until the window
 * expired. Blank/duplicate slugs are skipped.
 */
function revalidateProductPaths(...slugs: (string | null | undefined)[]) {
  const unique = new Set(slugs.filter((s): s is string => Boolean(s)));
  for (const slug of unique) {
    for (const locale of locales) {
      // Route paths (Egypt is served from /eg internally) plus the public URL.
      revalidatePath(`/${locale}/product/${slug}`);
      for (const m of markets) revalidatePath(`/${m}/${locale}/product/${slug}`);
    }
  }
}

export async function deleteProduct(formData: FormData): Promise<DeleteResult> {
  const user = await requireProductWriter();
  const supabase = await createClient();
  const locale = toLocale(str(formData, "locale"));
  const id = str(formData, "id");

  // Read the slug first — after the delete there is no row left to look it up.
  const { data: doomed } = await supabase
    .from("mb_products")
    .select("slug")
    .eq("id", id)
    .maybeSingle();

  let del = supabase.from("mb_products").delete().eq("id", id);
  if (user.role === "seller") del = del.eq("seller_id", user.id);
  if (isEmployee(user.role)) del = del.is("seller_id", null);
  const { error } = await del;
  if (error) return { ok: false, error: "generic" };
  revalidateCatalogCache();
  revalidateProductPaths((doomed as { slug: string } | null)?.slug);
  revalidatePath(`/${locale}`);
  revalidatePath(`/${locale}/dashboard/products`);
  return { ok: true };
}

// ===== Categories =====
export async function saveCategory(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const locale = toLocale(str(formData, "locale"));
  const isAr = locale === "ar";
  try {
    await requireStaff();
    const supabase = await createClient();
    const id = str(formData, "id");
    const slug = str(formData, "slug").toLowerCase().trim();
    const name_ar = str(formData, "name_ar").trim();
    const name_en = str(formData, "name_en").trim();

    if (!name_ar || !name_en || !slug) {
      return {
        ok: false,
        error: isAr ? "يرجى ملء جميع الحقول المطلوبة للقسم." : "Please fill all required category fields.",
      };
    }

    const payload: Record<string, unknown> = {
      slug,
      name_ar,
      name_en,
      sort_order: Number(str(formData, "sort_order") || 0),
      is_active: bool(formData, "is_active"),
      show_on_home: bool(formData, "show_on_home"),
    };

    const file = formData.get("image");
    if (file instanceof File && file.size > 0) {
      payload.image_url = await uploadImage(file, "mosaad-baba/categories");
    }

    if (id) {
      const { error } = await supabase.from("mb_categories").update(payload).eq("id", id).eq("market", await requestMarket());
      if (error) {
        if (error.code === "23505" || error.message.includes("slug")) {
          return { ok: false, error: isAr ? "معرّف الرابط (Slug) مستخدم بالفعل لقسم آخر." : "This category slug is already taken." };
        }
        return { ok: false, error: error.message };
      }
    } else {
      const { error } = await supabase.from("mb_categories").insert({ ...payload, market: await requestMarket() });
      if (error) {
        if (error.code === "23505" || error.message.includes("slug")) {
          return { ok: false, error: isAr ? "معرّف الرابط (Slug) مستخدم بالفعل لقسم آخر." : "This category slug is already taken." };
        }
        return { ok: false, error: error.message };
      }
    }

    revalidateCatalogCache();
    revalidatePath(`/${locale}`);
    revalidatePath(`/${locale}/dashboard/categories`);
    return { ok: true };
  } catch (e) {
    return { error: e instanceof Error ? e.message : "error" };
  }
}

export async function deleteCategory(formData: FormData): Promise<DeleteResult> {
  await requireStaff();
  const supabase = await createClient();
  const locale = toLocale(str(formData, "locale"));
  const id = str(formData, "id");

  // Block deletion while products still reference this category.
  const { count } = await supabase
    .from("mb_products")
    .select("id", { count: "exact", head: true })
    .eq("category_id", id);
  if ((count ?? 0) > 0) return { ok: false, error: "has_products" };

  const { error } = await supabase.from("mb_categories").delete().eq("id", id);
  if (error) return { ok: false, error: "generic" };
  revalidateCatalogCache();
  revalidatePath(`/${locale}`);
  revalidatePath(`/${locale}/dashboard/categories`);
  return { ok: true };
}

// ===== Sub-Categories =====
export async function saveSubCategory(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const locale = toLocale(str(formData, "locale"));
  const isAr = locale === "ar";
  try {
    await requireStaff();
    const supabase = await createClient();
    const id = str(formData, "id");
    const slug = str(formData, "slug").toLowerCase().trim();
    const name_ar = str(formData, "name_ar").trim();
    const name_en = str(formData, "name_en").trim();
    const category_id = str(formData, "category_id") || null;

    if (!name_ar || !name_en || !slug || !category_id) {
      return {
        ok: false,
        error: isAr ? "يرجى ملء جميع الحقول واختيار القسم الرئيسي." : "Please fill all fields and select a main category.",
      };
    }

    const payload: Record<string, unknown> = {
      slug,
      name_ar,
      name_en,
      category_id,
    };

    if (id) {
      const { error } = await supabase.from("mb_sub_categories").update(payload).eq("id", id).eq("market", await requestMarket());
      if (error) {
        if (error.code === "23505" || error.message.includes("slug")) {
          return { ok: false, error: isAr ? "معرّف الرابط (Slug) مستخدم بالفعل لقسم فرعي آخر." : "This subcategory slug is already taken." };
        }
        return { ok: false, error: error.message };
      }
    } else {
      const { error } = await supabase.from("mb_sub_categories").insert({ ...payload, market: await requestMarket() });
      if (error) {
        if (error.code === "23505" || error.message.includes("slug")) {
          return { ok: false, error: isAr ? "معرّف الرابط (Slug) مستخدم بالفعل لقسم فرعي آخر." : "This subcategory slug is already taken." };
        }
        return { ok: false, error: error.message };
      }
    }

    revalidateCatalogCache();
    revalidatePath(`/${locale}`);
    revalidatePath(`/${locale}/dashboard/sub-categories`);
    return { ok: true };
  } catch (e) {
    return { error: e instanceof Error ? e.message : "error" };
  }
}

export async function deleteSubCategory(formData: FormData): Promise<DeleteResult> {
  await requireStaff();
  const supabase = await createClient();
  const locale = toLocale(str(formData, "locale"));
  const id = str(formData, "id");

  // Block deletion while products still reference this sub-category.
  const { count } = await supabase
    .from("mb_products")
    .select("id", { count: "exact", head: true })
    .eq("sub_category_id", id);
  if ((count ?? 0) > 0) return { ok: false, error: "has_products" };

  const { error } = await supabase.from("mb_sub_categories").delete().eq("id", id);
  if (error) return { ok: false, error: "generic" };
  revalidateCatalogCache();
  revalidatePath(`/${locale}`);
  revalidatePath(`/${locale}/dashboard/sub-categories`);
  return { ok: true };
}

export async function deleteContactMessage(formData: FormData): Promise<DeleteResult> {
  await requireStaff();
  const supabase = await createClient();
  const locale = toLocale(str(formData, "locale"));
  const id = str(formData, "id");

  const { error } = await supabase.from("mb_contact_messages").delete().eq("id", id);
  if (error) return { ok: false, error: "generic" };
  revalidatePath(`/${locale}/dashboard/contact-messages`);
  return { ok: true };
}


function orderStatusPush(
  status: string,
  orderNumber: number,
  locale: string,
): { title: string; body: string } | null {
  const ar: Record<string, string> = {
    processing: "طلبك بيتجهز دلوقتي",
    shipped: "طلبك اتشحن وفي الطريق ليك",
    completed: "طلبك وصل. شكراً إنك اخترت مسعد بابا",
    cancelled: "تم إلغاء طلبك",
  };
  const en: Record<string, string> = {
    processing: "Your order is being prepared",
    shipped: "Your order has shipped and is on its way",
    completed: "Your order was delivered. Thanks for shopping with Mosaad Baba",
    cancelled: "Your order was cancelled",
  };
  const body = (locale === "ar" ? ar : en)[status];
  if (!body) return null;
  return { title: locale === "ar" ? `طلب #${orderNumber}` : `Order #${orderNumber}`, body };
}

export async function updateOrderStatus(formData: FormData): Promise<FormState> {
  try {
    await requireStaff();
    const supabase = await createClient();
    const locale = toLocale(str(formData, "locale"));
    const id = str(formData, "id");
    const status = str(formData, "status");

    const { data: order, error } = await supabase
      .from("mb_orders")
      .update({ status })
      .eq("id", id)
      .select("order_number, user_id, market")
      .maybeSingle();

    if (error) return { error: error.message };

    // Tell the customer's phone (app users only; no-op until Firebase is set up).
    if (order?.user_id) {
      await sendPushToUser(order.user_id, (deviceLocale) => {
        const text = orderStatusPush(status, order.order_number, deviceLocale);
        return text && {
          ...text,
          url: `${order.market === "sa" ? "/sa" : ""}/${deviceLocale}/protected`,
        };
      });
    }

    revalidatePath(`/${locale}/dashboard/orders`);
    return { ok: true };
  } catch (e) {
    return { error: e instanceof Error ? e.message : "error" };
  }
}

export async function submitContactForm(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  try {
    const supabase = await createClient();
    const name = str(formData, "name");
    const phone = str(formData, "phone");
    const email = str(formData, "email") || null;
    const subject = str(formData, "subject") || null;
    const message = str(formData, "message");

    if (!name || !phone || !message) {
      return { error: "Please fill all required fields" };
    }

    const { error } = await supabase.from("mb_contact_messages").insert({
      name,
      phone,
      email,
      subject,
      message,
    });

    if (error) return { error: error.message };
    return { ok: true };
  } catch (e) {
    return { error: e instanceof Error ? e.message : "error" };
  }
}

export async function placeOrder(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  try {
    const supabase = await createClient();
    const locale = toLocale(str(formData, "locale"));
    const fullName = str(formData, "full_name");
    const phone = str(formData, "phone");
    const email = str(formData, "email") || null;
    const city = str(formData, "city");
    const address = str(formData, "address");
    const itemsStr = str(formData, "items");
    const totalVal = Number(str(formData, "total_price") || 0);
    const couponCode = str(formData, "coupon_code") || null;

    if (!fullName || !phone || !city || !address || !itemsStr || totalVal <= 0) {
      return { error: "Please fill all required fields and ensure cart is not empty." };
    }

    const items = JSON.parse(itemsStr) as Array<{
      product_id?: string;
      quantity?: number;
      price?: number;
      free_qty?: number;
    }>;

    // Prices and stock come from the DB, never from the client. Variant lines
    // use "<productId>__<variant>" ids, so look them up by the base id.
    const baseId = (id: string) => id.split("__")[0];
    if (!items.length || items.some((i) => !i.product_id)) {
      return { error: locale === "ar" ? "السلة غير صالحة." : "Invalid cart." };
    }
    const ids = [...new Set(items.map((i) => baseId(i.product_id!)))];
    // The market of the page the order was placed from; another market's
    // products simply aren't found below, so they can't sneak into this order.
    const market = await requestMarket();
    const { data: prods } = await supabase
      .from("mb_products")
      .select("id, price, stock, is_active, name_ar, name_en, is_b2g1, seller_id, seller_price")
      .eq("market", market)
      .in("id", ids);
    const byId = new Map(((prods ?? []) as OrderProduct[]).map((p) => [p.id, p]));
    const qtyById = new Map<string, number>();
    for (const it of items) {
      const qty = Math.floor(Number(it.quantity ?? 1));
      if (!Number.isFinite(qty) || qty < 1) {
        return { error: locale === "ar" ? "كمية غير صالحة." : "Invalid quantity." };
      }
      it.quantity = qty;
      const id = baseId(it.product_id!);
      const p = byId.get(id);
      if (!p || !p.is_active) {
        return {
          refreshCart: true,
          error:
            locale === "ar"
              ? "بعض المنتجات في السلة لم تعد متاحة، برجاء تحديث السلة."
              : "Some cart items are no longer available. Please refresh your cart.",
        };
      }
      it.price = Number(p.price);
      qtyById.set(id, (qtyById.get(id) ?? 0) + qty);
    }
    for (const [id, qty] of qtyById) {
      const p = byId.get(id)!;
      if ((p.stock ?? 0) < qty) {
        const nm = locale === "ar" ? p.name_ar : p.name_en;
        return {
          refreshCart: true,
          error:
            locale === "ar"
              ? `الكمية غير متوفرة للمنتج: ${nm}`
              : `Insufficient stock for: ${nm}`,
        };
      }
    }

    const subtotal = items.reduce(
      (sum, item) => sum + (item.price ?? 0) * (item.quantity ?? 1),
      0,
    );

    const b2g1Map = new Map([...byId].map(([id, p]) => [id, Boolean(p.is_b2g1)]));
    const { totalDiscount: b2g1Discount, promos } = calculateB2G1Savings(
      items.map((it) => ({
        id: it.product_id!,
        price: it.price ?? 0,
        qty: it.quantity ?? 1,
      })),
      b2g1Map,
    );

    // Record free units per line. mb_seller_sales leaves them out of a
    // seller's total, so the seller carries the cost of their free pieces.
    const freeLeft = new Map(promos.map((p) => [p.baseId, p.freeCount]));
    for (const it of items) {
      const id = baseId(it.product_id!);
      const free = Math.min(freeLeft.get(id) ?? 0, it.quantity ?? 1);
      if (free <= 0) continue;
      freeLeft.set(id, (freeLeft.get(id) ?? 0) - free);
      it.free_qty = free;
    }

    const afterB2G1 = Math.max(0, subtotal - b2g1Discount);

    let discountAmount = 0;
    // Server-side validation of the coupon to prevent client manipulation
    if (couponCode) {
      const { data: cp, error: cpErr } = await supabase.rpc("mb_verify_coupon", {
        p_code: couponCode,
        p_market: market,
      });

      if (cpErr || !cp || !cp.valid) {
        return {
          error:
            locale === "ar"
              ? "كود الخصم المدخل غير صالح أو منتهي الصلاحية."
              : "The discount code is invalid or expired.",
        };
      }

      if (cp.discount_type === "percentage") {
        discountAmount = (Number(cp.discount_value) / 100) * afterB2G1;
      } else if (cp.discount_type === "fixed") {
        discountAmount = Number(cp.discount_value);
      }
      if (discountAmount > afterB2G1) discountAmount = afterB2G1;
    }

    // Shipping is computed server-side (authoritative) from the governorate key.
    const governorateKey = str(formData, "governorate_key");
    const shipFee = shippingFee(governorateKey, afterB2G1, market);

    // Bosta district picked at checkout; only kept if it really belongs to
    // the chosen governorate (so a tampered form can't mislabel the order).
    let districtId: string | null = null;
    let districtName: string | null = null;
    const pickedDistrict = str(formData, "district_id");
    if (market === "eg" && pickedDistrict) {
      const match = (await bostaDistrictsFor(governorateKey)).find((d) => d.id === pickedDistrict);
      if (match) {
        districtId = match.id;
        districtName = match.name_ar;
      }
    }
    const serverTotal = Math.max(0, afterB2G1 - discountAmount) + shipFee;

    // Guard against client-side total tampering.
    if (Math.abs(totalVal - serverTotal) > 1.0) {
      return {
        refreshCart: true,
        error:
          locale === "ar"
            ? "تم تحديث الأسعار أو العروض في سلتك. راجع الإجمالي الجديد ثم أكّد الطلب."
            : "Prices or offers in your cart changed. Please review the new total and confirm again.",
      };
    }

    // Get current logged-in user if exists
    const { data: { user } } = await supabase.auth.getUser();

    // Card payments only exist once the Kashier flag + keys are live; anything
    // else falls back to COD exactly as before.
    const requestedMethod = str(formData, "payment_method");
    // Kashier only settles EGP; Saudi orders are cash on delivery for now.
    const payWithCard = requestedMethod === "card" && market === "eg" && paymentsActive();

    // Guests can't read orders back (RLS keeps their data private), so the
    // insert + returned order number goes through the server-only client.
    // Everything in this row was validated or computed above.
    const writer = createServiceClient() ?? supabase;
    const { data, error } = await writer
      .from("mb_orders")
      .insert({
        user_id: user?.id || null,
        full_name: fullName,
        phone,
        email,
        city,
        shipping_address: address,
        items,
        total_price: serverTotal,
        shipping_fee: shipFee,
        status: "pending",
        coupon_code: couponCode,
        discount_amount: discountAmount,
        b2g1_discount: b2g1Discount,
        payment_method: payWithCard ? "card" : "cod",
        market,
        governorate_key: governorateKey || null,
        district_id: districtId,
        district_name: districtName,
      })
      .select("order_number")
      .single();

    if (error) return { error: error.message };

    const orderNumber = data?.order_number ? String(data.order_number) : undefined;

    // Alert the store admin (no-op unless RESEND_API_KEY + ADMIN_NOTIFY_EMAIL are set).
    if (orderNumber) {
      await notifyAdminNewOrder({
        orderNumber,
        fullName,
        phone,
        city,
        address,
        total: serverTotal,
        currency: MARKET_INFO[market].currency,
        shippingFee: shipFee,
        discount: discountAmount,
        b2g1Discount,
        items: items.map((i) => ({
          name:
            (i as { name_ar?: string; name_en?: string; name?: string }).name_ar ??
            (i as { name?: string }).name ??
            (i as { name_en?: string }).name_en ??
            i.product_id ??
            "?",
          quantity: i.quantity ?? 1,
          price: i.price ?? 0,
          freeQty: i.free_qty ?? 0,
        })),
      });
    }

    // TODO(kashier): with PAYMENTS_ENABLED=true this hands the customer to
    // Kashier's hosted page; the webhook then flips the order to paid.
    if (payWithCard && orderNumber) {
      return {
        ok: true,
        orderNumber,
        paymentUrl: buildKashierPaymentUrl({
          orderId: orderNumber,
          amount: serverTotal,
          locale,
        }),
      };
    }

    // Cash-on-delivery orders are confirmed now: report the Purchase once,
    // from the server and (with the same eventID) from the browser. Card
    // orders are reported by the Kashier webhook once actually paid.
    let purchase: FormState["purchase"];
    if (orderNumber) {
      const contents = items.map((i) => ({
        id: baseId(i.product_id!),
        quantity: i.quantity ?? 1,
        item_price: i.price ?? 0,
      }));
      const currency = MARKET_INFO[market].currency;
      purchase = {
        eventId: purchaseEventId(orderNumber),
        value: serverTotal,
        currency,
        contentIds: [...new Set(contents.map((c) => c.id))],
        contents,
        email,
        phone,
      };
      await sendMetaPurchase({
        eventId: purchase.eventId,
        orderId: orderNumber,
        value: serverTotal,
        currency,
        email,
        phone,
        market,
        contents,
        sourceUrl: `${SITE_URL}${market === "sa" ? "/sa" : ""}/${locale}/checkout`,
        fromRequest: true,
      });
    }

    return { ok: true, orderNumber, purchase };
  } catch (e) {
    return { error: e instanceof Error ? e.message : "error" };
  }
}

export type TrackedOrder = {
  order_number: number;
  status: string;
  total_price: number;
  city: string;
  shipping_address: string;
  items: { name_ar?: string; name_en?: string; name?: string; price: number; quantity: number; free_qty?: number }[];
  created_at: string;
  full_name: string;
};

export type TrackState = {
  ok?: boolean;
  notFound?: boolean;
  error?: string;
  order?: TrackedOrder;
};

/** Guest-safe order lookup by (order number + phone) via SECURITY DEFINER RPC. */
export async function lookupOrder(
  _prev: TrackState,
  formData: FormData,
): Promise<TrackState> {
  try {
    const supabase = await createClient();
    const number = Number(str(formData, "order_number"));
    const phone = str(formData, "phone");
    if (!number || !phone) return { error: "missing" };

    const { data, error } = await supabase.rpc("mb_track_order", {
      p_order_number: number,
      p_phone: phone,
    });
    if (error) return { error: error.message };

    const order = Array.isArray(data) ? data[0] : data;
    if (!order) return { notFound: true };
    return { ok: true, order: order as TrackedOrder };
  } catch (e) {
    return { error: e instanceof Error ? e.message : "error" };
  }
}

// ===== Coupons Actions =====
export async function saveCoupon(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  try {
    await requireStaff();
    const supabase = await createClient();
    const locale = toLocale(str(formData, "locale"));
    const id = str(formData, "id");
    
    const payload: Record<string, unknown> = {
      code: str(formData, "code").toUpperCase(),
      discount_type: str(formData, "discount_type"),
      discount_value: Number(str(formData, "discount_value") || 0),
      expiration_date: str(formData, "expiration_date") || null,
      max_usages: str(formData, "max_usages") ? Number(str(formData, "max_usages")) : null,
      is_active: bool(formData, "is_active"),
    };

    if (id) {
      const { error } = await supabase.from("mb_coupons").update(payload).eq("id", id).eq("market", await requestMarket());
      if (error) return { error: error.message };
    } else {
      const { error } = await supabase.from("mb_coupons").insert({ ...payload, market: await requestMarket() });
      if (error) return { error: error.message };
    }

    revalidatePath(`/${locale}`);
    revalidatePath(`/${locale}/dashboard/coupons`);
    return { ok: true };
  } catch (e) {
    return { error: e instanceof Error ? e.message : "error" };
  }
}

export async function deleteCoupon(formData: FormData): Promise<DeleteResult> {
  await requireStaff();
  const supabase = await createClient();
  const locale = toLocale(str(formData, "locale"));
  const id = str(formData, "id");

  const { error } = await supabase.from("mb_coupons").delete().eq("id", id);
  if (error) return { ok: false, error: "generic" };
  revalidatePath(`/${locale}`);
  revalidatePath(`/${locale}/dashboard/coupons`);
  return { ok: true };
}

// ===== Promo banners (mb_headers) =====
export async function saveHeader(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  try {
    await requireStaff();
    const supabase = await createClient();
    const locale = toLocale(str(formData, "locale"));
    const id = str(formData, "id");

    const payload: Record<string, unknown> = {
      title_ar: str(formData, "title_ar") || null,
      title_en: str(formData, "title_en") || null,
      subtitle_ar: str(formData, "subtitle_ar") || null,
      subtitle_en: str(formData, "subtitle_en") || null,
      link: str(formData, "link") || null,
      is_active: bool(formData, "is_active"),
    };

    const file = formData.get("image");
    if (file instanceof File && file.size > 0) {
      payload.image_url = await uploadImage(file, "mosaad-baba/headers");
    } else if (!id) {
      // image_url is NOT NULL, required on create.
      return {
        error:
          locale === "ar"
            ? "من فضلك اختر صورة للبانر."
            : "Please choose a banner image.",
      };
    }

    if (id) {
      const { error } = await supabase.from("mb_headers").update(payload).eq("id", id).eq("market", await requestMarket());
      if (error) return { error: error.message };
    } else {
      const { error } = await supabase.from("mb_headers").insert({ ...payload, market: await requestMarket() });
      if (error) return { error: error.message };
    }

    revalidateHeadersCache();
    revalidatePath(`/${locale}`);
    revalidatePath(`/${locale}/dashboard/manage-header`);
    return { ok: true };
  } catch (e) {
    return { error: e instanceof Error ? e.message : "error" };
  }
}

export async function deleteHeader(formData: FormData): Promise<DeleteResult> {
  await requireStaff();
  const supabase = await createClient();
  const locale = toLocale(str(formData, "locale"));
  const id = str(formData, "id");

  const { error } = await supabase.from("mb_headers").delete().eq("id", id);
  if (error) return { ok: false, error: "generic" };
  revalidateHeadersCache();
  revalidatePath(`/${locale}`);
  revalidatePath(`/${locale}/dashboard/manage-header`);
  return { ok: true };
}

export type VerifyResult = {
  valid: boolean;
  error?: "not_found" | "expired" | "max_usages_reached" | "generic";
  code?: string;
  discount_type?: "percentage" | "fixed";
  discount_value?: number;
};

export async function verifyCouponCode(code: string): Promise<VerifyResult> {
  try {
    const supabase = await createClient();
    const { data, error } = await supabase.rpc("mb_verify_coupon", {
      p_code: code.trim(),
      p_market: await requestMarket(),
    });
    if (error) return { valid: false, error: "generic" };
    return (data as VerifyResult) ?? { valid: false, error: "generic" };
  } catch {
    return { valid: false, error: "generic" };
  }
}

export type SyncedCartItem = {
  id: string;
  price: number;
  stock: number;
  is_active: boolean;
  is_b2g1?: boolean;
};

export async function syncCartItems(ids: string[]): Promise<SyncedCartItem[]> {
  if (!ids || !ids.length) return [];
  try {
    const supabase = await createClient();
    const { data } = await supabase
      .from("mb_products")
      .select("id, price, stock, is_active, is_b2g1")
      .eq("market", await requestMarket())
      .in("id", ids);
    return (data as SyncedCartItem[]) ?? [];
  } catch {
    return [];
  }
}

/** Live card data for ids kept in the browser (wishlist, recently viewed). */
export async function getProductCardsByIds(
  ids: string[],
  locale: Locale,
): Promise<ProductCardData[]> {
  if (!ids.length) return [];
  const supabase = await createClient();
  const { data } = await supabase
    .from("mb_products")
    .select(
      "id, slug, name_ar, name_en, price, compare_at_price, images, is_best_seller, is_b2g1, variants, stock",
    )
    .in("id", ids)
    .eq("market", await requestMarket())
    .eq("is_active", true);
  const products = data ?? [];
  const ratings = await getProductRatings(products.map((p) => p.id));
  const byId = new Map(products.map((p) => [p.id, toProductCardData(p, locale, ratings[p.id])]));
  return ids.flatMap((id) => byId.get(id) ?? []);
}

export type FetchMoreProductsResult = {
  items: ProductCardData[];
  hasMore: boolean;
  page: number;
  totalCount: number;
};

/** Direct fetch of subsequent product pages without any ISR cache writes. */
export async function fetchMoreCatalogProducts(
  filters: CatalogFilters,
  locale: Locale,
): Promise<FetchMoreProductsResult> {
  const res = await getCatalogProductsPaginated(filters);
  const ratings = await getProductRatings(res.products.map((p) => p.id));

  const items: ProductCardData[] = res.products.map((p) =>
    toProductCardData(p, locale, ratings[p.id])
  );

  return {
    items,
    hasMore: res.hasMore,
    page: res.page,
    totalCount: res.totalCount,
  };
}
