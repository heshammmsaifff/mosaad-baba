import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { getMyImporterOrders } from "@/lib/importers";
import { MyImporterOrdersList } from "@/components/dashboard/my-importer-orders-list";
import { getDictionary } from "@/i18n/dictionaries";
import { toLocale } from "@/i18n/config";
import { toMarket } from "@/lib/market";

export default async function MyImporterOrdersPage({
  params,
}: {
  params: Promise<{ market: string; locale: string }>;
}) {
  const locale = toLocale((await params).locale);
  const market = toMarket((await params).market);
  const user = await getSessionUser();

  if (!user) {
    redirect(`/${locale}/auth/login?next=/${locale}/dashboard/my-importer-orders`);
  }

  const dict = await getDictionary(locale, market);
  const orders = await getMyImporterOrders(user.id);

  const title =
    locale === "ar" ? "طلبات التوريد والمستوردين" : "My Supply Orders";
  const subtitle =
    locale === "ar"
      ? "تتبع حالة تقدم ومراحل طلبات البضائع والكميات التي طلبتها من كبار المستوردين المعتمدين."
      : "Track the progress and stages of commercial goods requested from verified importers.";

  return (
    <div className="mx-auto max-w-5xl px-5 py-10">
      <div className="mb-8">
        <h1 className="font-arabic text-3xl font-bold text-brand-text">
          {title}
        </h1>
        <p className="mt-2 text-sm text-brand-text/60">
          {subtitle}
        </p>
      </div>

      <MyImporterOrdersList locale={locale} orders={orders} dict={dict.dashboard} />
    </div>
  );
}
