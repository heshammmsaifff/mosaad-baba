import type { Metadata } from "next";
import { SellerSignUpForm } from "@/components/seller-sign-up-form";
import { getDictionary } from "@/i18n/dictionaries";
import { toLocale } from "@/i18n/config";
import { localeAlternates } from "@/lib/seo";
import { toMarket } from "@/lib/market";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ market: string; locale: string }>;
}): Promise<Metadata> {
  const locale = toLocale((await params).locale);
  const market = toMarket((await params).market);
  const dict = await getDictionary(locale, market);
  return {
    title: dict.auth.sellerSignUp.title,
    description: dict.auth.sellerSignUp.subtitle,
    alternates: localeAlternates("/auth/seller-sign-up", locale, market),
  };
}

export default async function SellerSignUpPage({
  params,
}: {
  params: Promise<{ market: string; locale: string }>;
}) {
  const locale = toLocale((await params).locale);
  const market = toMarket((await params).market);
  const dict = await getDictionary(locale, market);

  return (
    <div className="w-full max-w-sm">
      <SellerSignUpForm locale={locale} dict={dict.auth.sellerSignUp} />
    </div>
  );
}
