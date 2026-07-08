import { EnvVarWarning } from "@/components/env-var-warning";
import { AuthButton } from "@/components/auth-button";
import { Hero } from "@/components/hero";
import { TrustBar } from "@/components/trust-bar";
import { CategoryGrid } from "@/components/category-grid";
import { FeaturedProducts } from "@/components/featured-products";
import { Testimonials } from "@/components/testimonials";
import { BrandStory } from "@/components/brand-story";
import { SiteNav } from "@/components/site-nav";
import { SiteFooter } from "@/components/site-footer";
import { hasEnvVars } from "@/lib/utils";
import { getDictionary } from "@/i18n/dictionaries";
import { toLocale } from "@/i18n/config";
import { localeAlternates } from "@/lib/seo";
import { HomeSectionSkeleton } from "@/components/skeletons";
import { Suspense } from "react";
import type { Metadata } from "next";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const locale = toLocale((await params).locale);
  return { alternates: localeAlternates("", locale) };
}

export default async function Home({
  params,
}: {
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
    <main className="flex min-h-screen w-full flex-col items-center bg-brand-bg">
      <SiteNav
        locale={locale}
        other={other}
        authSlot={authSlot}
        dict={dict}
      />

      <div className="flex w-full flex-col">
        <Hero dict={dict.hero} />

        <TrustBar dict={dict.home.trust} />

        <Suspense fallback={<HomeSectionSkeleton count={4} />}>
          <CategoryGrid
            locale={locale}
            title={dict.home.categoriesTitle}
            sub={dict.home.categoriesSub}
          />
        </Suspense>

        <Suspense fallback={<HomeSectionSkeleton count={8} />}>
          <FeaturedProducts
            locale={locale}
            title={dict.home.featuredTitle}
            sub={dict.home.featuredSub}
            productDict={dict.product}
          />
        </Suspense>

        <Suspense fallback={null}>
          <Testimonials
            locale={locale}
            title={dict.home.testimonialsTitle}
            sub={dict.home.testimonialsSub}
          />
        </Suspense>

        <BrandStory dict={dict.home} />
      </div>

      <SiteFooter locale={locale} dict={dict} />
    </main>
  );
}
