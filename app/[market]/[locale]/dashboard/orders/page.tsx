import { createClient } from "@/lib/supabase/server";
import { OrdersList, type Order } from "@/components/dashboard/orders-list";
import { getDictionary } from "@/i18n/dictionaries";
import { toLocale } from "@/i18n/config";
import { requireAdminPage } from "@/lib/auth";
import { toMarket } from "@/lib/market";

export default async function OrdersAdminPage({
  params,
}: {
  params: Promise<{ market: string; locale: string }>;
}) {
  const locale = toLocale((await params).locale);
  const market = toMarket((await params).market);
  await requireAdminPage(locale);
  const dict = await getDictionary(locale, market);

  // Fetch orders from Supabase server-side
  const supabase = await createClient();
  const { data: orders } = await supabase
    .from("mb_orders")
    .select("*")
    .eq("market", market)
    .order("created_at", { ascending: false });

  const typedOrders: Order[] = (orders as Order[]) ?? [];

  return (
    <div className="mx-auto max-w-5xl px-5 py-10">
      <div className="mb-8 flex items-center justify-between gap-4">
        <div>
          <h1 className="font-arabic text-3xl font-bold text-brand-text">
            {dict.dashboard.manageOrders}
          </h1>
        </div>
        <div className="bg-brand-secondary text-brand-bg px-4 py-2 text-sm font-bold rounded-sharp">
          {typedOrders.length} {locale === "ar" ? "طلب" : "Orders"}
        </div>
      </div>

      <OrdersList locale={locale} orders={typedOrders} dict={dict.dashboard} />
    </div>
  );
}
