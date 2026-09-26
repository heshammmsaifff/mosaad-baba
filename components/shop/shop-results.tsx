import { getCatalogProductsPaginated, type CatalogFilters } from "@/lib/catalog";
import { getProductRatings } from "@/lib/reviews";
import { ShopInfiniteGrid } from "@/components/shop/shop-infinite-grid";
import type { ProductCardData, ProductCardDict } from "@/components/product-card";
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
  const rawRating = get("rating");
  const rating = rawRating ? Number(rawRating) : undefined;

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
    rating: rating && rating >= 1 && rating <= 5 ? rating : undefined,
    page: 1,
    limit: 24,
  };

  // Fetch only Page 1 (first 24 items) on initial server-side render
  const res = await getCatalogProductsPaginated(filters);
  const ratings = await getProductRatings(res.products.map((p) => p.id));
  const view = get("view") === "list" ? "list" : "grid";

  const initialItems: ProductCardData[] = res.products.map((p) => {
    const img = p.images?.[0];
    const name = locale === "ar" ? p.name_ar : p.name_en;
    return {
      id: p.id,
      slug: p.slug,
      name,
      price: Number(p.price),
      compareAt: p.compare_at_price != null ? Number(p.compare_at_price) : null,
      image: img?.url,
      alt: (locale === "ar" ? img?.alt_ar : img?.alt_en) ?? name,
      href: `/${locale}/product/${p.slug}`,
      rating: ratings[p.id],
      bestSeller: p.is_best_seller ?? false,
    };
  });

  // Re-mount cleanly whenever filter criteria change
  const filtersKey = `${filters.category ?? ""}-${filters.subcategory ?? ""}-${filters.search ?? ""}-${filters.minPrice ?? ""}-${filters.maxPrice ?? ""}-${filters.sort ?? ""}-${filters.rating ?? ""}`;

  return (
    <ShopInfiniteGrid
      key={filtersKey}
      initialItems={initialItems}
      initialHasMore={res.hasMore}
      filters={filters}
      locale={locale}
      productDict={productDict}
      layout={view}
      emptyText={emptyText}
    />
  );
}
