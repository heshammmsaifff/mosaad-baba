import Link from "next/link";
import { ArrowLeft, Sparkles } from "lucide-react";
import { getNewArrivalsCached, getProductRatingsCached } from "@/lib/cached";
import { ProductCard, type ProductCardDict } from "@/components/product-card";
import type { Locale } from "@/i18n/config";

/** "New arrivals" — the 4 most recently added active products. */
export async function NewArrivals({
  locale,
  title,
  sub,
  viewAllLabel,
  productDict,
}: {
  locale: Locale;
  title: string;
  sub: string;
  viewAllLabel: string;
  productDict: ProductCardDict;
}) {
  const products = await getNewArrivalsCached(4);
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
          {products.map((p) => {
            const img = p.images?.[0];
            const name = locale === "ar" ? p.name_ar : p.name_en;
            return (
              <ProductCard
                key={p.id}
                dict={productDict}
                product={{
                  id: p.id,
                  slug: p.slug,
                  name,
                  price: Number(p.price),
                  compareAt:
                    p.compare_at_price != null ? Number(p.compare_at_price) : null,
                  image: img?.url,
                  alt: (locale === "ar" ? img?.alt_ar : img?.alt_en) ?? name,
                  href: `/${locale}/product/${p.slug}`,
                  rating: ratings[p.id],
                bestSeller: p.is_best_seller ?? false,
                }}
              />
            );
          })}
        </div>
      </div>
    </section>
  );
}
