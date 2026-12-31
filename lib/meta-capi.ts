import "server-only";
import { createHash } from "node:crypto";
import { cookies, headers } from "next/headers";
import { FB_PIXEL_ID } from "@/lib/fpixel";

/**
 * Meta Conversions API: the server-side copy of the Purchase event.
 * The browser pixel sends the same event with the same eventID, so Meta keeps
 * one of the two (deduplication) and still counts the order when an ad
 * blocker stops the pixel.
 *
 * META_CAPI_TOKEN  access token from Events Manager → the pixel → Settings →
 *                  Conversions API → Generate access token. Off without it.
 * META_TEST_EVENT_CODE  optional, to watch events in "Test events".
 */

const GRAPH_VERSION = "v21.0";

const sha256 = (v: string) => createHash("sha256").update(v).digest("hex");

/** Meta wants lowercase, trimmed emails before hashing. */
export function normalizeEmail(email: string | null | undefined): string | null {
  const e = (email ?? "").trim().toLowerCase();
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e) ? e : null;
}

/** Digits only, with the country code (Egypt 20, Saudi 966). */
export function normalizePhone(phone: string | null | undefined, market: string): string | null {
  let d = (phone ?? "").replace(/\D/g, "").replace(/^00/, "");
  if (!d) return null;
  if (market === "sa") {
    if (d.startsWith("05")) d = `966${d.slice(1)}`;
    else if (d.startsWith("5") && d.length === 9) d = `966${d}`;
  } else {
    if (d.startsWith("01")) d = `20${d.slice(1)}`;
    else if (d.startsWith("1") && d.length === 10) d = `20${d}`;
  }
  return d.length >= 10 ? d : null;
}

export type MetaPurchase = {
  eventId: string;
  orderId: string;
  value: number;
  currency: string;
  email?: string | null;
  phone?: string | null;
  market: string;
  contents: { id: string; quantity: number; item_price: number }[];
  sourceUrl: string;
  /** Read from the request when the call happens inside it (checkout). */
  fromRequest?: boolean;
};

/** Sends one Purchase to Meta. Never throws; no-op without a token. */
export async function sendMetaPurchase(p: MetaPurchase): Promise<void> {
  const token = process.env.META_CAPI_TOKEN;
  if (!token || !FB_PIXEL_ID) return;
  // Local runs and preview deployments must not report sales.
  if (process.env.NODE_ENV !== "production") return;
  if (process.env.VERCEL_ENV && process.env.VERCEL_ENV !== "production") return;

  try {
    const userData: Record<string, unknown> = {};
    const em = normalizeEmail(p.email);
    const ph = normalizePhone(p.phone, p.market);
    if (em) userData.em = [sha256(em)];
    if (ph) userData.ph = [sha256(ph)];

    if (p.fromRequest) {
      const h = await headers();
      const c = await cookies();
      const ip = (h.get("x-forwarded-for") ?? "").split(",")[0].trim();
      if (ip) userData.client_ip_address = ip;
      const ua = h.get("user-agent");
      if (ua) userData.client_user_agent = ua;
      const fbp = c.get("_fbp")?.value;
      const fbc = c.get("_fbc")?.value;
      if (fbp) userData.fbp = fbp;
      if (fbc) userData.fbc = fbc;
    }

    const body: Record<string, unknown> = {
      data: [
        {
          event_name: "Purchase",
          event_time: Math.floor(Date.now() / 1000),
          event_id: p.eventId,
          action_source: "website",
          event_source_url: p.sourceUrl,
          user_data: userData,
          custom_data: {
            currency: p.currency,
            value: Math.round(p.value * 100) / 100,
            order_id: p.orderId,
            content_type: "product",
            contents: p.contents,
            num_items: p.contents.reduce((n, c) => n + c.quantity, 0),
          },
        },
      ],
    };
    if (process.env.META_TEST_EVENT_CODE) body.test_event_code = process.env.META_TEST_EVENT_CODE;

    const res = await fetch(
      `https://graph.facebook.com/${GRAPH_VERSION}/${FB_PIXEL_ID}/events?access_token=${encodeURIComponent(token)}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(4000),
      },
    );
    if (!res.ok) console.warn("[meta capi] rejected:", res.status, (await res.text()).slice(0, 300));
  } catch (e) {
    console.warn("[meta capi] failed:", e instanceof Error ? e.message : e);
  }
}

/** One id per order, shared by the pixel and the server event. */
export const purchaseEventId = (orderNumber: string | number) => `purchase-${orderNumber}`;
