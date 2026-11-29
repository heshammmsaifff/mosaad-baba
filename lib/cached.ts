import "server-only";
import { cache } from "react";
import { unstable_cache, revalidateTag } from "next/cache";
import { createAnonClient } from "@/lib/supabase/anon";
import type { Category, Product, HeaderRow, ProductDetail, SubCategoryRow, HeroSlideRow } from "@/lib/catalog";
import type { SocialLink } from "@/lib/social-types";
import type { FeaturedReview, RatingSummary, Review } from "@/lib/reviews";
import type { DonationMethod } from "@/lib/donation";
import type { Importer } from "@/lib/importer-types";
import { MAX_BEST_SELLERS, MAX_FEATURED_PRODUCTS } from "@/lib/featured";
import type { Market } from "@/lib/market";

/**
 * Cached, cookie-free reads for public storefront content.
 *
 * Wrapping these in unstable_cache + React.cache() keeps Supabase request volume
 * and CPU time minimal. Results are reused for up to REVALIDATE seconds and
 * invalidated instantly when an admin edits underlying data via mutation actions.
 */

export const CACHE_TAGS = {
  catalog: "mb-catalog", // products + categories + subcategories
  headers: "mb-headers", // promo banners
  hero: "mb-hero", // hero slides
  reviews: "mb-reviews", // reviews + rating aggregates
  social: "mb-social", // social links
  donations: "mb-donations", // donation channels
  importers: "mb-importers", // importers directory
} as const;

/**
 * Fallback window only. Every entry here carries a tag that the matching
 * `revalidate*Cache()` helper fires on admin mutation, so content is refreshed
 * the instant it changes. A short window on top of that just rewrites unchanged
 * data on a timer, which is what drove the Vercel ISR-write overage — keep it long.
 */
const REVALIDATE = 2592000; // 30 days

/** Call from mutation actions to refresh cached content immediately. */
export const revalidateCatalogCache = () => revalidateTag(CACHE_TAGS.catalog, {});
export const revalidateHeadersCache = () => revalidateTag(CACHE_TAGS.headers, {});
export const revalidateHeroCache = () => revalidateTag(CACHE_TAGS.hero, {});
export const revalidateReviewsCache = () => revalidateTag(CACHE_TAGS.reviews, {});
export const revalidateSocialCache = () => revalidateTag(CACHE_TAGS.social, {});
export const revalidateDonationCache = () => revalidateTag(CACHE_TAGS.donations, {});
export const revalidateImportersCache = () => revalidateTag(CACHE_TAGS.importers, {});

export const getVisibleSocialLinksCached = unstable_cache(
  async (): Promise<SocialLink[]> => {
    const supabase = createAnonClient();
    const { data } = await supabase
      .from("mb_social_links")
      .select("id, platform, value, is_visible, sort_order")
      .eq("is_visible", true)
      .order("sort_order", { ascending: true });
    return (data as SocialLink[]) ?? [];
  },
  ["mb-social-links"],
  { tags: [CACHE_TAGS.social], revalidate: REVALIDATE },
);

export const getHomeCategoriesCached = unstable_cache(
  async (market: Market): Promise<Category[]> => {
    const supabase = createAnonClient();
    const { data } = await supabase
      .from("mb_categories")
      .select("id, slug, name_ar, name_en, image_url")
      .eq("market", market)
      .eq("is_active", true)
      .eq("show_on_home", true)
      .order("sort_order", { ascending: true });
    return (data as Category[]) ?? [];
  },
  ["mb-home-categories"],
  { tags: [CACHE_TAGS.catalog], revalidate: REVALIDATE },
);

export const getActiveCategoriesCached = unstable_cache(
  async (market: Market): Promise<Category[]> => {
    const supabase = createAnonClient();
    const { data } = await supabase
      .from("mb_categories")
      .select("id, slug, name_ar, name_en, image_url")
      .eq("market", market)
      .eq("is_active", true)
      .order("sort_order", { ascending: true });
    return (data as Category[]) ?? [];
  },
  ["mb-active-categories"],
  { tags: [CACHE_TAGS.catalog], revalidate: REVALIDATE },
);

export const getAllSubCategoriesCached = unstable_cache(
  async (market: Market): Promise<SubCategoryRow[]> => {
    const supabase = createAnonClient();
    const { data } = await supabase
      .from("mb_sub_categories")
      .select("id, slug, name_ar, name_en, category_id, mb_categories(name_ar, name_en)")
      .eq("market", market)
      .order("created_at", { ascending: false });

    if (!data) return [];
    return (data as any[]).map((row) => ({
      id: row.id,
      slug: row.slug,
      name_ar: row.name_ar,
      name_en: row.name_en,
      category_id: row.category_id,
      category_name_ar: row.mb_categories?.name_ar ?? null,
      category_name_en: row.mb_categories?.name_en ?? null,
    }));
  },
  ["mb-all-subcategories"],
  { tags: [CACHE_TAGS.catalog], revalidate: REVALIDATE },
);

