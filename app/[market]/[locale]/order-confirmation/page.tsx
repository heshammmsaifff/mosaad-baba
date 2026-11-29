import { Suspense } from "react";
import Link from "@/components/market/market-link";
import { CheckCircle2 } from "lucide-react";
import { SiteNav } from "@/components/site-nav";
import { SiteFooter } from "@/components/site-footer";
import { EnvVarWarning } from "@/components/env-var-warning";
import { AuthButton } from "@/components/auth-button";
import { getDictionary } from "@/i18n/dictionaries";
import { hasEnvVars } from "@/lib/utils";
import { toLocale } from "@/i18n/config";
import { toMarket } from "@/lib/market";

export default async function OrderConfirmationPage({
  params,
  searchParams,
}: {
  params: Promise<{ market: string; locale: string }>;
  searchParams: Promise<{ order?: string }>;
}) {
  const locale = toLocale((await params).locale);
  const market = toMarket((await params).market);
  const dict = await getDictionary(locale, market);
  const orderNumber = (await searchParams).order;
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

      <div className="mx-auto flex w-full max-w-lg flex-1 flex-col items-center px-5 py-20 text-center">
        <CheckCircle2 className="text-green-600" size={72} strokeWidth={1.5} />
        <h1 className="mt-6 font-arabic text-3xl font-bold text-brand-text">
          {dict.confirmation.title}
        </h1>
        <p className="mt-3 text-brand-text/70">{dict.confirmation.thanks}</p>

        {orderNumber && (
          <div className="mt-8 flex w-full flex-col items-center gap-1 rounded-sharp border border-brand-secondary/15 bg-white py-6">
            <span className="text-xs uppercase tracking-widest text-brand-text/50">
              {dict.confirmation.orderNo}
            </span>
            <span className="font-mono text-3xl font-bold text-brand-primary">
              #{orderNumber}
            </span>
          </div>
        )}

        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link
            href={`/${locale}/track`}
            className="rounded-sharp bg-brand-primary px-6 py-3 font-medium text-brand-bg transition-colors hover:bg-brand-secondary"
          >
            {dict.confirmation.track}
          </Link>
          <Link
            href={`/${locale}/shop`}
            className="rounded-sharp border border-brand-secondary px-6 py-3 font-medium text-brand-secondary transition-colors hover:bg-brand-secondary hover:text-brand-bg"
          >
            {dict.confirmation.continue}
          </Link>
        </div>
      </div>

      <SiteFooter locale={locale} dict={dict} />
    </main>
  );
}
