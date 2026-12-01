"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { createServiceClient } from "@/lib/supabase/service";
import { getSessionUser, isStaff } from "@/lib/auth";
import { calculateB2G1Savings } from "@/lib/promotions";
import { toLocale } from "@/i18n/config";

type StoredItem = {
  product_id: string;
  quantity: number;
  price: number;
  free_qty?: number;
  [key: string]: unknown;
};

export type RemoveItemResult =
  | {
      ok: true;
      items: StoredItem[];
      total_price: number;
      b2g1_discount: number;
      discount_amount: number;
    }
  | { ok: false; error: string };

/** Statuses an order can still be edited in: nothing has left the store yet. */
const EDITABLE = new Set(["pending", "processing"]);

const round2 = (n: number) => Math.round(n * 100) / 100;
const baseId = (id: string) => id.split("__")[0];

/**
 * Removes `qty` units of one line from an order (admin or employee).
 *
 * Totals are recalculated the way checkout calculates them: subtotal, then the
 * Buy 2 Get 1 discount (only for products that had the offer when ordered),
 * then the coupon, plus the shipping fee the customer was charged (unchanged).
 * The removed units go back into stock, and the removal is logged on the order.
 */
export async function removeOrderItem(input: {
  orderId: string;
  index: number;
  qty: number;
  locale: string;
}): Promise<RemoveItemResult> {
  const isAr = toLocale(input.locale) === "ar";
  const fail = (ar: string, en: string): RemoveItemResult => ({ ok: false, error: isAr ? ar : en });

  const user = await getSessionUser();
  if (!user || !isStaff(user.role)) return fail("غير مصرح لك.", "Not allowed.");

  const supabase = await createClient();
  // Coupons and seller products aren't readable/writable by employees under
  // RLS; after the staff check above, those two steps use the server client.
  const trusted = createServiceClient() ?? supabase;
  const { data: order, error: readError } = await supabase
    .from("mb_orders")
    .select("id, status, items, removed_items, coupon_code, shipping_fee, market, payment_method, payment_status, bosta_tracking")
    .eq("id", input.orderId)
    .maybeSingle();
  if (readError || !order) return fail("الطلب غير موجود.", "Order not found.");

  if (!EDITABLE.has(order.status)) {
    return fail(
      "مينفعش تعدّل طلب اتشحن أو اكتمل أو اتلغى.",
      "Shipped, completed or cancelled orders can't be edited.",
    );
  }
  if (order.bosta_tracking) {
    return fail(
      "الطلب اتعمله شحنة على بسطة بالمبلغ القديم. عدّل الشحنة من لوحة بسطة الأول.",
      "A Bosta shipment already exists with the old amount. Change it in Bosta's dashboard first.",
    );
  }
  if (order.payment_method === "card" && order.payment_status === "paid") {
    return fail(
      "الطلب ده مدفوع بالبطاقة. التعديل محتاج استرجاع فلوس من بوابة الدفع الأول.",
      "This order was paid by card; refund through the payment gateway first.",
    );
  }

  const items = (Array.isArray(order.items) ? order.items : []) as StoredItem[];
  const line = items[input.index];
  const qty = Math.floor(Number(input.qty));
  if (!line) return fail("المنتج مش موجود في الطلب.", "Item not found in the order.");
  if (!Number.isFinite(qty) || qty < 1 || qty > Number(line.quantity)) {
    return fail("كمية غير صالحة.", "Invalid quantity.");
  }

  const remaining = items
    .map((it, i) => (i === input.index ? { ...it, quantity: Number(it.quantity) - qty } : { ...it }))
    .filter((it) => Number(it.quantity) > 0);
  if (!remaining.length) {
    return fail(
      "ده آخر منتج في الطلب. لو عايز تشيله، غيّر حالة الطلب لـ «ملغي».",
      "That's the last item. To remove it, cancel the order instead.",
    );
  }

  // Buy 2 Get 1 applies again only to products that had it at order time
  // (they got a free unit, or still had it pending in the same group).
  const hadOffer = new Map<string, boolean>();
  for (const it of items) {
    const id = baseId(it.product_id);
    hadOffer.set(id, (hadOffer.get(id) ?? false) || Number(it.free_qty ?? 0) > 0);
  }
  const { totalDiscount: b2g1Discount, promos } = calculateB2G1Savings(
    remaining.map((it) => ({ id: it.product_id, price: Number(it.price), qty: Number(it.quantity) })),
    hadOffer,
  );
  const freeLeft = new Map(promos.map((p) => [p.baseId, p.freeCount]));
  for (const it of remaining) {
    const id = baseId(it.product_id);
    const free = Math.min(freeLeft.get(id) ?? 0, Number(it.quantity));
    if (free > 0) {
      it.free_qty = free;
      freeLeft.set(id, (freeLeft.get(id) ?? 0) - free);
    } else {
      delete it.free_qty;
    }
  }

  const subtotal = remaining.reduce((s, it) => s + Number(it.price) * Number(it.quantity), 0);
  const afterB2G1 = Math.max(0, subtotal - b2g1Discount);

  let discountAmount = 0;
  if (order.coupon_code) {
    const { data: coupon } = await trusted
      .from("mb_coupons")
      .select("discount_type, discount_value")
      .eq("market", order.market)
      .ilike("code", order.coupon_code)
      .maybeSingle();
    if (coupon?.discount_type === "percentage") {
      discountAmount = (Number(coupon.discount_value) / 100) * afterB2G1;
    } else if (coupon?.discount_type === "fixed") {
      discountAmount = Number(coupon.discount_value);
    }
    discountAmount = Math.min(discountAmount, afterB2G1);
  }

  const total = round2(Math.max(0, afterB2G1 - discountAmount) + Number(order.shipping_fee ?? 0));
  const removedLog = [
    ...((Array.isArray(order.removed_items) ? order.removed_items : []) as unknown[]),
    {
      ...line,
      quantity: qty,
      removed_at: new Date().toISOString(),
      removed_by: user.fullName ?? user.email ?? user.id,
    },
  ];

  // Only write if the order hasn't changed since it was read (two staff
  // editing the same order at once).
  const { data: saved, error } = await supabase
    .from("mb_orders")
    .update({
      items: remaining,
      removed_items: removedLog,
      total_price: total,
      b2g1_discount: round2(b2g1Discount),
      discount_amount: round2(discountAmount),
    })
    .eq("id", order.id)
    .eq("items", JSON.stringify(items))
    .select("id")
    .maybeSingle();
  if (error) return fail("حصل خطأ أثناء الحفظ.", "Couldn't save the change.");
  if (!saved) {
    return fail(
      "الطلب اتعدّل من شخص تاني. اعمل refresh وحاول تاني.",
      "Someone else changed this order. Refresh and try again.",
    );
  }

  // Put the removed units back on the shelf.
  const { data: product } = await trusted
    .from("mb_products")
    .select("stock")
    .eq("id", baseId(line.product_id))
    .maybeSingle();
  if (product) {
    await trusted
      .from("mb_products")
      .update({ stock: Number(product.stock ?? 0) + qty })
      .eq("id", baseId(line.product_id));
  }

  revalidatePath(`/${toLocale(input.locale)}/dashboard/orders`);
  return {
    ok: true,
    items: remaining,
    total_price: total,
    b2g1_discount: round2(b2g1Discount),
    discount_amount: round2(discountAmount),
  };
}
