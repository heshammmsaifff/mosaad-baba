import "server-only";
import { createHmac, timingSafeEqual } from "crypto";
import { SITE_URL } from "@/lib/seo";

/**
 * Kashier (Egypt) hosted-payment scaffold.
 *
 * DISABLED BY DEFAULT: everything is gated behind PAYMENTS_ENABLED + the
 * credential envs. With the flag off the store behaves exactly as before
 * (COD only) and none of this code runs.
 *
 * TODO(kashier): when the client signs with Kashier, fill in .env.local:
 *   PAYMENTS_ENABLED=true
 *   KASHIER_MERCHANT_ID / KASHIER_API_KEY / KASHIER_SECRET
 *   NEXT_PUBLIC_KASHIER_MODE=live   (or keep "test" while testing)
 *   SUPABASE_SECRET_KEY             (webhook needs it to update orders)
 */

const MERCHANT_ID = process.env.KASHIER_MERCHANT_ID ?? "";
const API_KEY = process.env.KASHIER_API_KEY ?? "";
// Webhook signature key; Kashier issues a separate secret for webhooks —
// falls back to the API key if only one key is provided.
const WEBHOOK_SECRET = process.env.KASHIER_SECRET || API_KEY;
const MODE = process.env.NEXT_PUBLIC_KASHIER_MODE === "live" ? "live" : "test";

export const PAYMENTS_ENABLED = process.env.PAYMENTS_ENABLED === "true";

export function kashierConfigured(): boolean {
  return Boolean(MERCHANT_ID && API_KEY);
}

/** True only when the flag is on AND credentials exist — the single gate. */
export function paymentsActive(): boolean {
  return PAYMENTS_ENABLED && kashierConfigured();
}

/** Order hash required by the Kashier hosted payment page. */
function orderHash(orderId: string, amount: string, currency: string): string {
  const path = `/?payment=${MERCHANT_ID}.${orderId}.${amount}.${currency}`;
  return createHmac("sha256", API_KEY).update(path).digest("hex");
}

/**
 * Build the redirect URL to Kashier's hosted payment page for an order.
 * `orderId` is our order_number (also echoed back in the webhook).
 */
export function buildKashierPaymentUrl(params: {
  orderId: string;
  amount: number;
  currency?: string;
  locale: string;
}): string {
  const currency = params.currency ?? "EGP";
  const amount = params.amount.toFixed(2);
  const url = new URL("https://checkout.kashier.io/");
  url.searchParams.set("merchantId", MERCHANT_ID);
  url.searchParams.set("orderId", params.orderId);
  url.searchParams.set("amount", amount);
  url.searchParams.set("currency", currency);
  url.searchParams.set("hash", orderHash(params.orderId, amount, currency));
  url.searchParams.set("mode", MODE);
  url.searchParams.set("merchantRedirect", `${SITE_URL}/${params.locale}/order-confirmation?order=${params.orderId}`);
  url.searchParams.set("serverWebhook", `${SITE_URL}/api/kashier/webhook`);
  url.searchParams.set("allowedMethods", "card,wallet");
  url.searchParams.set("failureRedirect", "true");
  url.searchParams.set("redirectMethod", "get");
  url.searchParams.set("display", params.locale === "ar" ? "ar" : "en");
  return url.toString();
}

function safeEqual(a: string, b: string): boolean {
  const ba = Buffer.from(a);
  const bb = Buffer.from(b);
  return ba.length === bb.length && timingSafeEqual(ba, bb);
}

/**
 * Verify Kashier's webhook signature: HMAC-SHA256 over the data object's
 * fields serialized as a query string, keyed with the webhook secret.
 * Kashier sends the expected value in the `x-kashier-signature` header.
 */
export function verifyKashierWebhook(
  data: Record<string, unknown>,
  signatureHeader: string | null,
): boolean {
  if (!signatureHeader) return false;
  // Per Kashier docs: signatureKeys lists the fields (in order) that were signed.
  const keys = (data.signatureKeys as string[] | undefined) ?? [];
  const source = keys.length
    ? keys
        .map((k) => `${k}=${String((data as Record<string, unknown>)[k] ?? "")}`)
        .join("&")
    : Object.entries(data)
        .filter(([k]) => k !== "signatureKeys")
        .map(([k, v]) => `${k}=${String(v ?? "")}`)
        .join("&");
  const expected = createHmac("sha256", WEBHOOK_SECRET).update(source).digest("hex");
  return safeEqual(expected, signatureHeader);
}
