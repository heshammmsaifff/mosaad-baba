import "server-only";
import { createClient } from "@/lib/supabase/server";

export type Category = {
  id: string;
  slug: string;
  name_ar: string;
  name_en: string;
  image_url: string | null;
};

export type ProductImage = { url: string; alt_ar?: string; alt_en?: string };

export type ProductVariantGroup = {
  name_ar: string;
  name_en?: string;
  values: string[];
};

export type Product = {
  id: string;
  slug: string;
  name_ar: string;
  name_en: string;
  price: number;
  compare_at_price: number | null;
  currency: string;
  images: ProductImage[];
  video_url?: string | null;
  variants?: ProductVariantGroup[] | null;
  /** Staff-curated badge, not a sales calculation. */
  is_best_seller?: boolean;
  is_b2g1?: boolean;
  stock?: number;
};

export type CategoryRow = {
  id: string;
  slug: string;
  name_ar: string;
  name_en: string;
  image_url: string | null;
  sort_order: number;
  is_active: boolean;
  show_on_home: boolean;
};

export type ProductRow = {
  id: string;
  slug: string;
  name_ar: string;
  name_en: string;
  description_ar: string | null;
  description_en: string | null;
  price: number;
  compare_at_price: number | null;
  currency: string;
  stock: number;
  category_id: string | null;
  sub_category_id: string | null;
  sku: string | null;
  images: ProductImage[];
  video_url: string | null;
  variants: ProductVariantGroup[] | null;
  is_active: boolean;
  is_featured: boolean;
  is_best_seller: boolean;
  is_b2g1?: boolean;
  home_sort: number;
  seller_id: string | null;
  seller_price: number | null;
  /** Owning seller's name — dashboard only, never rendered on the storefront. */
  seller_name?: string | null;
};

import type { Market } from "@/lib/market";

const PRODUCT_ROW_COLS =
  "id, slug, name_ar, name_en, description_ar, description_en, price, compare_at_price, currency, sku, stock, category_id, sub_category_id, images, video_url, variants, is_active, is_featured, is_best_seller, is_b2g1, home_sort, seller_id, seller_price";


/** All categories (staff view; includes inactive). RLS allows staff only. */
export async function getAllCategories(market: Market): Promise<CategoryRow[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("mb_categories")
    .select("id, slug, name_ar, name_en, image_url, sort_order, is_active, show_on_home")
    .eq("market", market)
    .order("sort_order", { ascending: true });
  return (data as CategoryRow[]) ?? [];
}

export type AdminProductFilter = {
  /** Specific seller's products. */
  sellerId?: string;
  /** Only store-owned products (seller_id IS NULL). */
  storeOnly?: boolean;
  /** Category ID to filter by. */
  categoryId?: string;
};

export type AdminProductPage = {
  products: ProductRow[];
  totalCount: number;
  page: number;
  limit: number;
  totalPages: number;
};

export const ADMIN_PRODUCTS_PER_PAGE = 24;

/**
 * One page of dashboard products, with optional text search.
 *
 * The dashboard used to load the entire catalogue — every row, with its
 * descriptions, variants and images, plus the category lists, serialised into
 * the payload once per row for the edit modal. At ~1,000 products that is a
 * multi-megabyte response and several seconds of silent waiting. Paging keeps
 * it to one screenful.
 */
