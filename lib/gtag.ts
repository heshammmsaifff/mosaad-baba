import { whenTagReady } from "@/lib/live-host";

/**
 * Google tag (GA4 and/or Google Ads). Everything is off until an id is set:
 *
 * NEXT_PUBLIC_GA_MEASUREMENT_ID          "G-XXXXXXX" from GA4
 * NEXT_PUBLIC_GOOGLE_ADS_ID              "AW-XXXXXXX" from Google Ads
 * NEXT_PUBLIC_GOOGLE_ADS_PURCHASE_LABEL  label of the purchase conversion
 *
 * In Google Ads use ONE purchase source as the primary conversion: either the
 * one imported from GA4 or the direct label, or each order counts twice.
 */
export const GA_ID = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID?.trim() || "";
export const ADS_ID = process.env.NEXT_PUBLIC_GOOGLE_ADS_ID?.trim() || "";
const ADS_PURCHASE_LABEL = process.env.NEXT_PUBLIC_GOOGLE_ADS_PURCHASE_LABEL?.trim() || "";

type Gtag = (...args: unknown[]) => void;

export type GoogleItem = {
  /** Product id, the same as g:id in the Merchant Center feed. */
  item_id: string;
  item_name?: string;
  price: number;
  quantity: number;
};

const gtag = (): Gtag | null => {
  if (typeof window === "undefined") return null;
  const fn = (window as unknown as { gtag?: Gtag }).gtag;
  return typeof fn === "function" ? fn : null;
};

export function track(
  name: "view_item" | "add_to_cart" | "begin_checkout",
  data: { value: number; currency: string; items: GoogleItem[] },
) {
  if (GA_ID || ADS_ID) whenTagReady("gtag", (send) => send("event", name, data));
}

/**
 * One purchase for one confirmed order. transaction_id lets Google drop a
 * repeat of the same order. Resolves once the hits are handed over (at most a
 * second), so the caller can redirect without losing them.
 */
export function trackPurchase(data: {
  orderNumber: string;
  value: number;
  currency: string;
  items: GoogleItem[];
}): Promise<void> {
  const send = gtag();
  if (!send) return Promise.resolve();

  const base = { transaction_id: data.orderNumber, value: data.value, currency: data.currency };
  const hits: [string, Record<string, unknown>][] = [];
  if (GA_ID) hits.push(["purchase", { ...base, items: data.items, send_to: GA_ID }]);
  if (ADS_ID && ADS_PURCHASE_LABEL) {
    hits.push(["conversion", { ...base, send_to: `${ADS_ID}/${ADS_PURCHASE_LABEL}` }]);
  }
  if (!hits.length) return Promise.resolve();

  const delivered = Promise.all(
    hits.map(([name, params]) => new Promise<void>((done) => send("event", name, { ...params, event_callback: done }))),
  );
  return Promise.race([
    delivered.then(() => undefined),
    new Promise<void>((done) => setTimeout(done, 1000)),
  ]);
}
