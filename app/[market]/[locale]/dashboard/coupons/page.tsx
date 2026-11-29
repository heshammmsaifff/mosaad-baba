import { getAllCoupons } from "@/lib/catalog";
import { deleteCoupon } from "@/lib/catalog-actions";
import { DeleteButton } from "@/components/dashboard/delete-button";
import { CouponFormModal } from "@/components/dashboard/coupon-form-modal";
import { getDictionary } from "@/i18n/dictionaries";
import { toLocale } from "@/i18n/config";
import { requireAdminPage } from "@/lib/auth";
import { toMarket } from "@/lib/market";

export default async function CouponsAdminPage({
  params,
}: {
  params: Promise<{ market: string; locale: string }>;
}) {
  const locale = toLocale((await params).locale);
  const market = toMarket((await params).market);
  await requireAdminPage(locale);
  const dict = await getDictionary(locale, market);
  const coupons = await getAllCoupons(market);

  const isAr = locale === "ar";

  return (
    <div className="mx-auto max-w-5xl px-5 py-10 text-brand-text">
      <div className="mb-8 flex items-center justify-between gap-4">
        <h1 className="font-arabic text-3xl font-bold">
          {dict.dashboard.manageCoupons}
        </h1>
        <CouponFormModal locale={locale} dict={dict.dashboard} />
      </div>

      {coupons.length === 0 ? (
        <p className="text-brand-text/60">{dict.dashboard.noCoupons}</p>
      ) : (
        <ul className="flex flex-col divide-y divide-brand-secondary/10 border-y border-brand-secondary/10">
          {coupons.map((c) => {
            const formattedExp = c.expiration_date
              ? new Date(c.expiration_date).toLocaleString(locale, {
                  dateStyle: "medium",
                  timeStyle: "short",
                })
              : isAr
                ? "غير محدد"
                : "No expiration";

            const maxUsagesVal = c.max_usages
              ? c.max_usages
              : isAr
                ? "لا نهائي"
                : "Unlimited";

            const discountTypeLabel =
              c.discount_type === "percentage"
                ? `${c.discount_value}%`
                : `${c.discount_value.toLocaleString()} ${dict.product.currency}`;

            return (
              <li key={c.id} className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:gap-6">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-3">
                    <span className="font-mono font-bold text-lg tracking-wider text-brand-primary uppercase">
                      {c.code}
                    </span>
                    <span className="rounded-sharp bg-brand-secondary/10 px-2 py-0.5 font-mono text-xs font-semibold text-brand-secondary">
                      {discountTypeLabel}
                    </span>
                    {!c.is_active && (
                      <span className="rounded-sharp bg-brand-text/10 px-2 py-0.5 text-xs text-brand-text/50">
                        {isAr ? "غير نشط" : "Inactive"}
                      </span>
                    )}
                  </div>
                  <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-brand-text/60">
                    <p>
                      <span className="font-semibold">{isAr ? "الاستخدام:" : "Usages:"}</span>{" "}
                      <span className="font-mono">{c.used_count}</span> / <span className="font-mono">{maxUsagesVal}</span>
                    </p>
                    <p>
                      <span className="font-semibold">{isAr ? "تاريخ الانتهاء:" : "Expires:"}</span>{" "}
                      <span>{formattedExp}</span>
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3 self-end sm:self-center">
                  <CouponFormModal locale={locale} dict={dict.dashboard} coupon={c} />
                  <DeleteButton
                    id={c.id}
                    locale={locale}
                    kind="coupon"
                    action={deleteCoupon}
                    dict={dict.dashboard.deleteDialog}
                  />
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
