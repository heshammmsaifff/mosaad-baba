import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { getFeaturedProductsCached, getProductRatingsCached } from "@/lib/cached";
import { ProductCard, type ProductCardDict } from "@/components/product-card";
import { SectionHeading } from "@/components/section-heading";
import type { Locale } from "@/i18n/config";

export async function FeaturedProducts({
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
  const products = await getFeaturedProductsCached(8);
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
