import { getCatalogProductsPaginated, type CatalogFilters } from "@/lib/catalog";
import { getProductRatings } from "@/lib/reviews";
import { ShopInfiniteGrid } from "@/components/shop/shop-infinite-grid";
import type { ProductCardData, ProductCardDict } from "@/components/product-card";
import { toProductCardData } from "@/lib/product-card";
import type { Locale } from "@/i18n/config";
import type { Market } from "@/lib/market";

type SearchParams = { [key: string]: string | string[] | undefined };

export async function ShopResults({
  locale,
  market,
  productDict,
  emptyText,
  searchParams,
}: {
  locale: Locale;
  market: Market;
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
    market,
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
    b2g1: get("offer") === "b2g1" || undefined,
    page: 1,
    limit: 24,
  };

  // Fetch only Page 1 (first 24 items) on initial server-side render
  const res = await getCatalogProductsPaginated(filters);
  const ratings = await getProductRatings(res.products.map((p) => p.id));
  const view = get("view") === "list" ? "list" : "grid";

  const initialItems: ProductCardData[] = res.products.map((p) =>
    toProductCardData(p, locale, ratings[p.id])
  );

  // Re-mount cleanly whenever filter criteria change
  const filtersKey = `${filters.category ?? ""}-${filters.subcategory ?? ""}-${filters.search ?? ""}-${filters.minPrice ?? ""}-${filters.maxPrice ?? ""}-${filters.sort ?? ""}-${filters.rating ?? ""}-${filters.b2g1 ?? ""}`;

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
