import { Suspense } from "react";
import Link from "@/components/market/market-link";
import { Lock, Store, Building2, LogIn, ArrowRight, ShieldCheck } from "lucide-react";
import { SiteNav } from "@/components/site-nav";
import { SiteFooter } from "@/components/site-footer";
import { EnvVarWarning } from "@/components/env-var-warning";
import { AuthButton } from "@/components/auth-button";
import { ImportersDirectory } from "@/components/importers/importers-directory";
import { getSessionUser } from "@/lib/auth";
import { getActiveImportersCached } from "@/lib/cached";
import { getDictionary } from "@/i18n/dictionaries";
import { hasEnvVars } from "@/lib/utils";
import { toLocale } from "@/i18n/config";
import { localeAlternates } from "@/lib/seo";
import type { Metadata } from "next";
import { toMarket } from "@/lib/market";

export const revalidate = 2592000; // 30d fallback; content refreshes on-demand via cache tags

export async function generateMetadata({
  params,
}: {
  params: Promise<{ market: string; locale: string }>;
}): Promise<Metadata> {
  const locale = toLocale((await params).locale);
  const market = toMarket((await params).market);
  const dict = await getDictionary(locale, market);
  const isAr = locale === "ar";

  return {
    title: isAr ? "دليل المستوردين المعتمدين" : "Authorized Importers Directory",
    description: isAr
      ? "قسم خاص بالتجار والشركاء لعرض وتصفح المستوردين المعتمدين وتفاصيل منتجاتهم وقنوات التواصل المباشر."
      : "Exclusive portal for merchants and partners to discover verified importers, product catalogs, and direct contacts.",
    alternates: localeAlternates("/importers", locale, market),
  };
}

export default async function ImportersPage({
  params,
}: {
  params: Promise<{ market: string; locale: string }>;
}) {
  const locale = toLocale((await params).locale);
  const market = toMarket((await params).market);
  const [dict, user, importers] = await Promise.all([
    getDictionary(locale, market),
    getSessionUser(),
    getActiveImportersCached(),
  ]);

  const other = locale === "ar" ? "en" : "ar";
  const isAr = locale === "ar";
  const isAuthorized =
    user?.role === "admin" || user?.role === "employee" || user?.role === "seller";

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

      <div className="mx-auto w-full max-w-6xl px-5 py-12 flex-grow">
        {/* If Not Authorized: Show Traders-Only Gateway */}
        {!isAuthorized ? (
          <div className="mx-auto max-w-2xl text-center my-12 rounded-sharp border border-brand-secondary/20 bg-white p-8 sm:p-12 shadow-sm">
            <div className="mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-full bg-brand-primary/10 text-brand-primary">
              <Lock size={36} />
            </div>

            <span className="inline-flex items-center gap-1.5 rounded-sharp bg-brand-secondary/10 px-3 py-1 text-xs font-bold text-brand-secondary mb-3">
              <ShieldCheck size={14} className="text-brand-primary" />
              {isAr ? "قسم خاص بالتجار والبائعين فقط" : "Exclusively for Merchants & Sellers"}
            </span>

            <h1 className="font-arabic text-3xl font-bold text-brand-text sm:text-4xl mb-4">
              {isAr ? "دليل المستوردين المعتمدين" : "Importers Directory"}
            </h1>

            <p className="text-sm text-brand-text/70 leading-relaxed max-w-lg mx-auto mb-8">
              {isAr
                ? "هذا القسم مخصص للتجار والبائعين المعتمدين على منصة مسعد بابا للتواصل المباشر مع كبار المستوردين والشركات. يرجى تسجيل الدخول بحساب بائع أو التقدم بطلب انضمام."
                : "This directory is strictly reserved for verified merchants and sellers on Mosaad Baba. Please sign in with a seller account or register as a merchant."}
            </p>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
              {!user ? (
                <>
                  <Link
                    href={`/${locale}/auth/login?next=/${locale}/importers`}
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-sharp bg-brand-primary px-7 py-3 font-semibold text-brand-bg transition-colors hover:bg-brand-primary/90"
                  >
                    <LogIn size={18} />
                    <span>{isAr ? "تسجيل الدخول" : "Sign In"}</span>
                  </Link>
                  <Link
                    href={`/${locale}/auth/seller-sign-up`}
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-sharp border border-brand-secondary px-7 py-3 font-semibold text-brand-secondary transition-colors hover:bg-brand-secondary hover:text-brand-bg"
                  >
                    <Store size={18} />
                    <span>{isAr ? "التسجيل كتاجر / بائع" : "Register as Seller"}</span>
                  </Link>
                </>
              ) : (
                <div className="flex flex-col items-center gap-4">
                  <p className="text-xs text-amber-600 bg-amber-50 border border-amber-200 px-4 py-2 rounded-sharp">
                    {isAr
                      ? "حسابك الحالي مسجل كمستخدم عادي. للوصول لقسم المستوردين، يجب أن يكون الحساب معتمداً كبائع أو تاجر."
                      : "Your current account is registered as a customer. To access the importers directory, your account must be an approved seller."}
                  </p>
                  <Link
                    href={`/${locale}/auth/seller-sign-up`}
                    className="inline-flex items-center gap-2 rounded-sharp bg-brand-primary px-7 py-3 font-semibold text-brand-bg transition-colors hover:bg-brand-primary/90"
                  >
                    <Store size={18} />
                    <span>{isAr ? "طلب ترقية الحساب لبائع" : "Apply for Seller Account"}</span>
                  </Link>
                </div>
              )}
            </div>
          </div>
        ) : (
          /* Authorized View: Importers Directory */
          <div>
            {/* Header */}
            <div className="mb-10 text-center sm:text-start flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 border-b border-brand-secondary/15 pb-8">
              <div>
                <div className="inline-flex items-center gap-1.5 rounded-sharp bg-brand-secondary/10 px-3 py-1 text-xs font-bold text-brand-secondary mb-3">
                  <Building2 size={14} className="text-brand-primary" />
                  {isAr ? "بوابة الشركاء والتجار المعتمدين" : "Verified Traders & Partners Portal"}
                </div>
                <h1 className="font-arabic text-3xl font-bold text-brand-text sm:text-4xl">
                  {isAr ? "دليل المستوردين والشركات" : "Authorized Importers Directory"}
                </h1>
                <p className="mt-2 text-sm text-brand-text/65 max-w-2xl">
                  {isAr
                    ? "تصفح كبار المستوردين والشركات المعتمدة، وتعرف على تخصصاتهم الاستيرادية وتواصل معهم مباشرة لتوفير بضائعك."
                    : "Discover verified importers and trading companies, explore their imported product specialties, and connect directly."}
                </p>
              </div>

              {(user?.role === "admin" || user?.role === "employee") && (
                <Link
                  href={`/${locale}/dashboard/importers`}
                  className="inline-flex items-center justify-center gap-1.5 rounded-sharp bg-brand-secondary px-5 py-2.5 text-xs font-semibold text-brand-bg transition-colors hover:bg-brand-primary shrink-0"
                >
                  <span>{isAr ? "إدارة المستوردين (لوحة التحكم)" : "Manage Importers (Dashboard)"}</span>
                  <ArrowRight size={14} className={isAr ? "rotate-180" : ""} />
                </Link>
              )}
            </div>

            {/* Importers Directory Component */}
            <ImportersDirectory locale={locale} importers={importers} dict={dict} />
          </div>
        )}
      </div>

      <SiteFooter locale={locale} dict={dict} />
    </main>
  );
}