export async function getAdminProductsPage({
  market,
  filter,
  search,
  category,
  page = 1,
  limit = ADMIN_PRODUCTS_PER_PAGE,
}: {
  market: Market;
  filter?: string | AdminProductFilter;
  search?: string;
  category?: string;
  page?: number;
  limit?: number;
}): Promise<AdminProductPage> {
  const supabase = await createClient();
  const safePage = Math.max(1, Math.floor(page) || 1);
  const safeLimit = Math.max(1, Math.min(Math.floor(limit) || ADMIN_PRODUCTS_PER_PAGE, 100));
  const from = (safePage - 1) * safeLimit;

  let query = supabase
    .from("mb_products")
    .select(`${PRODUCT_ROW_COLS}, mb_profiles(full_name)`, { count: "exact" })
    .eq("market", market);

  const sellerId = typeof filter === "string" ? filter : filter?.sellerId;
  const storeOnly = typeof filter === "object" ? filter?.storeOnly : false;
  if (sellerId) {
    query = query.eq("seller_id", sellerId);
  } else if (storeOnly) {
    query = query.is("seller_id", null);
  }

  const catFilter = category ?? (typeof filter === "object" ? filter?.categoryId : undefined);
  if (catFilter) {
    const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(catFilter);
    if (isUuid) {
      query = query.eq("category_id", catFilter);
    } else {
      const { data: cat } = await supabase
        .from("mb_categories")
        .select("id")
        .eq("market", market)
        .eq("slug", catFilter)
        .maybeSingle();
      if (cat?.id) {
        query = query.eq("category_id", cat.id);
      } else {
        query = query.eq("category_id", "00000000-0000-0000-0000-000000000000");
      }
    }
  }

  // PostgREST treats commas and parentheses as or() syntax — strip them.
  const term = (search ?? "").trim().replace(/[,()%*]/g, "");
  if (term.length >= 2) {
    const like = `%${term}%`;
    query = query.or(
      `name_ar.ilike.${like},name_en.ilike.${like},slug.ilike.${like},sku.ilike.${like}`,
    );
  }

  // home_sort is 0 for nearly every product; created_at + id make the
  // ordering total so paging cannot show or skip the same row twice.
  query = query
    .order("home_sort", { ascending: true })
    .order("created_at", { ascending: false })
    .order("id", { ascending: false })
    .range(from, from + safeLimit - 1);

  const { data, count, error } = await query;
  if (error) {
    return { products: [], totalCount: 0, page: safePage, limit: safeLimit, totalPages: 0 };
  }

  type JoinedRow = ProductRow & { mb_profiles?: { full_name: string | null } | null };
  const products = ((data ?? []) as unknown as JoinedRow[]).map((row) => ({
    ...row,
    seller_name: row.mb_profiles?.full_name ?? null,
    mb_profiles: undefined,
  })) as ProductRow[];

  const totalCount = count ?? products.length;
  return {
    products,
    totalCount,
    page: safePage,
    limit: safeLimit,
    totalPages: Math.max(1, Math.ceil(totalCount / safeLimit)),
  };
}

/** How many products hold each of the two home-page shelf slots. */
export async function countCuratedProducts(market: Market): Promise<{
  featured: number;
  bestSellers: number;
}> {
  const supabase = await createClient();
  const [featured, best] = await Promise.all([
    supabase
      .from("mb_products")
      .select("id", { count: "exact", head: true })
      .eq("market", market)
      .eq("is_featured", true),
    supabase
      .from("mb_products")
      .select("id", { count: "exact", head: true })
      .eq("market", market)
      .eq("is_best_seller", true),
  ]);
  return { featured: featured.count ?? 0, bestSellers: best.count ?? 0 };
}

export async function getProductById(id: string): Promise<ProductRow | null> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("mb_products")
    .select(PRODUCT_ROW_COLS)
    .eq("id", id)
    .single();
  return (data as ProductRow) ?? null;
}

export async function getCategoryById(id: string): Promise<CategoryRow | null> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("mb_categories")
    .select("id, slug, name_ar, name_en, image_url, sort_order, is_active, show_on_home")
    .eq("id", id)
    .single();
  return (data as CategoryRow) ?? null;
}

import {
  getHomeCategoriesCached,
  getActiveCategoriesCached,
  getAllSubCategoriesCached,
  getProductBySlugSafe,
  getRelatedProductsCached,
  getNewArrivalsCached,
  getFeaturedProductsCached,
} from "@/lib/cached";
import { createAnonClient } from "@/lib/supabase/anon";

/** Active categories flagged for the homepage grid, ordered. */
export async function getHomeCategories(market: Market): Promise<Category[]> {
  return getHomeCategoriesCached(market);
}

/** All active categories (for the shop filter), ordered. */
export async function getActiveCategories(market: Market): Promise<Category[]> {
  return getActiveCategoriesCached(market);
}

export type CatalogFilters = {
  market: Market;
  category?: string; // category slug
  subcategory?: string; // subcategory slug
  minPrice?: number;
  maxPrice?: number;
  sort?: "newest" | "price_asc" | "price_desc";
  search?: string;
  rating?: number;
  /** Only products on the Buy 2 Get 1 offer. */
  b2g1?: boolean;
  page?: number;
  limit?: number;
};

export type PaginatedCatalogResult = {
  products: Product[];
  totalCount: number;
  hasMore: boolean;
  page: number;
  limit: number;
};

export const DEFAULT_PAGE_SIZE = 24;

