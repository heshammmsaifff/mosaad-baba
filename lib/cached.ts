import "server-only";
import { unstable_cache, revalidateTag } from "next/cache";
import { createAnonClient } from "@/lib/supabase/anon";
import type { Category, Product, HeaderRow } from "@/lib/catalog";
import type { SocialLink } from "@/lib/social-types";
import type { FeaturedReview, RatingSummary } from "@/lib/reviews";

/**
 * Cached, cookie-free reads for public storefront content (homepage + footer).
 *
 * Why this exists: these queries run on high-traffic pages and their data
 * changes rarely. Wrapping them in unstable_cache keeps Supabase request volume
 * low on the free tier — each result is reused for up to REVALIDATE seconds and
 * invalidated instantly when an admin edits the underlying data (via the tags
 * below, revalidated from the mutation server actions).
 *
 * They use the anon client (no cookies) because unstable_cache callbacks cannot
 * read request cookies; public RLS returns exactly the same rows anyway.
 */

export const CACHE_TAGS = {
  catalog: "mb-catalog", // products + categories
  headers: "mb-headers", // promo banners
  reviews: "mb-reviews", // reviews + rating aggregates
  social: "mb-social", // social links
} as const;

const REVALIDATE = 300; // seconds

/** Call from mutation actions to refresh cached content immediately. */
export const revalidateCatalogCache = () => revalidateTag(CACHE_TAGS.catalog, {});
export const revalidateHeadersCache = () => revalidateTag(CACHE_TAGS.headers, {});
export const revalidateReviewsCache = () => revalidateTag(CACHE_TAGS.reviews, {});
export const revalidateSocialCache = () => revalidateTag(CACHE_TAGS.social, {});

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
  async (): Promise<Category[]> => {
    const supabase = createAnonClient();
    const { data } = await supabase
      .from("mb_categories")
      .select("id, slug, name_ar, name_en, image_url")
      .eq("is_active", true)
      .eq("show_on_home", true)
      .order("sort_order", { ascending: true });
    return (data as Category[]) ?? [];
  },
  ["mb-home-categories"],
  { tags: [CACHE_TAGS.catalog], revalidate: REVALIDATE },
);

const PRODUCT_CARD_COLS =
  "id, slug, name_ar, name_en, price, compare_at_price, currency, images";

export const getFeaturedProductsCached = unstable_cache(
  async (limit = 8): Promise<Product[]> => {
    const supabase = createAnonClient();
    const { data } = await supabase
      .from("mb_products")
      .select(PRODUCT_CARD_COLS)
      .eq("is_active", true)
      .eq("is_featured", true)
      .order("home_sort", { ascending: true })
      .limit(limit);
    return (data as Product[]) ?? [];
  },
  ["mb-featured-products"],
  { tags: [CACHE_TAGS.catalog], revalidate: REVALIDATE },
);

export const getNewArrivalsCached = unstable_cache(
  async (limit = 4): Promise<Product[]> => {
    const supabase = createAnonClient();
    const { data } = await supabase
      .from("mb_products")
      .select(PRODUCT_CARD_COLS)
      .eq("is_active", true)
      .order("created_at", { ascending: false })
      .limit(limit);
    return (data as Product[]) ?? [];
  },
  ["mb-new-arrivals"],
  { tags: [CACHE_TAGS.catalog], revalidate: REVALIDATE },
);

export const getActiveHeaderCached = unstable_cache(
  async (): Promise<HeaderRow | null> => {
    const supabase = createAnonClient();
    const { data } = await supabase
      .from("mb_headers")
      .select(
        "id, title_ar, title_en, subtitle_ar, subtitle_en, image_url, link, is_active, created_at",
      )
      .eq("is_active", true)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    return (data as HeaderRow) ?? null;
  },
  ["mb-active-header"],
  { tags: [CACHE_TAGS.headers], revalidate: REVALIDATE },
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

/** Average rating + count for a set of products (approved reviews only). */
export function getProductRatingsCached(
  ids: string[],
): Promise<Record<string, RatingSummary>> {
  if (!ids.length) return Promise.resolve({});
  const key = ids.slice().sort().join(",");
  return unstable_cache(
    async (): Promise<Record<string, RatingSummary>> => {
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
    ["mb-product-ratings", key],
    { tags: [CACHE_TAGS.reviews], revalidate: REVALIDATE },
  )();
}

export type CategoryProductCounts = {
  /** product count per category_id */
  byCategory: Record<string, number>;
  /** product count per sub_category_id */
  bySubCategory: Record<string, number>;
};

/** Count active products grouped by category and subcategory (for "Coming Soon" badges). */
export const getCategoryProductCountsCached = unstable_cache(
  async (): Promise<CategoryProductCounts> => {
    const supabase = createAnonClient();
    // Fetch category_id and sub_category_id of all active products
    const { data } = await supabase
      .from("mb_products")
      .select("category_id, sub_category_id")
      .eq("is_active", true);

    const byCategory: Record<string, number> = {};
    const bySubCategory: Record<string, number> = {};
    for (const row of (data ?? []) as { category_id: string | null; sub_category_id: string | null }[]) {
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

