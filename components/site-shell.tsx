import { Suspense } from "react";
import { SiteNav } from "@/components/site-nav";
import { SiteFooter } from "@/components/site-footer";
import { EnvVarWarning } from "@/components/env-var-warning";
import { AuthButton } from "@/components/auth-button";
import { hasEnvVars } from "@/lib/utils";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/dictionaries";

/** Standard page frame: nav + footer around the page content. */
export function SiteShell({
  locale,
  dict,
  children,
}: {
  locale: Locale;
  dict: Dictionary;
  children: React.ReactNode;
}) {
  const other = locale === "ar" ? "en" : "ar";
  const authSlot = !hasEnvVars ? (
    <EnvVarWarning />
  ) : (
    <Suspense>
      <AuthButton locale={locale} dict={dict.auth} />
    </Suspense>
  );

  return (
    <main className="flex min-h-screen w-full flex-col bg-brand-bg text-brand-text">
      <SiteNav locale={locale} other={other} authSlot={authSlot} dict={dict} />
      {children}
      <SiteFooter locale={locale} dict={dict} />
    </main>
  );
}