/** Paginated, active products for the shop/catalog page, strictly limited via range(). */
export async function getCatalogProductsPaginated(
  filters: CatalogFilters,
): Promise<PaginatedCatalogResult> {
  const page = Math.max(1, filters.page ?? 1);
  const limit = Math.max(1, Math.min(filters.limit ?? DEFAULT_PAGE_SIZE, 60));
  const from = (page - 1) * limit;
  const to = from + limit - 1;

  const supabase = createAnonClient();
  let query = supabase
    .from("mb_products")
    .select(
      "id, slug, name_ar, name_en, price, compare_at_price, currency, images, is_best_seller, is_b2g1, variants, stock",
      { count: "exact" },
    )
    .eq("market", filters.market)
    .eq("is_active", true);

  if (filters.category) {
    const { data: cat } = await supabase
      .from("mb_categories")
      .select("id")
      .eq("market", filters.market)
      .eq("slug", filters.category)
      .maybeSingle();
    if (cat?.id) query = query.eq("category_id", cat.id);
    else return { products: [], totalCount: 0, hasMore: false, page, limit };
  }
  if (filters.subcategory) {
    const { data: sub } = await supabase
      .from("mb_sub_categories")
      .select("id")
      .eq("market", filters.market)
      .eq("slug", filters.subcategory)
      .maybeSingle();
    if (sub?.id) query = query.eq("sub_category_id", sub.id);
    else return { products: [], totalCount: 0, hasMore: false, page, limit };
  }
  if (filters.b2g1) query = query.eq("is_b2g1", true);
  if (filters.search) {
    const q = `%${filters.search}%`;
    query = query.or(
      `name_ar.ilike.${q},name_en.ilike.${q},description_ar.ilike.${q},description_en.ilike.${q}`,
    );
  }
  if (typeof filters.minPrice === "number")
    query = query.gte("price", filters.minPrice);
  if (typeof filters.maxPrice === "number")
    query = query.lte("price", filters.maxPrice);

  if (filters.rating && filters.rating >= 1 && filters.rating <= 5) {
    const { data: revs } = await supabase
      .from("mb_reviews")
      .select("product_id, rating")
      .eq("is_approved", true);
    if (revs && revs.length > 0) {
      const sums: Record<string, { total: number; count: number }> = {};
      for (const r of revs) {
        if (!sums[r.product_id]) sums[r.product_id] = { total: 0, count: 0 };
        sums[r.product_id].total += Number(r.rating);
        sums[r.product_id].count += 1;
      }
      const matchingIds = Object.entries(sums)
        .filter(([_, s]) => s.total / s.count >= filters.rating!)
        .map(([pid]) => pid);
      if (matchingIds.length > 0) {
        query = query.in("id", matchingIds);
      } else {
        return { products: [], totalCount: 0, hasMore: false, page, limit };
      }
    } else {
      return { products: [], totalCount: 0, hasMore: false, page, limit };
    }
  }

  if (filters.sort === "price_asc") {
    query = query
      .order("price", { ascending: true })
      .order("created_at", { ascending: false })
      .order("id", { ascending: false });
  } else if (filters.sort === "price_desc") {
    query = query
      .order("price", { ascending: false })
      .order("created_at", { ascending: false })
      .order("id", { ascending: false });
  } else {
    query = query
      .order("created_at", { ascending: false })
      .order("id", { ascending: false });
  }

  query = query.range(from, to);

  const { data, count } = await query;
  const products = (data as Product[]) ?? [];
  const totalCount = count ?? products.length;
  const hasMore = to + 1 < totalCount;

  return {
    products,
    totalCount,
    hasMore,
    page,
    limit,
  };
}

/** Active products for the shop/catalog page, filtered + sorted (safe 24-item default). */
export async function getCatalogProducts(
  filters: CatalogFilters,
): Promise<Product[]> {
  const result = await getCatalogProductsPaginated(filters);
  return result.products;
}

export type ProductDetail = Product & {
  description_ar: string | null;
  description_en: string | null;
  stock: number;
  sku: string | null;
  category_id: string | null;
  category_name_ar: string | null;
  category_name_en: string | null;
  category_slug: string | null;
};

/** Full product by slug for the detail page (active only), with category name. */
export async function getProductBySlug(
  market: Market,
  slug: string,
): Promise<ProductDetail | null> {
  return getProductBySlugSafe(market, slug);
}

/** Other active products in the same category (cross-sell). */
export async function getRelatedProducts(
  market: Market,
  categoryId: string | null,
  excludeId: string,
  limit = 4,
): Promise<Product[]> {
  return getRelatedProductsCached(market, categoryId, excludeId, limit);
}

/** Newest active products for the "New arrivals" homepage section. */
export async function getNewArrivals(market: Market, limit = 4): Promise<Product[]> {
  return getNewArrivalsCached(market, limit);
}

/** Active featured products for the homepage showcase, ordered. */
export async function getFeaturedProducts(market: Market, limit = 8): Promise<Product[]> {
  return getFeaturedProductsCached(market, limit);
}

