import { Suspense } from "react";
import type { Metadata } from "next";
import { getActiveCategories, getAllSubCategories } from "@/lib/catalog";
import { getCategoryProductCountsCached } from "@/lib/cached";
import { createAnonClient } from "@/lib/supabase/anon";
import { localeAlternates } from "@/lib/seo";
import { ShopSidebar } from "@/components/shop/shop-sidebar";
import { ShopToolbar } from "@/components/shop/shop-toolbar";
import { ShopResults } from "@/components/shop/shop-results";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { ProductGridSkeleton } from "@/components/skeletons";
import { SiteNav } from "@/components/site-nav";
import { SiteFooter } from "@/components/site-footer";
import { EnvVarWarning } from "@/components/env-var-warning";
import { AuthButton } from "@/components/auth-button";
import { getDictionary } from "@/i18n/dictionaries";
import { hasEnvVars } from "@/lib/utils";
import { toLocale } from "@/i18n/config";
import { toMarket } from "@/lib/market";

export async function generateMetadata({
  params,
  searchParams,
}: {
  params: Promise<{ market: string; locale: string }>;
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}): Promise<Metadata> {
  const locale = toLocale((await params).locale);
  const market = toMarket((await params).market);
  const dict = await getDictionary(locale, market);
  const sp = await searchParams;
  const categorySlug = Array.isArray(sp.category) ? sp.category[0] : sp.category;

  // Category-specific title/description when browsing a category.
  if (categorySlug) {
    const supabase = createAnonClient();
    const { data: cat } = await supabase
      .from("mb_categories")
      .select("name_ar, name_en")
      .eq("slug", categorySlug)
      .maybeSingle();
    if (cat) {
      const name = locale === "ar" ? cat.name_ar : cat.name_en;
      return {
        title: `${name} | ${dict.shop.title}`,
        description: `${name} — ${dict.metadata.description}`,
        alternates: localeAlternates(`/shop?category=${categorySlug}`, locale, market),
      };
    }
  }

  return {
    title: dict.shop.title,
    description: dict.metadata.description,
    alternates: localeAlternates("/shop", locale, market),
  };
}

// Dynamic SSR to eliminate combinatorial ISR writes for search & filter permutations
export const dynamic = "force-dynamic";

export default async function ShopPage({
  params,
  searchParams,
}: {
  params: Promise<{ market: string; locale: string }>;
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const locale = toLocale((await params).locale);
  const market = toMarket((await params).market);
  const dict = await getDictionary(locale, market);
  const [categories, subcategories, counts] = await Promise.all([
    getActiveCategories(market),
    getAllSubCategories(market),
    getCategoryProductCountsCached(market),
  ]);
  const other = locale === "ar" ? "en" : "ar";

  const authSlot = !hasEnvVars ? (
    <EnvVarWarning />
  ) : (
    <Suspense>
      <AuthButton locale={locale} dict={dict.auth} />
    </Suspense>
  );

  return (
    <main className="flex min-h-screen w-full flex-col bg-brand-bg">
      <SiteNav
        locale={locale}
        other={other}
        authSlot={authSlot}
        dict={dict}
      />

      <div className="mx-auto w-full max-w-6xl px-5 py-10">
        <Breadcrumbs
          items={[
            { label: dict.nav.home, href: `/${locale}` },
            { label: dict.shop.title },
          ]}
        />
        <h1 className="mb-8 font-arabic text-3xl font-bold text-brand-text sm:text-4xl">
          {dict.shop.title}
        </h1>

        <div className="flex flex-col gap-8 lg:flex-row">
          <aside className="lg:w-60 lg:shrink-0">
            <Suspense fallback={<div className="h-64 animate-pulse rounded-sharp bg-brand-secondary/5" />}>
              <ShopSidebar
                locale={locale}
                categories={categories}
                subcategories={subcategories}
                dict={dict.shop}
                counts={counts}
              />
            </Suspense>
          </aside>

          <div className="relative min-w-0 flex-1">
            {/* Category links land here (#products). Offset so the sticky nav
                doesn't cover the toolbar; Next's hash scroll ignores scroll-margin. */}
            <span id="products" aria-hidden className="absolute -top-20" />
            <div className="mb-6">
              <Suspense fallback={null}>
                <ShopToolbar dict={dict.shop} locale={locale} />
              </Suspense>
            </div>
            <Suspense
              fallback={
                <ProductGridSkeleton count={6} cols="grid-cols-2 gap-4 md:grid-cols-3" />
              }
            >
              <ShopResults
                locale={locale}
                market={market}
                productDict={dict.product}
                emptyText={dict.shop.empty}
                searchParams={searchParams}
              />
            </Suspense>
          </div>
        </div>
      </div>
      <SiteFooter locale={locale} dict={dict} />
    </main>
  );
}
