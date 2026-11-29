import { Suspense } from "react";
import { SiteNav } from "@/components/site-nav";
import { SiteFooter } from "@/components/site-footer";
import { CheckoutForm } from "@/components/checkout-form";
import { EnvVarWarning } from "@/components/env-var-warning";
import { AuthButton } from "@/components/auth-button";
import { getDictionary } from "@/i18n/dictionaries";
import { hasEnvVars } from "@/lib/utils";
import { toLocale } from "@/i18n/config";
import { getSessionUser } from "@/lib/auth";
import { paymentsActive } from "@/lib/kashier";
import { toMarket } from "@/lib/market";

export const dynamic = "force-dynamic";

export default async function CheckoutPage({
  params,
}: {
  params: Promise<{ market: string; locale: string }>;
}) {
  const locale = toLocale((await params).locale);
  const market = toMarket((await params).market);
  const dict = await getDictionary(locale, market);
  const other = locale === "ar" ? "en" : "ar";

  const user = await getSessionUser();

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

      <div className="mx-auto w-full max-w-6xl px-5 py-16 flex-grow">
        <div className="mb-10">
          <h1 className="font-arabic text-4xl font-bold text-brand-text">
            {dict.checkout.title}
          </h1>
          <p className="mt-2 text-brand-text/60 text-sm">
            {dict.checkout.subtitle}
          </p>
        </div>

        <CheckoutForm
          locale={locale}
          dict={dict.checkout}
          paymentsEnabled={paymentsActive()}
          initialUser={{
            fullName: user?.fullName || "",
            phone: user?.phone || "",
            email: user?.email || "",
            city: user?.city || "",
          }}
        />
      </div>

      <SiteFooter locale={locale} dict={dict} />
    </main>
  );
}