export type SubCategoryRow = {
  id: string;
  slug: string;
  name_ar: string;
  name_en: string;
  category_id: string | null;
  category_name_ar?: string | null;
  category_name_en?: string | null;
};

export type OrderItem = {
  free_qty?: number;
  product_id: string;
  name_ar?: string;
  name_en?: string;
  name?: string;
  price: number;
  quantity: number;
};

export type OrderRow = {
  id: string;
  order_number: number;
  status: string;
  total_price: number;
  items: OrderItem[];
  created_at: string;
  city: string;
  shipping_address: string;
  market?: "eg" | "sa";
};

/** Orders belonging to the currently signed-in user (RLS: own rows only). */
export async function getMyOrders(): Promise<OrderRow[]> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return [];
  const { data } = await supabase
    .from("mb_orders")
    .select(
      "id, order_number, status, total_price, items, created_at, city, shipping_address, market",
    )
    .eq("user_id", user.id)
    .order("created_at", { ascending: false });
  return (data as OrderRow[]) ?? [];
}

export async function getAllSubCategories(market: Market): Promise<SubCategoryRow[]> {
  return getAllSubCategoriesCached(market);
}

export type CouponRow = {
  id: string;
  code: string;
  discount_type: "percentage" | "fixed";
  discount_value: number;
  expiration_date: string | null;
  max_usages: number | null;
  used_count: number;
  is_active: boolean;
  created_at: string;
};

export async function getAllCoupons(market: Market): Promise<CouponRow[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("mb_coupons")
    .select("id, code, discount_type, discount_value, expiration_date, max_usages, used_count, is_active, created_at")
    .eq("market", market)
    .order("created_at", { ascending: false });
  return (data as CouponRow[]) ?? [];
}

export type HeaderRow = {
  id: string;
  title_ar: string | null;
  title_en: string | null;
  subtitle_ar: string | null;
  subtitle_en: string | null;
  image_url: string;
  link: string | null;
  is_active: boolean;
  created_at: string;
};

const HEADER_COLS =
  "id, title_ar, title_en, subtitle_ar, subtitle_en, image_url, link, is_active, created_at";

/** All promo banners for the dashboard (staff read via RLS). */
export async function getAllHeaders(market: Market): Promise<HeaderRow[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("mb_headers")
    .select(HEADER_COLS)
    .eq("market", market)
    .order("created_at", { ascending: false });
  return (data as HeaderRow[]) ?? [];
}

/** The newest active promo banner for the homepage, or null. */
export async function getActiveHeader(market: Market): Promise<HeaderRow | null> {
  const { getActiveHeaderCached } = await import("@/lib/cached");
  return getActiveHeaderCached(market);
}

/** All active promo banners for the homepage carousel. */
export async function getActiveHeaders(market: Market): Promise<HeaderRow[]> {
  const { getActiveHeadersCached } = await import("@/lib/cached");
  return getActiveHeadersCached(market);
}

/** Preset font-size tokens for hero text; the front-end maps each to a responsive class chain. */
export type HeroTextSize = "xs" | "sm" | "md" | "lg" | "xl";

export const HERO_TEXT_SIZES: HeroTextSize[] = ["xs", "sm", "md", "lg", "xl"];

export type HeroSlideRow = {
  id: string;
  image_url: string;
  title_ar: string | null;
  title_en: string | null;
  subtitle_ar: string | null;
  subtitle_en: string | null;
  kicker_ar: string | null;
  kicker_en: string | null;
  badge_ar: string | null;
  badge_en: string | null;
  cta_text_ar: string | null;
  cta_text_en: string | null;
  cta_link: string | null;
  title_color: string | null;
  title_size: HeroTextSize;
  subtitle_color: string | null;
  subtitle_size: HeroTextSize;
  sort_order: number;
  is_active: boolean;
  created_at: string;
  updated_at?: string;
};

export const HERO_SLIDE_COLS =
  "id, image_url, title_ar, title_en, subtitle_ar, subtitle_en, kicker_ar, kicker_en, badge_ar, badge_en, cta_text_ar, cta_text_en, cta_link, title_color, title_size, subtitle_color, subtitle_size, sort_order, is_active, created_at, updated_at";

/** All hero slides for the dashboard (admin & employee). */
export async function getAllHeroSlides(market: Market): Promise<HeroSlideRow[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("mb_hero_slides")
    .select(HERO_SLIDE_COLS)
    .eq("market", market)
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: false });
  return (data as HeroSlideRow[]) ?? [];
}

