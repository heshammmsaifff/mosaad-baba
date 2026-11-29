import { redirect } from "next/navigation";
import { getAllSellers } from "@/lib/sellers";
import { getSessionUser, isAdmin } from "@/lib/auth";
import { SellersList } from "@/components/dashboard/sellers-list";
import { getDictionary } from "@/i18n/dictionaries";
import { toLocale } from "@/i18n/config";
import { toMarket } from "@/lib/market";

/** Admin-only: approve/reject seller accounts. */
export default async function SellersAdminPage({
  params,
}: {
  params: Promise<{ market: string; locale: string }>;
}) {
  const locale = toLocale((await params).locale);
  const market = toMarket((await params).market);
  const dict = await getDictionary(locale, market);
  const user = await getSessionUser();
  if (!isAdmin(user?.role)) redirect(`/${locale}/dashboard`);

  const sellers = await getAllSellers(market);
  const pendingCount = sellers.filter((s) => s.seller_status === "pending").length;

  return (
    <div className="mx-auto max-w-5xl px-5 py-10">
      <div className="mb-8 flex items-center justify-between gap-4">
        <h1 className="font-arabic text-3xl font-bold text-brand-text">
          {dict.dashboard.manageSellers}
        </h1>
        <div className="rounded-sharp bg-brand-secondary px-4 py-2 text-sm font-bold text-brand-bg">
          {pendingCount} {dict.dashboard.sellersAdmin.pending}
        </div>
      </div>

      {sellers.length === 0 ? (
        <p className="text-brand-text/60">{dict.dashboard.sellersAdmin.empty}</p>
      ) : (
        <SellersList locale={locale} sellers={sellers} dict={dict.dashboard} />
      )}
    </div>
  );
}
