import { NextResponse } from "next/server";
import { timingSafeEqual } from "node:crypto";
import { createServiceClient } from "@/lib/supabase/service";
import { statusForBostaState } from "@/lib/bosta";
import { sendPushToUser } from "@/lib/push";

export const dynamic = "force-dynamic";

const ORDER_PUSH: Record<string, [string, string]> = {
  shipped: ["طلبك اتشحن وفي الطريق ليك", "Your order has shipped and is on its way"],
  completed: ["طلبك وصل. شكراً إنك اخترت مسعد بابا", "Your order was delivered. Thanks for shopping with Mosaad Baba"],
};

function authorized(header: string | null): boolean {
  const secret = process.env.BOSTA_WEBHOOK_SECRET;
  if (!secret || !header) return false;
  const a = Buffer.from(header);
  const b = Buffer.from(secret);
  return a.length === b.length && timingSafeEqual(a, b);
}

/**
 * Bosta calls this on every state change of a shipment we created
 * (webhookUrl + the secret Authorization header are sent with each delivery).
 */
export async function POST(req: Request) {
  if (!authorized(req.headers.get("authorization"))) {
    console.warn(
      "[bosta webhook] rejected:",
      !process.env.BOSTA_WEBHOOK_SECRET ? "BOSTA_WEBHOOK_SECRET not set" : req.headers.get("authorization") ? "secret mismatch" : "no Authorization header",
    );
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  const db = createServiceClient();
  if (!db) return NextResponse.json({ error: "not configured" }, { status: 503 });

  const body = (await req.json().catch(() => null)) as {
    _id?: string;
    trackingNumber?: string | number;
    state?: number;
    exceptionReason?: string;
    businessReference?: string;
  } | null;
  const state = Number(body?.state);
  console.info("[bosta webhook] received", { id: body?._id, tracking: body?.trackingNumber, state });
  if (!body?._id || !Number.isFinite(state)) {
    return NextResponse.json({ error: "bad payload" }, { status: 400 });
  }

  const cols = "id, status, user_id, order_number, market";
  let { data: order } = await db.from("mb_orders").select(cols).eq("bosta_delivery_id", body._id).maybeSingle();
  if (!order && body.trackingNumber != null) {
    ({ data: order } = await db
      .from("mb_orders")
      .select(cols)
      .eq("bosta_tracking", String(body.trackingNumber))
      .maybeSingle());
  }
  // Unknown shipment (created outside the site): acknowledge so Bosta stops retrying.
  if (!order) return NextResponse.json({ ok: true, ignored: true });

  const next = statusForBostaState(state);
  // Never move a finished order backwards (e.g. a late "in transit" after delivery).
  const finished = order.status === "completed" || order.status === "cancelled";
  const status = next && !finished ? next : order.status;

  await db
    .from("mb_orders")
    .update({
      status,
      bosta_state: state,
      bosta_exception: state === 47 ? (body.exceptionReason ?? null) : null,
      bosta_updated_at: new Date().toISOString(),
    })
    .eq("id", order.id);

  const text = status !== order.status ? ORDER_PUSH[status] : undefined;
  if (text && order.user_id) {
    await sendPushToUser(order.user_id, (locale) => ({
      title: locale === "ar" ? `طلب #${order.order_number}` : `Order #${order.order_number}`,
      body: locale === "ar" ? text[0] : text[1],
      url: `${order.market === "sa" ? "/sa" : ""}/${locale}/protected`,
    }));
  }

  return NextResponse.json({ ok: true });
}
