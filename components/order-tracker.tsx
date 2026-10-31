"use client";

import { useActionState } from "react";
import { Package, Check } from "lucide-react";
import { lookupOrder, type TrackState } from "@/lib/catalog-actions";
import { statusLabel, statusColor, TRACK_STEPS } from "@/lib/order-status";

export type TrackDict = {
  orderNumber: string;
  phone: string;
  submit: string;
  searching: string;
  notFound: string;
  orderedOn: string;
};

const field =
  "w-full rounded-sharp border border-brand-secondary/25 bg-white px-4 py-3 text-brand-text outline-none focus:border-brand-primary";

export function OrderTracker({
  locale,
  dict,
  currency,
}: {
  locale: string;
  dict: TrackDict;
  currency: string;
}) {
  const [state, formAction, pending] = useActionState<TrackState, FormData>(
    lookupOrder,
    {},
  );

  const order = state.order;
  const currentIdx = order ? TRACK_STEPS.indexOf(order.status as never) : -1;
  const cancelled = order?.status === "cancelled";

  return (
    <div className="flex flex-col gap-8">
      <form
        action={formAction}
        className="grid gap-4 rounded-sharp border border-brand-secondary/15 bg-white p-6 sm:grid-cols-[1fr_1fr_auto] sm:items-end"
      >
        <input type="hidden" name="locale" value={locale} />
        <label className="flex flex-col gap-1.5 text-sm">
          <span className="font-medium text-brand-text">{dict.orderNumber}</span>
          <input name="order_number" type="number" required className={field} dir="ltr" />
        </label>
        <label className="flex flex-col gap-1.5 text-sm">
          <span className="font-medium text-brand-text">{dict.phone}</span>
          <input name="phone" type="tel" required className={field} dir="ltr" />
        </label>
        <button
          type="submit"
          disabled={pending}
          className="rounded-sharp bg-brand-primary px-6 py-3 font-medium text-brand-bg transition-colors hover:bg-brand-secondary disabled:opacity-60"
        >
          {pending ? dict.searching : dict.submit}
        </button>
      </form>

      {state.notFound && (
        <p className="rounded-sharp border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {dict.notFound}
        </p>
      )}

      {order && (
        <div className="rounded-sharp border border-brand-secondary/15 bg-white p-6">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-brand-secondary/10 pb-4">
            <div>
              <p className="font-mono text-lg font-bold text-brand-text">
                #{order.order_number}
              </p>
              <p className="text-xs text-brand-text/50">
                {dict.orderedOn}{" "}
                {new Date(order.created_at).toLocaleDateString(
                  locale === "ar" ? "ar-EG" : "en-GB",
                )}
              </p>
            </div>
            <span
              className={`rounded-sharp border px-3 py-1 text-xs font-semibold ${statusColor(
                order.status,
              )}`}
            >
              {statusLabel(order.status, locale)}
            </span>
          </div>

          {!cancelled && (
            <div className="flex items-center justify-between gap-1 py-6">
              {TRACK_STEPS.map((step, i) => {
                const done = i <= currentIdx;
                return (
                  <div key={step} className="flex flex-1 flex-col items-center gap-2">
                    <div className="flex w-full items-center">
                      {i > 0 && (
                        <span
                          className={`h-0.5 flex-1 ${done ? "bg-brand-primary" : "bg-brand-secondary/15"}`}
                        />
                      )}
                      <span
                        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-sharp ${
                          done
                            ? "bg-brand-primary text-brand-bg"
                            : "bg-brand-secondary/10 text-brand-text/40"
                        }`}
                      >
                        {done ? <Check size={16} /> : <Package size={14} />}
                      </span>
                      {i < TRACK_STEPS.length - 1 && (
                        <span
                          className={`h-0.5 flex-1 ${i < currentIdx ? "bg-brand-primary" : "bg-brand-secondary/15"}`}
                        />
                      )}
                    </div>
                    <span className="text-center text-[11px] text-brand-text/70">
                      {statusLabel(step, locale)}
                    </span>
                  </div>
                );
              })}
            </div>
          )}

          <div className="mt-2 flex flex-col gap-2 border-t border-brand-secondary/10 pt-4 text-sm">
            {order.items?.map((it, i) => (
              <div key={i} className="flex justify-between text-brand-text/80">
                <span>
                  {(locale === "ar" ? it.name_ar : it.name_en) ?? it.name} × {it.quantity}
                </span>
                <span className="font-mono">
                  {(it.price * (it.quantity - (it.free_qty ?? 0))).toLocaleString()} {currency}
                </span>
              </div>
            ))}
            <div className="mt-2 flex justify-between border-t border-brand-secondary/10 pt-3 font-bold">
              <span>{locale === "ar" ? "الإجمالي" : "Total"}</span>
              <span className="font-mono text-brand-primary">
                {order.total_price.toLocaleString()} {currency}
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