/**
 * PostgREST caps a single response at 1000 rows, so any "fetch them all" query
 * silently truncates once the catalog passes that size. Page through instead.
 */
const PAGE_SIZE = 1000;

async function selectAllActiveProducts<T>(market: Market, columns: string): Promise<T[]> {
  const supabase = createAnonClient();
  const rows: T[] = [];
  for (let from = 0; ; from += PAGE_SIZE) {
    const { data, error } = await supabase
      .from("mb_products")
      .select(columns)
      .eq("market", market)
      .eq("is_active", true)
      .range(from, from + PAGE_SIZE - 1);
    if (error || !data || data.length === 0) break;
    rows.push(...(data as T[]));
    if (data.length < PAGE_SIZE) break;
  }
  return rows;
}

const PRODUCT_CARD_COLS =
  "id, slug, name_ar, name_en, price, compare_at_price, currency, images, is_best_seller, is_b2g1, variants, stock";

export const getFeaturedProductsCached = unstable_cache(
  async (market: Market, limit = MAX_FEATURED_PRODUCTS): Promise<Product[]> => {
    const supabase = createAnonClient();
    const { data } = await supabase
      .from("mb_products")
      .select(PRODUCT_CARD_COLS)
      .eq("market", market)
      .eq("is_active", true)
      .eq("is_featured", true)
      // home_sort is 0 on every product, so without a tie-break Postgres could
      // return a different set each time the cache refreshed.
      .order("home_sort", { ascending: true })
      .order("created_at", { ascending: false })
      .order("id", { ascending: false })
      .limit(limit);
    return (data as Product[]) ?? [];
  },
  ["mb-featured-products"],
  { tags: [CACHE_TAGS.catalog], revalidate: REVALIDATE },
);

export const getBestSellersCached = unstable_cache(
  async (market: Market, limit = MAX_BEST_SELLERS): Promise<Product[]> => {
    const supabase = createAnonClient();
    const { data } = await supabase
      .from("mb_products")
      .select(PRODUCT_CARD_COLS)
      .eq("market", market)
      .eq("is_active", true)
      .eq("is_best_seller", true)
      // Same tie-break as the featured shelf: home_sort is 0 everywhere.
      .order("home_sort", { ascending: true })
      .order("created_at", { ascending: false })
      .order("id", { ascending: false })
      .limit(limit);
    return (data as Product[]) ?? [];
  },
  ["mb-best-sellers"],
  { tags: [CACHE_TAGS.catalog], revalidate: REVALIDATE },
);

export const getNewArrivalsCached = unstable_cache(
  async (market: Market, limit = 4): Promise<Product[]> => {
    const supabase = createAnonClient();
    const { data } = await supabase
      .from("mb_products")
      .select(PRODUCT_CARD_COLS)
      .eq("market", market)
      .eq("is_active", true)
      .order("created_at", { ascending: false })
      .limit(limit);
    return (data as Product[]) ?? [];
  },
  ["mb-new-arrivals"],
  { tags: [CACHE_TAGS.catalog], revalidate: REVALIDATE },
);

export const getB2G1ProductsCached = unstable_cache(
  async (market: Market, limit = 4): Promise<Product[]> => {
    const supabase = createAnonClient();
    const { data } = await supabase
      .from("mb_products")
      .select(PRODUCT_CARD_COLS)
      .eq("market", market)
      .eq("is_active", true)
      .eq("is_b2g1", true)
      .order("b2g1_since", { ascending: false, nullsFirst: false })
      .limit(limit);
    return (data as Product[]) ?? [];
  },
  ["mb-b2g1-products"],
  { tags: [CACHE_TAGS.catalog], revalidate: REVALIDATE },
);

const PRODUCT_DETAIL_COLS =
  "id, slug, name_ar, name_en, description_ar, description_en, price, compare_at_price, currency, stock, sku, images, video_url, variants, is_best_seller, is_b2g1, category_id, mb_categories(slug, name_ar, name_en)";

async function queryProductBySlug(market: Market, slug: string): Promise<ProductDetail | null> {
  const supabase = createAnonClient();
  const { data } = await supabase
    .from("mb_products")
    .select(PRODUCT_DETAIL_COLS)
    .eq("market", market)
    .eq("slug", slug)
    .eq("is_active", true)
    .maybeSingle();

  if (!data) return null;
  const d = data as unknown as ProductDetail & {
    mb_categories: { slug: string; name_ar: string; name_en: string } | null;
  };
  return {
    ...d,
    category_name_ar: d.mb_categories?.name_ar ?? null,
    category_name_en: d.mb_categories?.name_en ?? null,
    category_slug: d.mb_categories?.slug ?? null,
  };
}

