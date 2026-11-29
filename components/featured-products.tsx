import Link from "@/components/market/market-link";
import { ArrowLeft } from "lucide-react";
import { getFeaturedProductsCached, getProductRatingsCached } from "@/lib/cached";
import { ProductCard, type ProductCardDict } from "@/components/product-card";
import { toProductCardData } from "@/lib/product-card";
import { SectionHeading } from "@/components/section-heading";
import type { Locale } from "@/i18n/config";
import type { Market } from "@/lib/market";

export async function FeaturedProducts({
  locale,
  market,
  title,
  sub,
  viewAllLabel,
  productDict,
}: {
  locale: Locale;
  market: Market;
  title: string;
  sub: string;
  viewAllLabel: string;
  productDict: ProductCardDict;
}) {
  const products = await getFeaturedProductsCached(market, 8);
  if (!products.length) return null;
  const ratings = await getProductRatingsCached(products.map((p) => p.id));

  return (
    <section id="products" className="mx-auto w-full max-w-6xl px-5 py-16">
      <div className="flex items-end justify-between gap-4">
        <SectionHeading title={title} sub={sub} />
        <Link
          href={`/${locale}/shop`}
          className="hidden shrink-0 items-center gap-1.5 whitespace-nowrap text-sm font-medium text-brand-secondary transition-colors hover:text-brand-primary sm:inline-flex"
        >
          {viewAllLabel}
          <ArrowLeft size={15} className="ltr:rotate-180" />
        </Link>
      </div>
      <div className="mt-8 grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
        {products.map((p) => (
          <ProductCard
            key={p.id}
            dict={productDict}
            product={toProductCardData(p, locale, ratings[p.id])}
          />
        ))}
      </div>

      <div className="mt-10 flex justify-center">
        <Link
          href={`/${locale}/shop`}
          className="inline-flex items-center gap-2 rounded-sharp border border-brand-secondary px-8 py-3.5 font-medium text-brand-secondary transition-colors hover:bg-brand-secondary hover:text-brand-bg"
        >
          {viewAllLabel}
          <ArrowLeft size={16} className="ltr:rotate-180" />
        </Link>
      </div>
    </section>
  );
}
