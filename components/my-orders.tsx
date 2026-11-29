import Link from "@/components/market/market-link";
import { Package } from "lucide-react";
import { statusLabel, statusColor } from "@/lib/order-status";
import type { OrderRow } from "@/lib/catalog";
import { currencyLabel } from "@/lib/market";

export type MyOrdersDict = {
  myOrders: string;
  empty: string;
  orderNo: string;
  date: string;
  total: string;
  browse: string;
};

export function MyOrders({
  orders,
  locale,
  dict,
  currency,
  browseHref,
}: {
  orders: OrderRow[];
  locale: string;
  dict: MyOrdersDict;
  currency: string;
  browseHref: string;
}) {
  // Orders from both markets show here, each in the currency it was paid in.
  const orderCurrency = (o: OrderRow) => (o.market ? currencyLabel(o.market, locale) : currency);
  if (orders.length === 0) {
    return (
      <div className="flex flex-col items-start gap-4 py-4">
        <div className="flex items-center gap-3 text-brand-text/60">
          <Package size={20} />
          <span>{dict.empty}</span>
        </div>
        <Link
          href={browseHref}
          className="rounded-sharp bg-brand-primary px-6 py-3 text-sm font-medium text-brand-bg transition-colors hover:bg-brand-secondary"
        >
          {dict.browse}
        </Link>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      {orders.map((o) => (
        <div
          key={o.id}
          className="rounded-sharp border border-brand-secondary/15 p-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-brand-secondary/10 pb-3">
            <div className="flex flex-col">
              <span className="font-mono font-bold text-brand-text">
                {dict.orderNo} #{o.order_number}
              </span>
              <span className="text-xs text-brand-text/50">
                {new Date(o.created_at).toLocaleDateString(
                  locale === "ar" ? "ar-EG" : "en-GB",
                )}
              </span>
            </div>
            <span
              className={`rounded-sharp border px-2.5 py-1 text-xs font-semibold ${statusColor(
                o.status,
              )}`}
            >
              {statusLabel(o.status, locale)}
            </span>
          </div>

          <div className="flex flex-col gap-1 py-3 text-sm text-brand-text/70">
            {o.items?.map((it, i) => (
              <div key={i} className="flex justify-between">
                <span>
                  {(locale === "ar" ? it.name_ar : it.name_en) ?? it.name} ×{" "}
                  {it.quantity}
                </span>
                <span className="font-mono">
                  {(it.price * (it.quantity - (it.free_qty ?? 0))).toLocaleString()} {orderCurrency(o)}
                </span>
              </div>
            ))}
          </div>

          <div className="flex justify-between border-t border-brand-secondary/10 pt-3 text-sm font-bold">
            <span>{dict.total}</span>
            <span className="font-mono text-brand-primary">
              {o.total_price.toLocaleString()} {orderCurrency(o)}
            </span>
          </div>
        </div>
      ))}
    </div>
  );
}
