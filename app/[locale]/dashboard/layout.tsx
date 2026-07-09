import { redirect } from "next/navigation";
import { Suspense } from "react";
import { getSessionUser, canAccessDashboard } from "@/lib/auth";
import { getDictionary } from "@/i18n/dictionaries";
import { toLocale, type Locale } from "@/i18n/config";
import { DashboardSidebar } from "@/components/dashboard/dashboard-sidebar";
import type { Dictionary } from "@/i18n/dictionaries";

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
  params: Promise<{ locale: string }>;
}) {
  const locale = toLocale((await params).locale);
  const dict = await getDictionary(locale);

  return (
    <Suspense fallback={null}>
      <DashboardShell locale={locale} dict={dict}>
        {children}
      </DashboardShell>
    </Suspense>
  );
}

async function DashboardShell({
  locale,
  dict,
  children,
}: {
  locale: Locale;
  dict: Dictionary;
  children: React.ReactNode;
}) {
  const user = await getSessionUser();
  if (!user) redirect(`/${locale}/auth/login`);
  if (!canAccessDashboard(user)) redirect(`/${locale}/protected`);

  return (
    <div className="flex min-h-screen w-full flex-col bg-brand-bg md:flex-row">
      <DashboardSidebar locale={locale} dict={dict.dashboard} role={user.role} />
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}
