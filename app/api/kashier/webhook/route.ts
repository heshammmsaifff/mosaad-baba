import { NextResponse } from "next/server";
import { paymentsActive, verifyKashierWebhook } from "@/lib/kashier";
import { createServiceClient } from "@/lib/supabase/service";
import { sendMetaPurchase, purchaseEventId } from "@/lib/meta-capi";
import { SITE_URL } from "@/lib/seo";

export const dynamic = "force-dynamic";

/**
 * Kashier server webhook. Verifies the signature, then marks the order paid
 * (→ processing) or failed (stays pending). Returns 404 while payments are
 * disabled so the route is invisible in the current COD-only state.
 *
 * TODO(kashier): confirm the exact webhook payload shape against the live
 * Kashier account when credentials arrive (docs: merchantOrderId, status,
 * transactionId inside `data`, signature in the x-kashier-signature header).
 */
export async function POST(req: Request) {
  if (!paymentsActive()) {
    return NextResponse.json({ error: "payments disabled" }, { status: 404 });
  }

  let body: { data?: Record<string, unknown>; event?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "invalid json" }, { status: 400 });
  }

  const data = body?.data;
  if (!data)
    return NextResponse.json({ error: "missing data" }, { status: 400 });

  const signature = req.headers.get("x-kashier-signature");
  if (!verifyKashierWebhook(data, signature)) {
    return NextResponse.json({ error: "invalid signature" }, { status: 401 });
  }

  const supabase = createServiceClient();
  if (!supabase) {
    // SUPABASE_SECRET_KEY not configured — accept but do nothing rather than
    // making Kashier retry forever. TODO(kashier): set SUPABASE_SECRET_KEY.
    return NextResponse.json(
      { warning: "service key missing" },
      { status: 202 },
    );
  }

  const orderNumber = Number(data.merchantOrderId ?? data.orderId);
  const status = String(data.status ?? "").toUpperCase();
  const paymentRef = String(data.transactionId ?? data.kashierOrderId ?? "");

  if (!orderNumber) {
    return NextResponse.json({ error: "missing order id" }, { status: 400 });
  }

  if (status === "SUCCESS" || status === "CAPTURED" || status === "PAID") {
    // Paid → move the order into processing.
    const { error } = await supabase
      .from("mb_orders")
      .update({
        payment_status: "paid",
        status: "processing",
        payment_ref: paymentRef,
      })
      .eq("order_number", orderNumber)
      .eq("payment_method", "card");
    if (error)
      return NextResponse.json({ error: error.message }, { status: 500 });

    // The card order is real now: report it to Meta (server only; the
    // customer is on Kashier's page, so there is no pixel event to match).
    const { data: paid } = await supabase
      .from("mb_orders")
      .select("order_number, total_price, email, phone, market, items")
      .eq("order_number", orderNumber)
      .maybeSingle();
    if (paid) {
      const items = (paid.items ?? []) as { product_id: string; quantity: number; price: number }[];
      await sendMetaPurchase({
        eventId: purchaseEventId(paid.order_number),
        orderId: String(paid.order_number),
        value: Number(paid.total_price),
        currency: paid.market === "sa" ? "SAR" : "EGP",
        email: paid.email,
        phone: paid.phone,
        market: paid.market,
        contents: items.map((i) => ({
          id: String(i.product_id).split("__")[0],
          quantity: Number(i.quantity),
          item_price: Number(i.price),
        })),
        sourceUrl: `${SITE_URL}/ar/checkout`,
      });
    }
  } else {
    // Failed/expired → keep the order pending so staff can follow up.
    const { error } = await supabase
      .from("mb_orders")
      .update({ payment_status: "failed", payment_ref: paymentRef })
      .eq("order_number", orderNumber)
      .eq("payment_method", "card")
      .eq("payment_status", "unpaid");
    if (error)
      return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}
