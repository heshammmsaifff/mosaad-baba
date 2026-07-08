import { getCatalogProducts, type CatalogFilters } from "@/lib/catalog";
import { getProductRatings } from "@/lib/reviews";
import { ProductCard, type ProductCardDict } from "@/components/product-card";
import type { Locale } from "@/i18n/config";

type SearchParams = { [key: string]: string | string[] | undefined };

export async function ShopResults({
  locale,
  productDict,
  emptyText,
  searchParams,
}: {
  locale: Locale;
  productDict: ProductCardDict;
  emptyText: string;
  searchParams: Promise<SearchParams>;
}) {
  const sp = await searchParams;
  const get = (k: string) => {
    const v = sp[k];
    return Array.isArray(v) ? v[0] : v;
  };

  const sortParam = get("sort");
  const filters: CatalogFilters = {
    category: get("category") || undefined,
    subcategory: get("subcategory") || undefined,
    minPrice: get("min") ? Number(get("min")) : undefined,
    maxPrice: get("max") ? Number(get("max")) : undefined,
    sort:
      sortParam === "price_asc" || sortParam === "price_desc"
        ? sortParam
        : "newest",
    search: get("search") || undefined,
  };

  let products = await getCatalogProducts(filters);
  const ratings = await getProductRatings(products.map((p) => p.id));
  const view = get("view") === "list" ? "list" : "grid";

  // Minimum-rating filter (e.g. rating=4 → 4 stars & up).
  const minRating = get("rating") ? Number(get("rating")) : undefined;
  if (minRating && minRating >= 1 && minRating <= 5) {
    products = products.filter((p) => (ratings[p.id]?.avg ?? 0) >= minRating);
  }

  if (products.length === 0) {
    return <p className="py-16 text-center text-brand-text/60">{emptyText}</p>;
  }

  const cards = products.map((p) => {
    const img = p.images?.[0];
    const name = locale === "ar" ? p.name_ar : p.name_en;
    return (
      <ProductCard
        key={p.id}
        dict={productDict}
        layout={view}
        product={{
          id: p.id,
          slug: p.slug,
          name,
          price: Number(p.price),
          compareAt: p.compare_at_price != null ? Number(p.compare_at_price) : null,
          image: img?.url,
          alt: (locale === "ar" ? img?.alt_ar : img?.alt_en) ?? name,
          href: `/${locale}/product/${p.slug}`,
          rating: ratings[p.id],
        }}
      />
    );
  });

  return view === "list" ? (
    <div className="flex flex-col gap-4">{cards}</div>
  ) : (
    <div className="grid grid-cols-2 gap-4 md:grid-cols-3">{cards}</div>
  );
}
