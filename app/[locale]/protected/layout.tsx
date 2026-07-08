import { EnvVarWarning } from "@/components/env-var-warning";
import { AuthButton } from "@/components/auth-button";
import { SiteNav } from "@/components/site-nav";
import { SiteFooter } from "@/components/site-footer";
import { hasEnvVars } from "@/lib/utils";
import { getDictionary } from "@/i18n/dictionaries";
import { toLocale } from "@/i18n/config";
import { Suspense } from "react";

export default async function ProtectedLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const locale = toLocale((await params).locale);
  const dict = await getDictionary(locale);
  const other = locale === "ar" ? "en" : "ar";

  const authSlot = !hasEnvVars ? (
    <EnvVarWarning />
  ) : (
    <Suspense>
      <AuthButton locale={locale} />
    </Suspense>
  );

  return (
    <main className="flex min-h-screen w-full flex-col bg-brand-bg text-brand-text">
      <SiteNav locale={locale} other={other} authSlot={authSlot} dict={dict} />

      <div className="mx-auto w-full max-w-6xl px-5 py-10 flex-grow">
        {children}
      </div>

      <SiteFooter locale={locale} dict={dict} />
    </main>
  );
}
