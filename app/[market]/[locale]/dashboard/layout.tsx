import { redirect } from "next/navigation";
import { Suspense } from "react";
import { getSessionUser, canAccessDashboard } from "@/lib/auth";
import { getDictionary } from "@/i18n/dictionaries";
import { toLocale, type Locale } from "@/i18n/config";
import { DashboardSidebar } from "@/components/dashboard/dashboard-sidebar";
import type { Dictionary } from "@/i18n/dictionaries";
import { toMarket, type Market } from "@/lib/market";

/**
 * Dashboard shell: sidebar + server-side gate. Admins get the full dashboard;
 * approved sellers get a limited one (their products + their sales). Everyone
 * else is redirected before the children render.
 */
export default async function DashboardLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ market: string; locale: string }>;
}) {
  const locale = toLocale((await params).locale);
  const market = toMarket((await params).market);
  const dict = await getDictionary(locale, market);

  return (
    <Suspense fallback={null}>
      <DashboardShell locale={locale} market={market} dict={dict}>
        {children}
      </DashboardShell>
    </Suspense>
  );
}

async function DashboardShell({
  locale,
  market,
  dict,
  children,
}: {
  locale: Locale;
  market: Market;
  dict: Dictionary;
  children: React.ReactNode;
}) {
  const user = await getSessionUser();
  if (!user) redirect(`/${locale}/auth/login`);
  if (!canAccessDashboard(user)) redirect(`/${locale}/protected`);
  // A seller only ever manages their own market's dashboard.
  if (user.role === "seller" && user.market !== market) {
    redirect(`/${user.market}/${locale}/dashboard`);
  }

  return (
    <div className="flex min-h-screen w-full flex-col bg-brand-bg md:flex-row">
      <DashboardSidebar locale={locale} dict={dict.dashboard} role={user.role} />
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}
