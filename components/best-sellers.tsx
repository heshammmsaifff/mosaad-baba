import { Flame } from "lucide-react";
import { getBestSellersCached, getProductRatingsCached } from "@/lib/cached";
import { MAX_BEST_SELLERS } from "@/lib/featured";
import { ProductCard, type ProductCardDict } from "@/components/product-card";
import { SectionHeading } from "@/components/section-heading";
import type { Locale } from "@/i18n/config";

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
  title,
  sub,
  productDict,
}: {
  locale: Locale;
  title: string;
  sub: string;
  productDict: ProductCardDict;
}) {
  const products = await getBestSellersCached(MAX_BEST_SELLERS);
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
                  bestSeller: true,
                }}
              />
            );
          })}
        </div>
      </div>
    </section>
  );
}