const fetchProductBySlugUncached = unstable_cache(
  queryProductBySlug,
  ["mb-product-by-slug"],
  { tags: [CACHE_TAGS.catalog], revalidate: REVALIDATE },
);

/** Direct hit, no cache entry written. Used for slugs outside the cached set. */
const fetchProductBySlugFresh = cache(queryProductBySlug);

/** Deduplicated within single request pass via React.cache + cached across requests via unstable_cache */
export const getProductBySlugCached = cache((market: Market, slug: string) =>
  fetchProductBySlugUncached(market, slug),
);

/**
 * Every active product slug, under ONE cache key.
 *
 * `fetchProductBySlugUncached` is keyed by slug, so before this existed each
 * bogus slug a crawler probed created its own cache entry (and a cached 404
 * route entry). Callers check membership here first: unknown slugs are rejected
 * without ever touching a per-slug key.
 */
const fetchActiveProductSlugs = unstable_cache(
  async (market: Market): Promise<string[]> => {
    const rows = await selectAllActiveProducts<{ slug: string }>(market, "slug");
    return rows.map((r) => r.slug).filter(Boolean);
  },
  ["mb-active-product-slugs"],
  { tags: [CACHE_TAGS.catalog], revalidate: REVALIDATE },
);

/** Set form of the slug list, deduplicated per request. */
export const getActiveProductSlugSet = cache(async (market: Market): Promise<Set<string>> => {
  return new Set(await fetchActiveProductSlugs(market));
});

/** True when `slug` belongs to an active product. */
export async function isKnownProductSlug(market: Market, slug: string): Promise<boolean> {
  return (await getActiveProductSlugSet(market)).has(slug);
}

/**
 * Product lookup that keeps crawler traffic out of the cache without ever
 * hiding a real product.
 *
 * - Slug in the cached set → normal cached lookup.
 * - Slug not in the set → ONE uncached query. Nothing is written to the cache,
 *   so a bot walking made-up URLs cannot grow it, but a product inserted
 *   straight into the database (a bulk import that never called
 *   `revalidateCatalogCache()`) is still served correctly instead of 404ing
 *   until the slug set next refreshes.
 */
export async function getProductBySlugSafe(
  market: Market,
  slug: string,
): Promise<ProductDetail | null> {
  if (await isKnownProductSlug(market, slug)) return getProductBySlugCached(market, slug);
  return fetchProductBySlugFresh(market, slug);
}

export const getRelatedProductsCached = unstable_cache(
  async (
    market: Market,
    categoryId: string | null,
    excludeId: string,
    limit = 4,
  ): Promise<Product[]> => {
    const supabase = createAnonClient();
    let query = supabase
      .from("mb_products")
      .select(PRODUCT_CARD_COLS)
      .eq("market", market)
      .eq("is_active", true)
      .neq("id", excludeId)
      .limit(limit);
    if (categoryId) query = query.eq("category_id", categoryId);
    const { data } = await query;
    return (data as Product[]) ?? [];
  },
  ["mb-related-products"],
  { tags: [CACHE_TAGS.catalog], revalidate: REVALIDATE },
);

export const getActiveHeadersCached = unstable_cache(
  async (market: Market): Promise<HeaderRow[]> => {
    const supabase = createAnonClient();
    const { data } = await supabase
      .from("mb_headers")
      .select(
        "id, title_ar, title_en, subtitle_ar, subtitle_en, image_url, link, is_active, created_at",
      )
      .eq("market", market)
      .eq("is_active", true)
      .order("created_at", { ascending: false });
    return (data as HeaderRow[]) ?? [];
  },
  ["mb-active-headers"],
  { tags: [CACHE_TAGS.headers], revalidate: REVALIDATE },
);

export const getActiveHeaderCached = async (market: Market): Promise<HeaderRow | null> => {
  const headers = await getActiveHeadersCached(market);
  return headers[0] ?? null;
};

export const getActiveHeroSlidesCached = unstable_cache(
  async (market: Market): Promise<HeroSlideRow[]> => {
    try {
      const supabase = createAnonClient();
      const { data, error } = await supabase
        .from("mb_hero_slides")
        .select(
          "id, image_url, title_ar, title_en, subtitle_ar, subtitle_en, kicker_ar, kicker_en, badge_ar, badge_en, cta_text_ar, cta_text_en, cta_link, title_color, title_size, subtitle_color, subtitle_size, sort_order, is_active, created_at, updated_at",
        )
      .eq("market", market)
        .eq("is_active", true)
        .order("sort_order", { ascending: true })
        .order("created_at", { ascending: false });
      if (error) {
        console.warn("[cached] getActiveHeroSlidesCached error:", error.message);
        return [];
      }
      return (data as HeroSlideRow[]) ?? [];
    } catch (err) {
      console.warn("[cached] getActiveHeroSlidesCached failed:", err);
      return [];
    }
  },
  ["mb-active-hero-slides"],
  { tags: [CACHE_TAGS.hero], revalidate: REVALIDATE },
);

