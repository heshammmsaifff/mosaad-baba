import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { Flame, Gift } from "lucide-react";
import { getProductBySlug, getRelatedProducts } from "@/lib/catalog";
import { localeAlternates, siteUrl } from "@/lib/seo";
import { MARKET_INFO, toMarket, type Market } from "@/lib/market";
import { ProductGallery } from "@/components/product/product-gallery";
import { ProductBuyBox } from "@/components/product/product-buy-box";
import { ProductTabs } from "@/components/product/product-tabs";
import { ProductReviews } from "@/components/product/product-reviews";
import { StarRating } from "@/components/star-rating";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { WishlistButton } from "@/components/wishlist/wishlist-button";
import { RecentlyViewed, RecentlyViewedTracker } from "@/components/recently-viewed";
import { getProductRatings } from "@/lib/reviews";
import { ProductCard } from "@/components/product-card";
import { toProductCardData } from "@/lib/product-card";
import { B2G1Visual } from "@/components/product/b2g1-visual";
import { SectionHeading } from "@/components/section-heading";
import { SiteNav } from "@/components/site-nav";
import { SiteFooter } from "@/components/site-footer";
import { EnvVarWarning } from "@/components/env-var-warning";
import { AuthButton } from "@/components/auth-button";
import { getDictionary } from "@/i18n/dictionaries";
import { hasEnvVars } from "@/lib/utils";
import { toLocale, locales } from "@/i18n/config";
import { createAnonClient } from "@/lib/supabase/anon";

export const dynamicParams = true;
/**
 * Fallback window only (30 days). Saving or deleting a product revalidates both
 * locale paths for its slug directly (see saveProduct/deleteProduct), and the
 * catalog cache tag refreshes the underlying data, so nothing here waits on the
 * timer. A 24h window meant ~2,000 product pages regenerating every single day
 * for no reason, which is what blew through the Vercel ISR write quota.
 */
export const revalidate = 2592000;

const SLUG_REGEX = /^[a-z0-9\u0600-\u06FF\-_.]+$/i;
function isValidSlug(slug: string): boolean {
  if (!slug || slug.length > 150 || !SLUG_REGEX.test(slug)) return false;
  if (slug.includes("..") || /\.(php|env|git|json|xml|txt|aspx?|html?)$/i.test(slug)) return false;
  return true;
}

export async function generateStaticParams() {
  try {
    const supabase = createAnonClient();
    const { data } = await supabase
      .from("mb_products")
      .select("slug, market")
      .eq("is_active", true)
      .limit(500);

    const rows = (data ?? []).filter((p) => p.slug && isValidSlug(p.slug));
    const params: { market: string; locale: string; slug: string }[] = [];
    for (const locale of locales) {
      for (const { slug, market } of rows) {
        params.push({ market, locale, slug });
      }
    }
    return params;
  } catch {
    return [];
  }
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ market: string; locale: string; slug: string }>;
}): Promise<Metadata> {
  const { market: rawMarket, locale: rawLocale, slug } = await params;
  if (!isValidSlug(slug)) return {};
  const locale = toLocale(rawLocale);
  const market = toMarket(rawMarket);
  const product = await getProductBySlug(market, slug);
  if (!product) return {};

  const isAr = locale === "ar";
  const name = isAr ? product.name_ar : product.name_en;
  const description = (
    (isAr ? product.description_ar : product.description_en) ?? name
  ).slice(0, 160);
  const image = product.images?.[0]?.url;

  return {
    title: name,
    description,
    alternates: localeAlternates(`/product/${slug}`, locale, market),
    openGraph: {
      title: name,
      description,
      url: siteUrl(market, `/${locale}/product/${slug}`),
      images: image ? [{ url: image, width: 800, height: 800, alt: name }] : undefined,
      locale: `${locale}_${market === "sa" ? "SA" : isAr ? "EG" : "US"}`,
      type: "website",
    },
    twitter: {
      card: "summary_large_image",
      title: name,
      description,
      images: image ? [image] : undefined,
    },
  };
}

