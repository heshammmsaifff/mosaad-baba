import { Suspense } from "react";
import { SiteNav } from "@/components/site-nav";
import { SiteFooter } from "@/components/site-footer";
import { OrderTracker } from "@/components/order-tracker";
import { EnvVarWarning } from "@/components/env-var-warning";
import { AuthButton } from "@/components/auth-button";
import { getDictionary } from "@/i18n/dictionaries";
import { hasEnvVars } from "@/lib/utils";
import { toLocale } from "@/i18n/config";
import { localeAlternates } from "@/lib/seo";
import { toMarket } from "@/lib/market";

export const revalidate = 2592000; // 30d fallback; content refreshes on-demand via cache tags

export async function generateMetadata({
  params,
}: {
  params: Promise<{ market: string; locale: string }>;
}) {
  const locale = toLocale((await params).locale);
  const market = toMarket((await params).market);
  const dict = await getDictionary(locale, market);
  return {
    title: dict.track.title,
    description: dict.track.subtitle,
    alternates: localeAlternates("/track", locale, market),
  };
}

export default async function TrackPage({
  params,
}: {
  params: Promise<{ market: string; locale: string }>;
}) {
  const locale = toLocale((await params).locale);
  const market = toMarket((await params).market);
  const dict = await getDictionary(locale, market);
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

      <div className="mx-auto w-full max-w-3xl flex-grow px-5 py-16">
        <div className="mb-8">
          <h1 className="font-arabic text-4xl font-bold text-brand-text">
            {dict.track.title}
          </h1>
          <p className="mt-2 text-sm text-brand-text/60">{dict.track.subtitle}</p>
        </div>

        <OrderTracker
          locale={locale}
          dict={dict.track}
          currency={dict.product.currency}
        />
      </div>

      <SiteFooter locale={locale} dict={dict} />
    </main>
  );
}
