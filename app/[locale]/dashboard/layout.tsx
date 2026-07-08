import { redirect } from "next/navigation";
import { Suspense } from "react";
import { getSessionUser, isStaff } from "@/lib/auth";
import { getDictionary } from "@/i18n/dictionaries";
import { toLocale, type Locale } from "@/i18n/config";
import { DashboardSidebar } from "@/components/dashboard/dashboard-sidebar";

/**
 * Dashboard shell: sidebar + server-side gate. A regular user (or signed-out
 * visitor) can never reach the dashboard content — the guard runs before the
 * children render and redirects away.
 */
export default async function DashboardLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const locale = toLocale((await params).locale);
  const dict = await getDictionary(locale);

  return (
    <div className="flex min-h-screen w-full flex-col bg-brand-bg md:flex-row">
      <DashboardSidebar locale={locale} dict={dict.dashboard} />
      <div className="min-w-0 flex-1">
        <Suspense fallback={null}>
          <DashboardGuard locale={locale}>{children}</DashboardGuard>
        </Suspense>
      </div>
    </div>
  );
}

async function DashboardGuard({
  locale,
  children,
}: {
  locale: Locale;
  children: React.ReactNode;
}) {
  const user = await getSessionUser();
  if (!user) redirect(`/${locale}/auth/login`);
  if (!isStaff(user.role)) redirect(`/${locale}/protected`);
  return <>{children}</>;
}
