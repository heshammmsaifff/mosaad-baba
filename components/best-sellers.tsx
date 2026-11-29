import { Flame } from "lucide-react";
import { getBestSellersCached, getProductRatingsCached } from "@/lib/cached";
import { MAX_BEST_SELLERS } from "@/lib/featured";
import { ProductCard, type ProductCardDict } from "@/components/product-card";
import { toProductCardData } from "@/lib/product-card";
import { SectionHeading } from "@/components/section-heading";
import type { Locale } from "@/i18n/config";
import type { Market } from "@/lib/market";

/**
 * Staff-curated "best sellers" shelf. The flag is set by hand in the dashboard
 * (capped at MAX_BEST_SELLERS) rather than derived from order volume, so the
 * team controls exactly what shows here.
 *
 * Renders nothing until someone flags a product, so the home page does not grow
 * an empty section.
 */
export async function BestSellers({
  locale,
  market,
  title,
  sub,
  productDict,
}: {
  locale: Locale;
  market: Market;
  title: string;
  sub: string;
  productDict: ProductCardDict;
}) {
  const products = await getBestSellersCached(market, MAX_BEST_SELLERS);
  if (!products.length) return null;
  const ratings = await getProductRatingsCached(products.map((p) => p.id));

  return (
    <section className="w-full bg-brand-secondary/5 py-16">
      <div className="mx-auto w-full max-w-6xl px-5">
        <div className="flex items-center gap-2">
          <Flame className="shrink-0 text-brand-primary" size={24} />
          <SectionHeading title={title} sub={sub} />
        </div>

        <div className="mt-8 grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-5">
          {products.map((p) => (
            <ProductCard
              key={p.id}
              dict={productDict}
              product={toProductCardData({ ...p, is_best_seller: true }, locale, ratings[p.id])}
            />
          ))}
        </div>
      </div>
    </section>
  );
}
