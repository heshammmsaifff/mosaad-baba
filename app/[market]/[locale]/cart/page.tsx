import { CartView } from "@/components/cart/cart-view";
import { SiteNav } from "@/components/site-nav";
import { SiteFooter } from "@/components/site-footer";
import { EnvVarWarning } from "@/components/env-var-warning";
import { AuthButton } from "@/components/auth-button";
import { getDictionary } from "@/i18n/dictionaries";
import { toLocale } from "@/i18n/config";
import { hasEnvVars } from "@/lib/utils";
import { Suspense } from "react";
import { toMarket } from "@/lib/market";

export const revalidate = 2592000; // 30d fallback; content refreshes on-demand via cache tags

export default async function CartPage({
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

      <div className="mx-auto w-full max-w-3xl px-5 py-16 flex-grow">
        <h1 className="mb-8 font-arabic text-3xl font-bold">{dict.cart.title}</h1>
        <CartView
          locale={locale}
          dict={dict.cart}
          currency={dict.product.currency}
        />
      </div>

      <SiteFooter locale={locale} dict={dict} />
    </main>
  );
}
