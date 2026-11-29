import Link from "@/components/market/market-link";
import { Suspense } from "react";
import {
  ArrowRight,
  Package,
  Layers,
  Tag,
  ShoppingBag,
  Mail,
  BanknoteArrowUp,
  TrendingUp,
  AlertTriangle,
  MessageSquareText,
  FileText,
} from "lucide-react";
import { statusLabel, statusColor, ORDER_STATUSES } from "@/lib/order-status";
import { getSessionUser } from "@/lib/auth";
import { getSellerSales } from "@/lib/sellers";
import { getDictionary } from "@/i18n/dictionaries";
import { toLocale, type Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/dictionaries";
import { createClient } from "@/lib/supabase/server";
import { CloudinaryCleanup } from "@/components/dashboard/cloudinary-cleanup";
import { toMarket, type Market } from "@/lib/market";

export default async function DashboardPage({
  params,
}: {
  params: Promise<{ market: string; locale: string }>;
}) {
  const locale = toLocale((await params).locale);
  const market = toMarket((await params).market);
  const dict = await getDictionary(locale, market);
  const sessionUser = await getSessionUser();

  if (sessionUser?.role === "seller") {
    return <SellerOverview locale={locale} dict={dict} userId={sessionUser.id} />;
  }

  if (sessionUser?.role === "employee") {
    return <EmployeeOverview locale={locale} market={market} dict={dict} />;
  }

  const supabase = await createClient();
  const [
    { count: productsCount },
    { count: categoriesCount },
    { count: subCategoriesCount },
    { count: ordersCount },
    { count: messagesCount },
    { count: pendingReviewsCount },
    { data: orderRows },
    { data: lowStockRows },
  ] = await Promise.all([
    supabase.from("mb_products").select("id", { count: "exact", head: true }).eq("market", market),
    supabase.from("mb_categories").select("id", { count: "exact", head: true }).eq("market", market),
    supabase.from("mb_sub_categories").select("id", { count: "exact", head: true }).eq("market", market),
    supabase.from("mb_orders").select("id", { count: "exact", head: true }).eq("market", market),
    supabase.from("mb_contact_messages").select("id", { count: "exact", head: true }),
    supabase
      .from("mb_reviews")
      .select("id", { count: "exact", head: true })
      .eq("is_approved", false),
    supabase.from("mb_orders").select("status, total_price, items").eq("market", market),
    supabase
      .from("mb_products")
      .select("id, name_ar, name_en, stock")
      .eq("market", market)
      .eq("is_active", true)
      .lte("stock", 5)
      .order("stock", { ascending: true })
      .limit(6),
  ]);

  // ----- Analytics (aggregated in memory; the shop's order volume is modest) -----
  type OrderAgg = {
    status: string;
    total_price: number;
    items: { product_id?: string; name_ar?: string; name_en?: string; name?: string; quantity?: number }[] | null;
  };
  const allOrders = (orderRows as OrderAgg[]) ?? [];
  const salesOrders = allOrders.filter((o) => o.status !== "cancelled");
  const totalSales = salesOrders.reduce((s, o) => s + Number(o.total_price || 0), 0);

  const byStatus = Object.fromEntries(ORDER_STATUSES.map((s) => [s, 0])) as Record<string, number>;
  for (const o of allOrders) byStatus[o.status] = (byStatus[o.status] ?? 0) + 1;

  const topMap = new Map<string, { name_ar: string; name_en: string; qty: number }>();
  for (const o of salesOrders) {
    for (const it of o.items ?? []) {
      const key = it.product_id ?? it.name_ar ?? it.name ?? "?";
      const prev = topMap.get(key);
      const qty = Number(it.quantity ?? 1);
      if (prev) prev.qty += qty;
      else
        topMap.set(key, {
          name_ar: it.name_ar ?? it.name ?? "؟",
          name_en: it.name_en ?? it.name ?? "?",
          qty,
        });
    }
  }
  const topProducts = [...topMap.values()].sort((a, b) => b.qty - a.qty).slice(0, 5);
  const lowStock = (lowStockRows as { id: string; name_ar: string; name_en: string; stock: number }[]) ?? [];
  const isAr = locale === "ar";
  const a = dict.dashboard.analytics;

  const stats = [
    { label: dict.dashboard.manageProducts, count: productsCount ?? 0, href: `/${locale}/dashboard/products`, Icon: Package, color: "bg-brand-primary/10 text-brand-primary" },
    { label: dict.dashboard.manageCategories, count: categoriesCount ?? 0, href: `/${locale}/dashboard/categories`, Icon: Layers, color: "bg-brand-secondary/10 text-brand-secondary" },
    { label: dict.dashboard.manageSubCategories, count: subCategoriesCount ?? 0, href: `/${locale}/dashboard/sub-categories`, Icon: Tag, color: "bg-orange-500/10 text-orange-600" },
    { label: dict.dashboard.manageOrders, count: ordersCount ?? 0, href: `/${locale}/dashboard/orders`, Icon: ShoppingBag, color: "bg-green-500/10 text-green-600" },
    { label: dict.dashboard.contactMessages, count: messagesCount ?? 0, href: `/${locale}/dashboard/contact-messages`, Icon: Mail, color: "bg-blue-500/10 text-blue-600" },
    { label: dict.dashboard.manageReviews, count: pendingReviewsCount ?? 0, href: `/${locale}/dashboard/reviews`, Icon: MessageSquareText, color: "bg-purple-500/10 text-purple-600" },
  ];

  return (
    <div className="text-brand-text">
      <div className="mx-auto max-w-5xl px-5 py-10">
        <div className="flex items-center gap-3">
          <span className="h-3 w-3 shrink-0 bg-brand-alert" />
          <span className="font-mono text-xs uppercase tracking-[0.25em] text-brand-secondary">
            {dict.dashboard.title}
          </span>
        </div>

        <h1 className="mt-6 font-arabic text-4xl font-bold text-brand-text sm:text-5xl">
          {dict.dashboard.welcome}
        </h1>

        <Suspense fallback={null}>
          <RoleLine label={dict.dashboard.roleLabel} roles={dict.profile.roles} />
        </Suspense>

        <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {stats.map(({ label, count, href, Icon, color }) => (
            <Link
              key={href}
              href={href}
              className="group flex flex-col justify-between rounded-sharp border border-brand-secondary/20 bg-white p-6 transition-all hover:border-brand-primary hover:shadow-md"
            >
              <div className="flex items-center justify-between">
                <span className={`flex h-12 w-12 items-center justify-center rounded-sharp ${color}`}>
                  <Icon size={24} />
                </span>
                <span className="text-3xl font-bold text-brand-text group-hover:text-brand-primary transition-colors">
                  {count}
                </span>
              </div>
              <span className="mt-6 font-semibold text-brand-text text-sm">
                {label}
              </span>
            </Link>
          ))}
        </div>

        {/* ---- Analytics ---- */}
        <div className="mt-12 grid gap-6 lg:grid-cols-2">
          {/* Total sales + orders by status */}
          <div className="rounded-sharp border border-brand-secondary/20 bg-white p-6">
            <div className="flex items-center gap-3">
              <span className="flex h-12 w-12 items-center justify-center rounded-sharp bg-green-500/10 text-green-600">
                <BanknoteArrowUp size={24} />
              </span>
              <div>
                <p className="text-sm text-brand-text/60">{a.totalSales}</p>
                <p className="font-mono text-2xl font-bold text-brand-text">
                  {totalSales.toLocaleString()} {dict.product.currency}
                </p>
              </div>
            </div>
            <h3 className="mt-6 mb-3 text-sm font-bold text-brand-text">{a.ordersByStatus}</h3>
            <div className="flex flex-wrap gap-2">
              {ORDER_STATUSES.map((s) => (
                <span
                  key={s}
                  className={`rounded-sharp border px-3 py-1.5 text-xs font-semibold ${statusColor(s)}`}
                >
                  {statusLabel(s, locale)}: {byStatus[s] ?? 0}
                </span>
              ))}
            </div>
          </div>

          {/* Top sellers */}
          <div className="rounded-sharp border border-brand-secondary/20 bg-white p-6">
            <h3 className="flex items-center gap-2 text-sm font-bold text-brand-text">
              <TrendingUp size={18} className="text-brand-primary" />
              {a.topProducts}
            </h3>
            {topProducts.length === 0 ? (
              <p className="mt-4 text-sm text-brand-text/50">{a.noSales}</p>
            ) : (
              <ol className="mt-4 flex flex-col gap-2.5">
                {topProducts.map((p, i) => (
                  <li key={`${p.name_en}-${i}`} className="flex items-center justify-between gap-3 text-sm">
                    <span className="flex min-w-0 items-center gap-2.5">
                      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-sharp bg-brand-primary/10 font-mono text-xs font-bold text-brand-primary">
                        {i + 1}
                      </span>
                      <span className="truncate text-brand-text">{isAr ? p.name_ar : p.name_en}</span>
                    </span>
                    <span className="shrink-0 font-mono text-xs text-brand-text/60">
                      ×{p.qty} {a.unitsSold}
                    </span>
                  </li>
                ))}
              </ol>
            )}
          </div>

          {/* Low stock alerts */}
          <div className="rounded-sharp border border-brand-secondary/20 bg-white p-6 lg:col-span-2">
            <h3 className="flex items-center gap-2 text-sm font-bold text-brand-text">
              <AlertTriangle size={18} className="text-brand-alert" />
              {a.lowStock}
            </h3>
            {lowStock.length === 0 ? (
              <p className="mt-4 text-sm text-brand-text/50">{a.stockHealthy}</p>
            ) : (
              <div className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                {lowStock.map((p) => (
                  <Link
                    key={p.id}
                    href={`/${locale}/dashboard/products`}
                    className={`flex items-center justify-between gap-3 rounded-sharp border px-4 py-2.5 text-sm transition-colors hover:border-brand-primary ${
                      p.stock === 0
                        ? "border-red-200 bg-red-50 text-red-800"
                        : "border-brand-alert/40 bg-brand-alert/10 text-brand-text"
                    }`}
                  >
                    <span className="truncate">{isAr ? p.name_ar : p.name_en}</span>
                    <span className="shrink-0 font-mono text-xs font-bold">
                      {p.stock} {a.unitsLeft}
                    </span>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Admin-only: sellers and employees return their own overview above. */}
        <CloudinaryCleanup locale={locale} />

        <div className="mt-10 flex gap-4">
          <Link
            href={`/${locale}/protected`}
            className="inline-flex items-center gap-2 rounded-sharp border border-brand-secondary px-6 py-3 font-medium text-brand-secondary transition-colors hover:bg-brand-secondary hover:text-brand-bg"
          >
            <ArrowRight size={18} strokeWidth={2} className="rtl:rotate-180" />
            {dict.dashboard.backProfile}
          </Link>
        </div>
      </div>
    </div>
  );
}

async function SellerOverview({
  locale,
  dict,
  userId,
}: {
  locale: Locale;
  dict: Dictionary;
  userId: string;
}) {
  const supabase = await createClient();
  const [{ count: productCount }, sales] = await Promise.all([
    supabase
      .from("mb_products")
      .select("id", { count: "exact", head: true })
      .eq("seller_id", userId),
    getSellerSales(),
  ]);

  const revenue = sales.reduce(
    (s, r) => (r.status !== "cancelled" ? s + Number(r.seller_total) : s),
    0,
  );
  const t = dict.dashboard;

  const cards = [
    {
      label: t.myProducts,
      value: String(productCount ?? 0),
      href: `/${locale}/dashboard/products`,
      Icon: Package,
      color: "bg-brand-primary/10 text-brand-primary",
    },
    {
      label: t.mySales,
      value: String(sales.length),
      href: `/${locale}/dashboard/sales`,
      Icon: ShoppingBag,
      color: "bg-green-500/10 text-green-600",
    },
    {
      label: t.sales.revenue,
      value: `${revenue.toLocaleString()} ${dict.product.currency}`,
      href: `/${locale}/dashboard/sales`,
      Icon: BanknoteArrowUp,
      color: "bg-brand-secondary/10 text-brand-secondary",
    },
  ];

  const isAr = locale === "ar";
  // Same tiers in both markets, read in the seller's own currency.
  const cur = dict.product.currency;

  const commissionTiers = [
    { label: `${isAr ? "أقل من 500" : "Under 500"} ${cur}`, rate: "12%" },
    { label: `500 – 1,999 ${cur}`, rate: "10%" },
    { label: `2,000 – 4,999 ${cur}`, rate: "8%" },
    { label: `5,000 – 9,999 ${cur}`, rate: "6%" },
    { label: `${isAr ? "10,000 فأكثر" : "10,000+"} ${cur}`, rate: "4%" },
  ];

  return (
    <div className="text-brand-text">
      <div className="mx-auto max-w-5xl px-5 py-10">
        <div className="flex items-center gap-3">
          <span className="h-3 w-3 shrink-0 bg-brand-alert" />
          <span className="font-mono text-xs uppercase tracking-[0.25em] text-brand-secondary">
            {t.title}
          </span>
        </div>
        <h1 className="mt-6 font-arabic text-4xl font-bold text-brand-text sm:text-5xl">
          {t.sellerWelcome}
        </h1>

        <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {cards.map(({ label, value, href, Icon, color }) => (
            <Link
              key={label}
              href={href}
              className="group flex flex-col justify-between rounded-sharp border border-brand-secondary/20 bg-white p-6 transition-all hover:border-brand-primary hover:shadow-md"
            >
              <div className="flex items-center justify-between gap-3">
                <span className={`flex h-12 w-12 items-center justify-center rounded-sharp ${color}`}>
                  <Icon size={24} />
                </span>
                <span className="font-mono text-2xl font-bold text-brand-text group-hover:text-brand-primary transition-colors">
                  {value}
                </span>
              </div>
              <span className="mt-6 text-sm font-semibold text-brand-text">{label}</span>
            </Link>
          ))}
        </div>

        {/* ── Commission table ──────────────────────────────────── */}
        <div className="mt-10 rounded-sharp border border-brand-secondary/20 bg-white p-6">
          <h3 className="mb-4 flex items-center gap-2 text-sm font-bold text-brand-text">
            <BanknoteArrowUp size={18} className="text-brand-alert" />
            {isAr ? "جدول نسب العمولة" : "Commission Rates"}
          </h3>
          <div className="overflow-x-auto">
            <table className="w-full text-sm" dir={isAr ? "rtl" : "ltr"}>
              <thead>
                <tr className="border-b border-brand-secondary/15 text-xs text-brand-text/60">
                  <th className="px-4 py-2 text-start font-semibold">{isAr ? "سعر القطعة" : "Item Price"}</th>
                  <th className="px-4 py-2 text-start font-semibold">{isAr ? "نسبة العمولة" : "Commission"}</th>
                </tr>
              </thead>
              <tbody>
                {commissionTiers.map((tier) => (
                  <tr key={tier.rate + tier.label} className="border-b border-brand-secondary/10">
                    <td className="px-4 py-2 text-brand-text">{tier.label}</td>
                    <td className="px-4 py-2 font-mono font-bold text-brand-alert">{tier.rate}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-3 text-xs text-brand-text/50">
            {isAr
              ? "العمولة تُضاف تلقائيًا على سعرك عند إضافة المنتج — العميل يدفع السعر النهائي."
              : "Commission is automatically added to your price when you list a product — the customer pays the final price."}
          </p>
        </div>

        {/* ── Merchant agreement link ──────────────────────────── */}
        <div className="mt-6">
          <Link
            href={`/${locale}/policies/merchant-agreement`}
            className="inline-flex items-center gap-2 rounded-sharp border border-brand-secondary/20 bg-white px-5 py-3 text-sm font-medium text-brand-secondary transition-all hover:border-brand-primary hover:text-brand-primary hover:shadow-sm"
          >
            <FileText size={18} />
            {isAr ? "اتفاقية التاجر وسياسة العمولات" : "Merchant Agreement & Commission Policy"}
          </Link>
        </div>
      </div>
    </div>
  );
}

async function EmployeeOverview({
  locale,
  market,
  dict,
}: {
  locale: Locale;
  market: Market;
  dict: Dictionary;
}) {
  const supabase = await createClient();
  const { count: storeProductCount } = await supabase
    .from("mb_products")
    .select("id", { count: "exact", head: true })
    .eq("market", market)
    .is("seller_id", null);

  const t = dict.dashboard;

  return (
    <div className="text-brand-text">
      <div className="mx-auto max-w-5xl px-5 py-10">
        <div className="flex items-center gap-3">
          <span className="h-3 w-3 shrink-0 bg-brand-alert" />
          <span className="font-mono text-xs uppercase tracking-[0.25em] text-brand-secondary">
            {t.title}
          </span>
        </div>
        <h1 className="mt-6 font-arabic text-4xl font-bold text-brand-text sm:text-5xl">
          {t.welcome}
        </h1>

        <Suspense fallback={null}>
          <RoleLine label={t.roleLabel} roles={dict.profile.roles} />
        </Suspense>

        <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          <Link
            href={`/${locale}/dashboard/products`}
            className="group flex flex-col justify-between rounded-sharp border border-brand-secondary/20 bg-white p-6 transition-all hover:border-brand-primary hover:shadow-md"
          >
            <div className="flex items-center justify-between">
              <span className="flex h-12 w-12 items-center justify-center rounded-sharp bg-brand-primary/10 text-brand-primary">
                <Package size={24} />
              </span>
              <span className="text-3xl font-bold text-brand-text group-hover:text-brand-primary transition-colors">
                {storeProductCount ?? 0}
              </span>
            </div>
            <span className="mt-6 font-semibold text-brand-text text-sm">
              {t.manageProducts}
            </span>
          </Link>
        </div>

        <div className="mt-10 flex gap-4">
          <Link
            href={`/${locale}/protected`}
            className="inline-flex items-center gap-2 rounded-sharp border border-brand-secondary px-6 py-3 font-medium text-brand-secondary transition-colors hover:bg-brand-secondary hover:text-brand-bg"
          >
            <ArrowRight size={18} strokeWidth={2} className="rtl:rotate-180" />
            {t.backProfile}
          </Link>
        </div>
      </div>
    </div>
  );
}

async function RoleLine({
  label,
  roles,
}: {
  label: string;
  roles: Record<string, string>;
}) {
  const user = await getSessionUser();
  if (!user) return null;
  return (
    <p className="mt-4 flex items-center gap-2 text-sm">
      <span className="text-brand-text/60">{label}:</span>
      <span className="rounded-sharp bg-brand-primary/10 px-2 py-1 font-mono text-brand-primary">
        {roles[user.role]}
      </span>
    </p>
  );
}
