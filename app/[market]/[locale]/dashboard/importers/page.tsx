import { getAllImporters, getAllImporterOrders } from "@/lib/importers";
import { requireStaffPage } from "@/lib/auth";
import { ImportersTabContainer } from "@/components/dashboard/importers-tab-container";
import { getDictionary } from "@/i18n/dictionaries";
import { toLocale } from "@/i18n/config";
import { toMarket } from "@/lib/market";

export default async function ImportersDashboardPage({
  params,
}: {
  params: Promise<{ market: string; locale: string }>;
}) {
  const locale = toLocale((await params).locale);
  const market = toMarket((await params).market);
  await requireStaffPage(locale);
  const [dict, importers, orders] = await Promise.all([
    getDictionary(locale, market),
    getAllImporters(),
    getAllImporterOrders(),
  ]);

  const title =
    (dict.dashboard as any).manageImporters ??
    (locale === "ar" ? "إدارة المستوردين والطلبات" : "Manage Importers & Orders");
  const subtitle =
    (dict.dashboard as any).importersSubtitle ??
    (locale === "ar"
      ? "أضف وثبت المستوردين المعتمدين، وتابع طلبات البضائع والتوريد المقدمة من التجار والبائعين."
      : "Manage and pin authorized importers, and review incoming supply requests submitted by merchants.");

  return (
    <div className="mx-auto max-w-6xl px-5 py-10">
      <div className="mb-8">
        <h1 className="font-arabic text-3xl font-bold text-brand-text">
          {title}
        </h1>
        <p className="mt-2 text-sm text-brand-text/60">
          {subtitle}
        </p>
      </div>

      <ImportersTabContainer
        locale={locale}
        importers={importers}
        orders={orders}
        dict={dict.dashboard}
      />
    </div>
  );
}
