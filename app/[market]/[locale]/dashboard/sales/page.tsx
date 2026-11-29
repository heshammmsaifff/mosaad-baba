import { redirect } from "next/navigation";
import { getSellerSales } from "@/lib/sellers";
import { getSessionUser } from "@/lib/auth";
import { statusLabel, statusColor } from "@/lib/order-status";
import { getDictionary } from "@/i18n/dictionaries";
import { toLocale } from "@/i18n/config";
import { toMarket } from "@/lib/market";

/** Seller-only: read-only view of orders containing the seller's products. */
export default async function SellerSalesPage({
  params,
}: {
  params: Promise<{ market: string; locale: string }>;
}) {
  const locale = toLocale((await params).locale);
  const market = toMarket((await params).market);
  const dict = await getDictionary(locale, market);
  const user = await getSessionUser();
  if (user?.role !== "seller") redirect(`/${locale}/dashboard`);

  const sales = await getSellerSales();
  const t = dict.dashboard.sales;
  const isAr = locale === "ar";
  const totalRevenue = sales.reduce(
    (s, r) => (r.status !== "cancelled" ? s + Number(r.seller_total) : s),
    0,
  );

  return (
    <div className="mx-auto max-w-5xl px-5 py-10">
      <div className="mb-8 flex items-center justify-between gap-4">
        <h1 className="font-arabic text-3xl font-bold text-brand-text">{t.title}</h1>
        <div className="rounded-sharp bg-brand-secondary px-4 py-2 text-sm font-bold text-brand-bg">
          {t.revenue}: {totalRevenue.toLocaleString()} {dict.product.currency}
        </div>
      </div>

      <p className="mb-6 rounded-sharp border border-brand-secondary/20 bg-brand-secondary/5 px-4 py-3 text-xs text-brand-text/70">
        {t.readOnlyNote}
      </p>

      {sales.length === 0 ? (
        <p className="text-brand-text/60">{t.empty}</p>
      ) : (
        <div className="overflow-x-auto rounded-sharp border border-brand-secondary/15 bg-white shadow-sm">
          <table className="w-full text-sm" dir={isAr ? "rtl" : "ltr"}>
            <thead>
              <tr className="border-b border-brand-secondary/15 bg-brand-secondary/5 text-xs uppercase tracking-widest text-brand-text/70">
                <th className="px-5 py-4 text-start font-bold">{t.orderNo}</th>
                <th className="px-5 py-4 text-start font-bold">{t.date}</th>
                <th className="px-5 py-4 text-start font-bold">{t.items}</th>
                <th className="px-5 py-4 text-start font-bold">{t.total}</th>
                <th className="px-5 py-4 text-start font-bold">{t.status}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-brand-secondary/10">
              {sales.map((row) => (
                <tr key={row.order_number} className="transition-colors hover:bg-brand-secondary/5">
                  <td className="px-5 py-4 font-mono font-bold text-brand-text">
                    #{row.order_number}
                  </td>
                  <td className="px-5 py-4 text-xs text-brand-text/60">
                    {new Date(row.created_at).toLocaleDateString(
                      isAr ? "ar-EG" : "en-GB",
                      { year: "numeric", month: "short", day: "numeric" },
                    )}
                  </td>
                  <td className="px-5 py-4">
                    <ul className="flex flex-col gap-1">
                      {row.items.map((it, i) => (
                        <li key={i} className="text-xs text-brand-text/80">
                          {(isAr ? it.name_ar : it.name_en) ?? it.name ?? "—"}
                          <span className="ms-1 font-mono text-brand-text/50">
                            ×{it.quantity ?? 1}
                          </span>
                          {it.free_qty ? (
                            <span className="ms-1 text-emerald-700">
                              ({isAr ? `${it.free_qty} هدية` : `${it.free_qty} free`})
                            </span>
                          ) : null}
                        </li>
                      ))}
                    </ul>
                  </td>
                  <td className="px-5 py-4 font-mono font-bold text-brand-primary">
                    {Number(row.seller_total).toLocaleString()} {dict.product.currency}
                  </td>
                  <td className="px-5 py-4">
                    <span
                      className={`rounded-sharp border px-2.5 py-1 text-xs font-semibold ${statusColor(row.status)}`}
                    >
                      {statusLabel(row.status, locale)}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
