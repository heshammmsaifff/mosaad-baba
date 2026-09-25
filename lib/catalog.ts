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
  home_sort: number;
  seller_id: string | null;
  seller_price: number | null;
  /** Owning seller's name — dashboard only, never rendered on the storefront. */
  seller_name?: string | null;
};

const PRODUCT_ROW_COLS =
  "id, slug, name_ar, name_en, description_ar, description_en, price, compare_at_price, currency, sku, stock, category_id, sub_category_id, images, video_url, variants, is_active, is_featured, home_sort, seller_id, seller_price";


/** All categories (staff view; includes inactive). RLS allows staff only. */
export async function getAllCategories(): Promise<CategoryRow[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("mb_categories")
    .select("id, slug, name_ar, name_en, image_url, sort_order, is_active, show_on_home")
    .order("sort_order", { ascending: true });
  return (data as CategoryRow[]) ?? [];
}

/**
 * Dashboard products. Admin (no arg): every product with the owning seller's
 * name. Seller (own id): only their rows, including inactive ones.
 * Filter options: sellerId (specific seller), storeOnly (null seller_id).
 */
export async function getAllProducts(filter?: string | {
  sellerId?: string;
  storeOnly?: boolean;
}): Promise<ProductRow[]> {
  const supabase = await createClient();
  // home_sort is 0 for almost every product, and an ORDER BY with nothing to
  // break the tie lets Postgres return equal rows in a DIFFERENT order each
  // time. Combined with the old 1000-row cap that made an arbitrary, shifting
  // set of products vanish from the dashboard — staff reported it as products
  // "deleting themselves" overnight. created_at + id make the order total.
  let query = supabase
    .from("mb_products")
    .select(`${PRODUCT_ROW_COLS}, mb_profiles(full_name)`)
    .order("home_sort", { ascending: true })
    .order("created_at", { ascending: false })
    .order("id", { ascending: false });

  // Backward compat: plain string = seller id
  const sellerId = typeof filter === "string" ? filter : filter?.sellerId;
  const storeOnly = typeof filter === "object" ? filter?.storeOnly : false;

  if (sellerId) {
    query = query.eq("seller_id", sellerId);
  } else if (storeOnly) {
    query = query.is("seller_id", null);
  }

  // PostgREST returns at most 1000 rows per request, so the dashboard list was
  // silently dropping every product past the first 1000. Page through instead.
  const PAGE = 1000;
  type JoinedRow = ProductRow & {
    mb_profiles?: { full_name: string | null } | null;
  };
  const rows: JoinedRow[] = [];
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await query.range(from, from + PAGE - 1);
    if (error || !data || data.length === 0) break;
    rows.push(...(data as unknown as JoinedRow[]));
    if (data.length < PAGE) break;
  }

  return rows.map((row) => ({
    ...row,
    seller_name: row.mb_profiles?.full_name ?? null,
    mb_profiles: undefined,
  })) as ProductRow[];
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
export async function getHomeCategories(): Promise<Category[]> {
  return getHomeCategoriesCached();
}

/** All active categories (for the shop filter), ordered. */
export async function getActiveCategories(): Promise<Category[]> {
  return getActiveCategoriesCached();
}

export type CatalogFilters = {
  category?: string; // category slug
  subcategory?: string; // subcategory slug
  minPrice?: number;
  maxPrice?: number;
  sort?: "newest" | "price_asc" | "price_desc";
  search?: string;
  rating?: number;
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
      "id, slug, name_ar, name_en, price, compare_at_price, currency, images",
      { count: "exact" },
    )
    .eq("is_active", true);

  if (filters.category) {
    const { data: cat } = await supabase
      .from("mb_categories")
      .select("id")
      .eq("slug", filters.category)
      .maybeSingle();
    if (cat?.id) query = query.eq("category_id", cat.id);
    else return { products: [], totalCount: 0, hasMore: false, page, limit };
  }
  if (filters.subcategory) {
    const { data: sub } = await supabase
      .from("mb_sub_categories")
      .select("id")
      .eq("slug", filters.subcategory)
      .maybeSingle();
    if (sub?.id) query = query.eq("sub_category_id", sub.id);
    else return { products: [], totalCount: 0, hasMore: false, page, limit };
  }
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
  slug: string,
): Promise<ProductDetail | null> {
  return getProductBySlugSafe(slug);
}

/** Other active products in the same category (cross-sell). */
export async function getRelatedProducts(
  categoryId: string | null,
  excludeId: string,
  limit = 4,
): Promise<Product[]> {
  return getRelatedProductsCached(categoryId, excludeId, limit);
}

/** Newest active products for the "New arrivals" homepage section. */
export async function getNewArrivals(limit = 4): Promise<Product[]> {
  return getNewArrivalsCached(limit);
}

/** Active featured products for the homepage showcase, ordered. */
export async function getFeaturedProducts(limit = 8): Promise<Product[]> {
  return getFeaturedProductsCached(limit);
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
      "id, order_number, status, total_price, items, created_at, city, shipping_address",
    )
    .eq("user_id", user.id)
    .order("created_at", { ascending: false });
  return (data as OrderRow[]) ?? [];
}

export async function getAllSubCategories(): Promise<SubCategoryRow[]> {
  return getAllSubCategoriesCached();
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

export async function getAllCoupons(): Promise<CouponRow[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("mb_coupons")
    .select("id, code, discount_type, discount_value, expiration_date, max_usages, used_count, is_active, created_at")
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
export async function getAllHeaders(): Promise<HeaderRow[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("mb_headers")
    .select(HEADER_COLS)
    .order("created_at", { ascending: false });
  return (data as HeaderRow[]) ?? [];
}

/** The newest active promo banner for the homepage, or null. */
export async function getActiveHeader(): Promise<HeaderRow | null> {
  const { getActiveHeaderCached } = await import("@/lib/cached");
  return getActiveHeaderCached();
}

/** All active promo banners for the homepage carousel. */
export async function getActiveHeaders(): Promise<HeaderRow[]> {
  const { getActiveHeadersCached } = await import("@/lib/cached");
  return getActiveHeadersCached();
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
export async function getAllHeroSlides(): Promise<HeroSlideRow[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("mb_hero_slides")
    .select(HERO_SLIDE_COLS)
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: false });
  return (data as HeroSlideRow[]) ?? [];
}

