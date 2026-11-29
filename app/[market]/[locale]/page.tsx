import { EnvVarWarning } from "@/components/env-var-warning";
import { AuthButton } from "@/components/auth-button";
import { Hero } from "@/components/hero";
import { TrustBar } from "@/components/trust-bar";
import { CategoryGrid } from "@/components/category-grid";
import { BestSellers } from "@/components/best-sellers";
import { FeaturedProducts } from "@/components/featured-products";
import { NewArrivals } from "@/components/new-arrivals";
import { B2G1Offers } from "@/components/b2g1-offers";
import { Testimonials } from "@/components/testimonials";
import { BrandStory } from "@/components/brand-story";
import { FinalCta } from "@/components/final-cta";
import { PromoBanner } from "@/components/promo-banner";
import { DonateBand } from "@/components/donation/donate-band";
import { SiteNav } from "@/components/site-nav";
import { SiteFooter } from "@/components/site-footer";
import { hasEnvVars } from "@/lib/utils";
import { getDictionary } from "@/i18n/dictionaries";
import { toLocale } from "@/i18n/config";
import { localeAlternates } from "@/lib/seo";
import { getActiveHeroSlidesCached } from "@/lib/cached";
import { HomeSectionSkeleton } from "@/components/skeletons";
import { Suspense } from "react";
import type { Metadata } from "next";
import { toMarket } from "@/lib/market";

export const revalidate = 2592000; // 30d fallback; on-demand revalidated via hero/catalog cache tags

export async function generateMetadata({
  params,
}: {
  params: Promise<{ market: string; locale: string }>;
}): Promise<Metadata> {
  const locale = toLocale((await params).locale);
  const market = toMarket((await params).market);
  return { alternates: localeAlternates("", locale, market) };
}

export default async function Home({
  params,
}: {
  params: Promise<{ market: string; locale: string }>;
}) {
  const locale = toLocale((await params).locale);
  const market = toMarket((await params).market);
  const dict = await getDictionary(locale, market);
  const other = locale === "ar" ? "en" : "ar";
  const heroSlides = await getActiveHeroSlidesCached(market);

  const authSlot = !hasEnvVars ? (
    <EnvVarWarning />
  ) : (
    <Suspense>
      <AuthButton locale={locale} dict={dict.auth} />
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
        <Hero dict={dict.hero} locale={locale} initialSlides={heroSlides} />

        <Suspense fallback={null}>
          <PromoBanner locale={locale} market={market} ctaLabel={dict.home.promoCta} />
        </Suspense>

        <TrustBar dict={dict.home.trust} />

        <Suspense fallback={<HomeSectionSkeleton count={4} />}>
          <CategoryGrid
            locale={locale}
            market={market}
            title={dict.home.categoriesTitle}
            sub={dict.home.categoriesSub}
            viewAllLabel={dict.home.shopAllCategories}
          />
        </Suspense>

        <Suspense fallback={null}>
          <B2G1Offers locale={locale} market={market} productDict={dict.product} />
        </Suspense>

        {/* Best sellers sit between the category shelf and the featured shelf. */}
        <Suspense fallback={<HomeSectionSkeleton count={5} />}>
          <BestSellers
            locale={locale}
            market={market}
            title={dict.home.bestSellersTitle}
            sub={dict.home.bestSellersSub}
            productDict={dict.product}
          />
        </Suspense>

        <Suspense fallback={<HomeSectionSkeleton count={8} />}>
          <FeaturedProducts
            locale={locale}
            market={market}
            title={dict.home.featuredTitle}
            sub={dict.home.featuredSub}
            viewAllLabel={dict.home.viewAllProducts}
            productDict={dict.product}
          />
        </Suspense>

        <Suspense fallback={<HomeSectionSkeleton count={4} />}>
          <NewArrivals
            locale={locale}
            market={market}
            title={dict.home.newArrivalsTitle}
            sub={dict.home.newArrivalsSub}
            viewAllLabel={dict.home.viewAllProducts}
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

        <BrandStory dict={dict.home} locale={locale} />

        <DonateBand locale={locale} dict={dict.donation.home} />

        <FinalCta
          locale={locale}
          dict={{
            kicker: dict.home.finalCtaKicker,
            title: dict.home.finalCtaTitle,
            body: dict.home.finalCtaBody,
            button: dict.home.finalCtaButton,
            secondary: dict.home.finalCtaSecondary,
          }}
        />
      </div>

      <SiteFooter locale={locale} dict={dict} />
    </main>
  );
}
