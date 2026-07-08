import { getFeaturedProducts } from "@/lib/catalog";
import { getProductRatings } from "@/lib/reviews";
import { ProductCard, type ProductCardDict } from "@/components/product-card";
import { SectionHeading } from "@/components/section-heading";
import type { Locale } from "@/i18n/config";

export async function FeaturedProducts({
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
  const products = await getFeaturedProducts(8);
  if (!products.length) return null;
  const ratings = await getProductRatings(products.map((p) => p.id));

  return (
    <section id="products" className="mx-auto w-full max-w-6xl px-5 py-16">
      <SectionHeading title={title} sub={sub} />
      <div className="mt-8 grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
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
              }}
            />
          );
        })}
      </div>
    </section>
  );
}