export default async function ProductPage({
  params,
}: {
  params: Promise<{ market: string; locale: string; slug: string }>;
}) {
  const { market: rawMarket, locale: rawLocale, slug } = await params;
  if (!isValidSlug(slug)) notFound();
  const locale = toLocale(rawLocale);
  const market = toMarket(rawMarket);
  const dict = await getDictionary(locale, market);
  const product = await getProductBySlug(market, slug);
  if (!product) {
    // A link to the other market's product (shared, or followed after switching
    // country): open it there. /eg/... makes the proxy remember Egypt.
    const otherMarket: Market = market === "eg" ? "sa" : "eg";
    if (await getProductBySlug(otherMarket, slug)) {
      redirect(`/${otherMarket}/${locale}/product/${slug}`);
    }
    notFound();
  }

  const [related, ratingsMap] = await Promise.all([
    getRelatedProducts(market, product.category_id, product.id, 4),
    getProductRatings([product.id]),
  ]);
  const ratingSummary = ratingsMap[product.id];
  const other = locale === "ar" ? "en" : "ar";
  const isAr = locale === "ar";

  const name = isAr ? product.name_ar : product.name_en;
  const description = isAr ? product.description_ar : product.description_en;
  const categoryName = isAr ? product.category_name_ar : product.category_name_en;
  const price = Number(product.price);
  const compareAt = product.compare_at_price != null ? Number(product.compare_at_price) : null;
  const inStock = product.stock > 0;

  const images = (product.images ?? []).map((im) => ({
    url: im.url,
    alt: (isAr ? im.alt_ar : im.alt_en) ?? name,
  }));

  const details = [
    categoryName ? { label: dict.product.category, value: categoryName } : null,
    product.sku ? { label: dict.product.sku, value: product.sku } : null,
    {
      label: dict.product.tabDetails,
      value: inStock ? dict.product.inStock : dict.product.outOfStock,
    },
  ].filter(Boolean) as { label: string; value: string }[];

  const authSlot = !hasEnvVars ? (
    <EnvVarWarning />
  ) : (
    <Suspense>
      <AuthButton locale={locale} dict={dict.auth} />
    </Suspense>
  );

  // Product structured data for search engines.
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name,
    description: description ?? undefined,
    sku: product.sku ?? undefined,
    image: images.map((im) => im.url),
    url: siteUrl(market, `/${locale}/product/${product.slug}`),
    offers: {
      "@type": "Offer",
      priceCurrency: MARKET_INFO[market].currency,
      price,
      availability: inStock
        ? "https://schema.org/InStock"
        : "https://schema.org/OutOfStock",
      url: siteUrl(market, `/${locale}/product/${product.slug}`),
    },
    ...(ratingSummary
      ? {
          aggregateRating: {
            "@type": "AggregateRating",
            ratingValue: ratingSummary.avg,
            reviewCount: ratingSummary.count,
            bestRating: 5,
            worstRating: 1,
          },
        }
      : {}),
  };

  return (
    <main className="flex min-h-screen w-full flex-col bg-brand-bg">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <SiteNav
        locale={locale}
        other={other}
        authSlot={authSlot}
        dict={dict}
      />

      <div className="mx-auto w-full max-w-6xl px-5 py-10">
        <RecentlyViewedTracker
          product={{
            id: product.id,
            slug: product.slug,
            name,
            price,
            image: images[0]?.url,
          }}
        />
        <Breadcrumbs
          items={[
            { label: dict.nav.home, href: `/${locale}` },
            { label: dict.nav.shop, href: `/${locale}/shop` },
            ...(categoryName
              ? [
                  {
                    label: categoryName,
                    href: product.category_slug
                      ? `/${locale}/shop?category=${product.category_slug}`
                      : `/${locale}/shop`,
                  },
                ]
              : []),
            { label: name },
          ]}
        />
        <div className="grid gap-10 lg:grid-cols-2">
          <ProductGallery
            images={images}
            videoUrl={product.video_url}
            alt={name}
            badge={
              product.is_b2g1 ? (
                <span className="inline-flex items-center gap-1.5 rounded-sharp bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white shadow-lg ring-1 ring-white/40">
                  <Gift size={14} className="shrink-0" />
                  {isAr ? "عرض 2 + 1 هدية" : "Buy 2 Get 1 Free Offer"}
                </span>
              ) : null
            }
          />

          <div className="flex flex-col gap-5">
            {categoryName && (
              <span className="font-mono text-xs uppercase tracking-[0.2em] text-brand-secondary">
                {categoryName}
              </span>
            )}

            {product.is_b2g1 && (
              <B2G1Visual
                image={images[0]?.url}
                name={name}
                price={price}
                currency={dict.product.currency}
                isAr={isAr}
              />
            )}

            {product.is_best_seller && (
              <span className="inline-flex w-fit items-center gap-1.5 rounded-sharp bg-brand-alert px-3 py-1 text-xs font-bold text-brand-text shadow-sm">
                <Flame size={13} className="shrink-0" />
                {dict.product.bestSeller}
              </span>
            )}

            <h1 className="font-arabic text-3xl font-bold text-brand-text sm:text-4xl">
              {name}
            </h1>

            {ratingSummary && (
              <a href="#reviews" className="w-fit">
                <StarRating
                  value={ratingSummary.avg}
                  count={ratingSummary.count}
                  size={16}
                />
              </a>
            )}

            <div className="flex items-baseline gap-3">
              <span className="text-2xl font-bold text-brand-primary">
                {price.toLocaleString()} {dict.product.currency}
              </span>
              {compareAt && compareAt > price && (
                <span className="text-lg text-brand-text/40 line-through">
                  {compareAt.toLocaleString()} {dict.product.currency}
                </span>
              )}
            </div>

            <span
              className={`w-fit rounded-sharp px-2 py-1 text-xs ${
                inStock
                  ? "bg-brand-secondary/10 text-brand-secondary"
                  : "bg-brand-text/10 text-brand-text/50"
              }`}
            >
              {inStock ? dict.product.inStock : dict.product.outOfStock}
            </span>

            <div className="mt-2 flex items-end gap-3">
              <div className="flex-1">
                <ProductBuyBox
                  product={{ id: product.id, slug: product.slug, name, price, image: images[0]?.url, is_b2g1: product.is_b2g1 }}
                  variants={product.variants}
                  inStock={inStock}
                  locale={locale}
                  dict={{
                    quantity: dict.product.quantity,
                    addToCart: dict.product.addToCart,
                    outOfStock: dict.product.outOfStock,
                  }}
                />
              </div>
              <WishlistButton
                variant="inline"
                product={{ id: product.id, slug: product.slug, name, price, image: images[0]?.url }}
              />
            </div>
          </div>
        </div>

        <div className="mt-12">
          <ProductTabs
            description={description}
            shippingText={dict.product.shippingText}
            details={details}
            dict={dict.product}
          />
        </div>

        <Suspense fallback={null}>
          <ProductReviews
            productId={product.id}
            locale={locale}
            dict={dict.reviews}
          />
        </Suspense>

        {related.length > 0 && (
          <section className="mt-16">
            <SectionHeading title={dict.product.related} />
            <div className="mt-6 grid grid-cols-2 gap-4 md:grid-cols-4">
              {related.map((r) => (
                <ProductCard
                  key={r.id}
                  dict={dict.product}
                  product={toProductCardData(r, locale)}
                />
              ))}
            </div>
          </section>
        )}

        <RecentlyViewed
          locale={locale}
          title={dict.product.recentlyViewed}
          productDict={dict.product}
          excludeId={product.id}
        />
      </div>
      <SiteFooter locale={locale} dict={dict} />
    </main>
  );
}
