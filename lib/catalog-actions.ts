"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { getSessionUser, isStaff, isApprovedSeller, isEmployee, type SessionUser } from "@/lib/auth";
import { uploadImage, uploadVideo } from "@/lib/cloudinary";
import { shippingFee } from "@/lib/shipping";
import { notifyAdminNewOrder } from "@/lib/notify";
import { paymentsActive, buildKashierPaymentUrl } from "@/lib/kashier";
import { revalidateCatalogCache, revalidateHeadersCache } from "@/lib/cached";
import { toLocale } from "@/i18n/config";

export type FormState = {
  ok?: boolean;
  error?: string;
  orderNumber?: string;
  /** Set when the order should continue to Kashier's hosted payment page. */
  paymentUrl?: string;
};
export type DeleteResult = { ok: boolean; error?: "has_products" | "generic" };

async function requireStaff() {
  const user = await getSessionUser();
  if (!user || !isStaff(user.role)) throw new Error("Unauthorized");
}

/** Products can be managed by admin, employee (store products only), or approved seller (own rows). */
async function requireProductWriter(): Promise<SessionUser> {
  const user = await getSessionUser();
  if (!user || (!isStaff(user.role) && !isEmployee(user.role) && !isApprovedSeller(user))) {
    throw new Error("Unauthorized");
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
  try {
    const user = await requireProductWriter();
    const isSeller = user.role === "seller";
    const isEmp = isEmployee(user.role);
    const supabase = await createClient();
    const locale = toLocale(str(formData, "locale"));
    const id = str(formData, "id");
    const name_ar = str(formData, "name_ar");
    const name_en = str(formData, "name_en");

    const payload: Record<string, unknown> = {
      slug: str(formData, "slug"),
      name_ar,
      name_en,
      description_ar: str(formData, "description_ar") || null,
      description_en: str(formData, "description_en") || null,
      price: Number(str(formData, "price") || 0),
      compare_at_price: str(formData, "compare_at_price")
        ? Number(str(formData, "compare_at_price"))
        : null,
      sku: str(formData, "sku") || null,
      stock: Number(str(formData, "stock") || 0),
      category_id: str(formData, "category_id") || null,
      sub_category_id: str(formData, "sub_category_id") || null,
      is_active: bool(formData, "is_active"),
      is_featured: (isSeller || isEmp) ? false : bool(formData, "is_featured"),
    };
    if (isSeller && !id) payload.seller_id = user.id;
    if (isSeller && id) delete payload.is_featured;
    if (isEmp && id) delete payload.is_featured;

    // Images: keep the ones the user didn't remove + upload new files, max 5.
    const keptStr = str(formData, "kept_images");
    let images: { url: string; alt_ar?: string; alt_en?: string }[] = [];
    try {
      images = keptStr ? JSON.parse(keptStr) : [];
    } catch {
      images = [];
    }
    const newFiles = formData
      .getAll("newImages")
      .filter((f): f is File => f instanceof File && f.size > 0);
    const room = Math.max(0, 5 - images.length);
    for (const f of newFiles.slice(0, room)) {
      const url = await uploadImage(f, "mosaad-baba/products");
      images.push({ url, alt_ar: name_ar, alt_en: name_en });
    }
    payload.images = images.slice(0, 5);

    // Video: 1 optional product video
    const keptVideo = str(formData, "kept_video_url");
    const newVideoFile = formData.get("newVideo");
    let videoUrl: string | null = keptVideo || null;
    if (newVideoFile instanceof File && newVideoFile.size > 0) {
      videoUrl = await uploadVideo(newVideoFile, "mosaad-baba/products/videos");
    }
    payload.video_url = videoUrl;

    // Variants (sizes, colors, options)
    const variantsStr = str(formData, "variants");
    let variants = null;
    try {
      const parsed = variantsStr ? JSON.parse(variantsStr) : [];
      if (Array.isArray(parsed) && parsed.length > 0) {
        variants = parsed;
      }
    } catch {
      variants = null;
    }
    payload.variants = variants;


    if (id) {
      let update = supabase.from("mb_products").update(payload).eq("id", id);
      if (isSeller) update = update.eq("seller_id", user.id);
      if (isEmp) update = update.is("seller_id", null);
      const { error, count } = await update;
      if (error) return { error: error.message };
      if (isSeller && count === 0) {
        const { data: owned } = await supabase
          .from("mb_products")
          .select("id")
          .eq("id", id)
          .eq("seller_id", user.id)
          .maybeSingle();
        if (!owned) return { error: "Unauthorized" };
      }
      if (isEmp && count === 0) {
        const { data: storeProduct } = await supabase
          .from("mb_products")
          .select("id")
          .eq("id", id)
          .is("seller_id", null)
          .maybeSingle();
        if (!storeProduct) return { error: "Unauthorized" };
      }
    } else {
      const { error } = await supabase.from("mb_products").insert(payload);
      if (error) return { error: error.message };
    }

    revalidateCatalogCache();
    revalidatePath(`/${locale}`);
    revalidatePath(`/${locale}/dashboard/products`);
    return { ok: true };
  } catch (e) {
    return { error: e instanceof Error ? e.message : "error" };
  }
}

export async function deleteProduct(formData: FormData): Promise<DeleteResult> {
  const user = await requireProductWriter();
  const supabase = await createClient();
  const locale = toLocale(str(formData, "locale"));
  let del = supabase.from("mb_products").delete().eq("id", str(formData, "id"));
  if (user.role === "seller") del = del.eq("seller_id", user.id);
  if (isEmployee(user.role)) del = del.is("seller_id", null);
  const { error } = await del;
  if (error) return { ok: false, error: "generic" };
  revalidateCatalogCache();
  revalidatePath(`/${locale}`);
  revalidatePath(`/${locale}/dashboard/products`);
  return { ok: true };
}

// ===== Categories =====
export async function saveCategory(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  try {
    await requireStaff();
    const supabase = await createClient();
    const locale = toLocale(str(formData, "locale"));
    const id = str(formData, "id");

    const payload: Record<string, unknown> = {
      slug: str(formData, "slug"),
      name_ar: str(formData, "name_ar"),
      name_en: str(formData, "name_en"),
      sort_order: Number(str(formData, "sort_order") || 0),
      is_active: bool(formData, "is_active"),
      show_on_home: bool(formData, "show_on_home"),
    };

    const file = formData.get("image");
    if (file instanceof File && file.size > 0) {
      payload.image_url = await uploadImage(file, "mosaad-baba/categories");
    }

    if (id) {
      const { error } = await supabase.from("mb_categories").update(payload).eq("id", id);
      if (error) return { error: error.message };
    } else {
      const { error } = await supabase.from("mb_categories").insert(payload);
      if (error) return { error: error.message };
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
  try {
    await requireStaff();
    const supabase = await createClient();
    const locale = toLocale(str(formData, "locale"));
    const id = str(formData, "id");

    const payload: Record<string, unknown> = {
      slug: str(formData, "slug"),
      name_ar: str(formData, "name_ar"),
      name_en: str(formData, "name_en"),
      category_id: str(formData, "category_id") || null,
    };

    if (id) {
      const { error } = await supabase.from("mb_sub_categories").update(payload).eq("id", id);
      if (error) return { error: error.message };
    } else {
      const { error } = await supabase.from("mb_sub_categories").insert(payload);
      if (error) return { error: error.message };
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


export async function updateOrderStatus(formData: FormData): Promise<FormState> {
  try {
    await requireStaff();
    const supabase = await createClient();
    const locale = toLocale(str(formData, "locale"));
    const id = str(formData, "id");
    const status = str(formData, "status");

    const { error } = await supabase
      .from("mb_orders")
      .update({ status })
      .eq("id", id);

    if (error) return { error: error.message };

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
    }>;

    // Prevent overselling: verify stock for each item before creating the order.
    const ids = items.map((i) => i.product_id).filter(Boolean) as string[];
    if (ids.length) {
      const { data: prods } = await supabase
        .from("mb_products")
        .select("id, stock, name_ar, name_en")
        .in("id", ids);
      const byId = new Map((prods ?? []).map((p: any) => [p.id, p]));
      for (const it of items) {
        const p = it.product_id ? byId.get(it.product_id) : null;
        if (p && (p.stock ?? 0) < (it.quantity ?? 1)) {
          const nm = locale === "ar" ? p.name_ar : p.name_en;
          return {
            error:
              locale === "ar"
                ? `الكمية غير متوفرة للمنتج: ${nm}`
                : `Insufficient stock for: ${nm}`,
          };
        }
      }
    }

    const subtotal = items.reduce(
      (sum, item) => sum + (item.price ?? 0) * (item.quantity ?? 1),
      0,
    );

    let discountAmount = 0;
    // Server-side validation of the coupon to prevent client manipulation
    if (couponCode) {
      const { data: cp, error: cpErr } = await supabase.rpc("mb_verify_coupon", {
        p_code: couponCode,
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
        discountAmount = (Number(cp.discount_value) / 100) * subtotal;
      } else if (cp.discount_type === "fixed") {
        discountAmount = Number(cp.discount_value);
      }
      if (discountAmount > subtotal) discountAmount = subtotal;
    }

    // Shipping is computed server-side (authoritative) from the governorate key.
    const shipFee = shippingFee(str(formData, "governorate_key"), subtotal);
    const serverTotal = Math.max(0, subtotal - discountAmount) + shipFee;

    // Guard against client-side total tampering.
    if (Math.abs(totalVal - serverTotal) > 1.0) {
      return {
        error:
          locale === "ar"
            ? "حدث خطأ في حسابات القيمة الإجمالية للطلب."
            : "Total price calculation mismatch.",
      };
    }

    // Get current logged-in user if exists
    const { data: { user } } = await supabase.auth.getUser();

    // Card payments only exist once the Kashier flag + keys are live; anything
    // else falls back to COD exactly as before.
    const requestedMethod = str(formData, "payment_method");
    const payWithCard = requestedMethod === "card" && paymentsActive();

    const { data, error } = await supabase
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
        payment_method: payWithCard ? "card" : "cod",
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
        shippingFee: shipFee,
        discount: discountAmount,
        items: items.map((i) => ({
          name:
            (i as { name_ar?: string; name_en?: string; name?: string }).name_ar ??
            (i as { name?: string }).name ??
            (i as { name_en?: string }).name_en ??
            i.product_id ??
            "?",
          quantity: i.quantity ?? 1,
          price: i.price ?? 0,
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

    return { ok: true, orderNumber };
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
  items: { name_ar?: string; name_en?: string; name?: string; price: number; quantity: number }[];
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
      const { error } = await supabase.from("mb_coupons").update(payload).eq("id", id);
      if (error) return { error: error.message };
    } else {
      const { error } = await supabase.from("mb_coupons").insert(payload);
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
      const { error } = await supabase.from("mb_headers").update(payload).eq("id", id);
      if (error) return { error: error.message };
    } else {
      const { error } = await supabase.from("mb_headers").insert(payload);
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
};

export async function syncCartItems(ids: string[]): Promise<SyncedCartItem[]> {
  if (!ids || !ids.length) return [];
  try {
    const supabase = await createClient();
    const { data } = await supabase
      .from("mb_products")
      .select("id, price, stock, is_active")
      .in("id", ids);
    return (data as SyncedCartItem[]) ?? [];
  } catch {
    return [];
  }
}
