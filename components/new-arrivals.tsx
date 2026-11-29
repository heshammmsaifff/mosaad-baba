import Link from "@/components/market/market-link";
import { ArrowLeft, Sparkles } from "lucide-react";
import { getNewArrivalsCached, getProductRatingsCached } from "@/lib/cached";
import { ProductCard, type ProductCardDict } from "@/components/product-card";
import { toProductCardData } from "@/lib/product-card";
import type { Locale } from "@/i18n/config";
import type { Market } from "@/lib/market";

/** "New arrivals" — the 4 most recently added active products. */
export async function NewArrivals({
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
  const products = await getNewArrivalsCached(market, 4);
  if (!products.length) return null;
  const ratings = await getProductRatingsCached(products.map((p) => p.id));

  return (
    <section className="w-full border-y border-brand-secondary/15 bg-white">
      <div className="mx-auto w-full max-w-6xl px-5 py-16">
        <div className="flex items-end justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <Sparkles size={15} className="text-brand-primary" />
              <span className="font-mono text-xs uppercase tracking-[0.2em] text-brand-secondary">
                {sub}
              </span>
            </div>
            <h2 className="mt-2 font-arabic text-3xl font-bold text-brand-text sm:text-4xl">
              {title}
            </h2>
          </div>
          <Link
            href={`/${locale}/shop?sort=newest`}
            className="hidden shrink-0 items-center gap-1.5 whitespace-nowrap text-sm font-medium text-brand-secondary transition-colors hover:text-brand-primary sm:inline-flex"
          >
            {viewAllLabel}
            <ArrowLeft size={15} className="ltr:rotate-180" />
          </Link>
        </div>

        <div className="mt-8 grid grid-cols-2 gap-4 md:grid-cols-4">
          {products.map((p) => (
            <ProductCard
              key={p.id}
              dict={productDict}
              product={toProductCardData(p, locale, ratings[p.id])}
            />
          ))}
        </div>
      </div>
    </section>
  );
}
