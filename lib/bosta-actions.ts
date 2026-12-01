"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { createServiceClient } from "@/lib/supabase/service";
import { getSessionUser, isStaff } from "@/lib/auth";
import { SITE_URL } from "@/lib/seo";
import { toLocale } from "@/i18n/config";
import {
  bostaConfigured,
  bostaDistrictsFor,
  bostaPhone,
  createBostaDelivery,
  printBostaAwb,
  type BostaDistrict,
} from "@/lib/bosta";

/** Checkout: districts Bosta delivers to in a governorate (public data). */
export async function getBostaDistricts(governorateKey: string): Promise<BostaDistrict[]> {
  return bostaDistrictsFor(governorateKey);
}

export type BostaActionResult =
  | { ok: true; tracking?: string; pdf?: string }
  | { ok: false; error: string };

type OrderRow = {
  id: string;
  order_number: number;
  status: string;
  market: string;
  full_name: string;
  phone: string;
  email: string | null;
  shipping_address: string;
  total_price: number;
  shipping_fee: number | null;
  payment_method: string | null;
  payment_status: string | null;
  governorate_key: string | null;
  district_id: string | null;
  bosta_tracking: string | null;
  items: { product_id: string; name_ar?: string; quantity: number; price: number }[];
};

/** Staff: create the Bosta shipment for an order (once). */
export async function createBostaShipment(orderId: string, locale: string): Promise<BostaActionResult> {
  const isAr = toLocale(locale) === "ar";
  const fail = (ar: string, en: string): BostaActionResult => ({ ok: false, error: isAr ? ar : en });

  const user = await getSessionUser();
  if (!user || !isStaff(user.role)) return fail("غير مصرح لك.", "Not allowed.");
  if (!bostaConfigured()) return fail("ربط بسطة مش متفعّل (BOSTA_API_KEY).", "Bosta is not configured (BOSTA_API_KEY).");
  const secret = process.env.BOSTA_WEBHOOK_SECRET;
  if (!secret) return fail("BOSTA_WEBHOOK_SECRET مش متحدد.", "BOSTA_WEBHOOK_SECRET is not set.");

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("mb_orders")
    .select(
      "id, order_number, status, market, full_name, phone, email, shipping_address, total_price, shipping_fee, payment_method, payment_status, governorate_key, district_id, bosta_tracking, items",
    )
    .eq("id", orderId)
    .maybeSingle();
  const order = data as OrderRow | null;
  if (error || !order) return fail("الطلب غير موجود.", "Order not found.");

  if (order.bosta_tracking) return fail("الطلب ده اتشحن مع بسطة قبل كده.", "This order already has a Bosta shipment.");
  if (order.market !== "eg") return fail("بسطة بتشحن داخل مصر بس.", "Bosta only ships within Egypt.");
  if (order.status !== "pending" && order.status !== "processing") {
    return fail("الطلب لازم يكون قيد الانتظار أو تحت المعالجة.", "The order must be pending or processing.");
  }

  const districts = order.governorate_key ? await bostaDistrictsFor(order.governorate_key) : [];
  const district = districts.find((d) => d.id === order.district_id);
  if (!district) {
    return fail(
      "الطلب مفيهوش منطقة من مناطق بسطة (طلب قديم أو المنطقة مش مدعومة). اشحنه من لوحة بسطة.",
      "The order has no Bosta district (older order or unsupported area). Ship it from Bosta's dashboard.",
    );
  }
  const phone = bostaPhone(order.phone);
  if (!phone) return fail("رقم الموبايل مش رقم مصري صحيح.", "The phone number isn't a valid Egyptian mobile.");
  if ((order.shipping_address ?? "").trim().length <= 5) {
    return fail("العنوان قصير جداً لبسطة (أكتر من 5 حروف).", "Address too short for Bosta (over 5 characters).");
  }

  const paidOnline = order.payment_method === "card" && order.payment_status === "paid";
  if (order.payment_method === "card" && !paidOnline) {
    return fail("الطلب بالبطاقة ولسه ما اتدفعش.", "Card order is not paid yet.");
  }

  // Product photos let the customer open the package before paying.
  const ids = [...new Set(order.items.map((i) => i.product_id.split("__")[0]))];
  const db = createServiceClient() ?? supabase;
  const { data: prods } = await db.from("mb_products").select("id, images").in("id", ids);
  const images = ((prods ?? []) as { images: { url: string }[] | null }[])
    .map((p) => p.images?.[0]?.url)
    .filter((u): u is string => Boolean(u));

  const itemsCount = order.items.reduce((n, i) => n + Number(i.quantity), 0);
  const goodsValue = Math.max(0, Number(order.total_price) - Number(order.shipping_fee ?? 0));

  const res = await createBostaDelivery({
    orderNumber: order.order_number,
    cod: paidOnline ? 0 : Number(order.total_price),
    itemsCount,
    description: order.items.map((i) => `${i.name_ar ?? ""} ×${i.quantity}`).join("، "),
    goodsValue,
    city: district.city,
    districtId: district.id,
    address: order.shipping_address.trim(),
    receiverName: order.full_name,
    phone,
    email: order.email,
    notes: `Order #${order.order_number}`,
    images,
    webhookUrl: `${SITE_URL}/api/bosta/webhook`,
    webhookSecret: secret,
  });
  if (!res.ok) return { ok: false, error: `${isAr ? "بسطة رفضت الشحنة" : "Bosta rejected the shipment"}: ${res.error}` };

  const tracking = String(res.data.trackingNumber);
  await supabase
    .from("mb_orders")
    .update({
      bosta_delivery_id: res.data._id,
      bosta_tracking: tracking,
      bosta_state: 10,
      bosta_updated_at: new Date().toISOString(),
      status: "processing",
    })
    .eq("id", order.id);

  revalidatePath(`/${toLocale(locale)}/dashboard/orders`);
  return { ok: true, tracking };
}

/** Staff: the order's air waybill as a base64 PDF. */
export async function printBostaWaybill(orderId: string, locale: string): Promise<BostaActionResult> {
  const isAr = toLocale(locale) === "ar";
  const user = await getSessionUser();
  if (!user || !isStaff(user.role)) return { ok: false, error: isAr ? "غير مصرح لك." : "Not allowed." };

  const supabase = await createClient();
  const { data } = await supabase.from("mb_orders").select("bosta_tracking").eq("id", orderId).maybeSingle();
  if (!data?.bosta_tracking) return { ok: false, error: isAr ? "مفيش شحنة بسطة للطلب ده." : "No Bosta shipment for this order." };

  const res = await printBostaAwb([data.bosta_tracking], isAr ? "ar" : "en");
  if (!res.ok) return { ok: false, error: res.error };
  return { ok: true, pdf: String(res.data) };
}
