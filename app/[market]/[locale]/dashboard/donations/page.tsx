import { MousePointerClick } from "lucide-react";
import { requireAdminPage } from "@/lib/auth";
import { getAllDonationMethods, getDonationPageViews } from "@/lib/donation";
import { DonationMethodsManager } from "@/components/dashboard/donation-methods-manager";
import { getDictionary } from "@/i18n/dictionaries";
import { toLocale } from "@/i18n/config";
import { toMarket } from "@/lib/market";

export default async function DonationsAdminPage({
  params,
}: {
  params: Promise<{ market: string; locale: string }>;
}) {
  const locale = toLocale((await params).locale);
  const market = toMarket((await params).market);
  await requireAdminPage(locale);
  const dict = await getDictionary(locale, market);
  const [methods, views] = await Promise.all([
    getAllDonationMethods(),
    getDonationPageViews(),
  ]);

  return (
    <div className="mx-auto max-w-4xl px-5 py-10">
      <div className="mb-2 flex items-center justify-between gap-4">
        <h1 className="font-arabic text-3xl font-bold text-brand-text">
          {dict.dashboard.manageDonations}
        </h1>
        <div className="flex items-center gap-2 rounded-sharp bg-brand-secondary px-4 py-2 text-sm font-bold text-brand-bg">
          <MousePointerClick size={16} />
          {views.toLocaleString()} {dict.dashboard.donationsAdmin.views}
        </div>
      </div>
      <p className="mb-8 text-sm text-brand-text/60">
        {dict.dashboard.donationsAdmin.pageNote}
      </p>

      <DonationMethodsManager locale={locale} methods={methods} dict={dict.dashboard} />
    </div>
  );
}