export const getFeaturedReviewsCached = unstable_cache(
  async (limit = 6): Promise<FeaturedReview[]> => {
    const supabase = createAnonClient();
    const { data } = await supabase
      .from("mb_reviews")
      .select(
        "id, author_name, rating, body, created_at, mb_products(slug, name_ar, name_en)",
      )
      .eq("is_approved", true)
      .eq("is_featured", true)
      .order("created_at", { ascending: false })
      .limit(limit);
    if (!data) return [];
    return (data as any[]).map((r) => ({
      id: r.id,
      author_name: r.author_name,
      rating: r.rating,
      body: r.body,
      created_at: r.created_at,
      product_slug: r.mb_products?.slug ?? null,
      product_name_ar: r.mb_products?.name_ar ?? null,
      product_name_en: r.mb_products?.name_en ?? null,
    }));
  },
  ["mb-featured-reviews"],
  { tags: [CACHE_TAGS.reviews], revalidate: REVALIDATE },
);

export const getApprovedReviewsCached = unstable_cache(
  async (productId: string): Promise<Review[]> => {
    const supabase = createAnonClient();
    const { data } = await supabase
      .from("mb_reviews")
      .select("id, author_name, rating, body, created_at")
      .eq("product_id", productId)
      .eq("is_approved", true)
      .order("created_at", { ascending: false })
      .limit(50);
    return (data as Review[]) ?? [];
  },
  ["mb-approved-reviews"],
  { tags: [CACHE_TAGS.reviews], revalidate: REVALIDATE },
);

/** Average rating + count for a set of products (approved reviews only). Deduplicated in-request via React.cache to avoid explosive dynamic ISR cache writes. */
export const getProductRatingsCached = cache(
  async (ids: string[]): Promise<Record<string, RatingSummary>> => {
    if (!ids.length) return {};
    const supabase = createAnonClient();
    const { data } = await supabase.rpc("mb_product_ratings", { p_ids: ids });
    const map: Record<string, RatingSummary> = {};
    for (const row of (data ?? []) as {
      product_id: string;
      avg_rating: number;
      review_count: number;
    }[]) {
      map[row.product_id] = {
        avg: Number(row.avg_rating),
        count: Number(row.review_count),
      };
    }
    return map;
  },
);

export type CategoryProductCounts = {
  /** product count per category_id */
  byCategory: Record<string, number>;
  /** product count per sub_category_id */
  bySubCategory: Record<string, number>;
};

/** Count active products grouped by category and subcategory (for "Coming Soon" badges). */
export const getCategoryProductCountsCached = unstable_cache(
  async (market: Market): Promise<CategoryProductCounts> => {
    // Paginated: a plain select stops at 1000 rows and undercounts the catalog.
    const data = await selectAllActiveProducts<{
      category_id: string | null;
      sub_category_id: string | null;
    }>(market, "category_id, sub_category_id");

    const byCategory: Record<string, number> = {};
    const bySubCategory: Record<string, number> = {};
    for (const row of data) {
      if (row.category_id) {
        byCategory[row.category_id] = (byCategory[row.category_id] ?? 0) + 1;
      }
      if (row.sub_category_id) {
        bySubCategory[row.sub_category_id] = (bySubCategory[row.sub_category_id] ?? 0) + 1;
      }
    }
    return { byCategory, bySubCategory };
  },
  ["mb-category-product-counts"],
  { tags: [CACHE_TAGS.catalog], revalidate: REVALIDATE },
);

export const getVisibleDonationMethodsCached = unstable_cache(
  async (): Promise<DonationMethod[]> => {
    const supabase = createAnonClient();
    const { data } = await supabase
      .from("mb_donation_methods")
      .select("id, kind, label, value, is_visible, sort_order")
      .eq("is_visible", true)
      .order("sort_order", { ascending: true });
    return (data as DonationMethod[]) ?? [];
  },
  ["mb-visible-donation-methods"],
  { tags: [CACHE_TAGS.donations], revalidate: REVALIDATE },
);

export const getActiveImportersCached = unstable_cache(
  async (): Promise<Importer[]> => {
    const supabase = createAnonClient();
    const { data } = await supabase
      .from("mb_importers")
      .select("*")
      .eq("is_active", true)
      .order("is_pinned", { ascending: false })
      .order("sort_order", { ascending: true })
      .order("created_at", { ascending: false });
    return (data as Importer[]) ?? [];
  },
  ["mb-active-importers"],
  { tags: [CACHE_TAGS.importers], revalidate: REVALIDATE },
);


