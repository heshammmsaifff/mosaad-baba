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
  /** Owning seller's name — dashboard only, never rendered on the storefront. */
  seller_name?: string | null;
};

const PRODUCT_ROW_COLS =
  "id, slug, name_ar, name_en, description_ar, description_en, price, compare_at_price, currency, sku, stock, category_id, sub_category_id, images, video_url, variants, is_active, is_featured, home_sort, seller_id";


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
  let query = supabase
    .from("mb_products")
    .select(`${PRODUCT_ROW_COLS}, mb_profiles(full_name)`)
    .order("home_sort", { ascending: true });

  // Backward compat: plain string = seller id
  const sellerId = typeof filter === "string" ? filter : filter?.sellerId;
  const storeOnly = typeof filter === "object" ? filter?.storeOnly : false;

  if (sellerId) {
    query = query.eq("seller_id", sellerId);
  } else if (storeOnly) {
    query = query.is("seller_id", null);
  }

  const { data } = await query;
  if (!data) return [];
  return (data as any[]).map((row) => ({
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

/** Active categories flagged for the homepage grid, ordered. */
export async function getHomeCategories(): Promise<Category[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("mb_categories")
    .select("id, slug, name_ar, name_en, image_url")
    .eq("is_active", true)
    .eq("show_on_home", true)
    .order("sort_order", { ascending: true });
  return (data as Category[]) ?? [];
}

/** All active categories (for the shop filter), ordered. */
export async function getActiveCategories(): Promise<Category[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("mb_categories")
    .select("id, slug, name_ar, name_en, image_url")
    .eq("is_active", true)
    .order("sort_order", { ascending: true });
  return (data as Category[]) ?? [];
}

export type CatalogFilters = {
  category?: string; // category slug
  subcategory?: string; // subcategory slug
  minPrice?: number;
  maxPrice?: number;
  sort?: "newest" | "price_asc" | "price_desc";
  search?: string;
};

/** Active products for the shop/catalog page, filtered + sorted. */
export async function getCatalogProducts(
  filters: CatalogFilters,
): Promise<Product[]> {
  const supabase = await createClient();
  let query = supabase
    .from("mb_products")
    .select(
      "id, slug, name_ar, name_en, price, compare_at_price, currency, images",
    )
    .eq("is_active", true);

  if (filters.category) {
    const { data: cat } = await supabase
      .from("mb_categories")
      .select("id")
      .eq("slug", filters.category)
      .maybeSingle();
    if (cat?.id) query = query.eq("category_id", cat.id);
    else return [];
  }
  if (filters.subcategory) {
    const { data: sub } = await supabase
      .from("mb_sub_categories")
      .select("id")
      .eq("slug", filters.subcategory)
      .maybeSingle();
    if (sub?.id) query = query.eq("sub_category_id", sub.id);
    else return [];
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

  const { data } = await query;
  return (data as Product[]) ?? [];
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
  const supabase = await createClient();
  const { data } = await supabase
    .from("mb_products")
    .select(
      "id, slug, name_ar, name_en, description_ar, description_en, price, compare_at_price, currency, stock, sku, images, video_url, variants, category_id, mb_categories(slug, name_ar, name_en)",
    )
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


/** Other active products in the same category (cross-sell). */
export async function getRelatedProducts(
  categoryId: string | null,
  excludeId: string,
  limit = 4,
): Promise<Product[]> {
  const supabase = await createClient();
  let query = supabase
    .from("mb_products")
    .select(
      "id, slug, name_ar, name_en, price, compare_at_price, currency, images",
    )
    .eq("is_active", true)
    .neq("id", excludeId)
    .limit(limit);
  if (categoryId) query = query.eq("category_id", categoryId);
  const { data } = await query;
  return (data as Product[]) ?? [];
}

/** Newest active products for the "New arrivals" homepage section. */
export async function getNewArrivals(limit = 4): Promise<Product[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("mb_products")
    .select(
      "id, slug, name_ar, name_en, price, compare_at_price, currency, images",
    )
    .eq("is_active", true)
    .order("created_at", { ascending: false })
    .limit(limit);
  return (data as Product[]) ?? [];
}

/** Active featured products for the homepage showcase, ordered. */
export async function getFeaturedProducts(limit = 8): Promise<Product[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("mb_products")
    .select(
      "id, slug, name_ar, name_en, price, compare_at_price, currency, images",
    )
    .eq("is_active", true)
    .eq("is_featured", true)
    .order("home_sort", { ascending: true })
    .limit(limit);
  return (data as Product[]) ?? [];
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
  const supabase = await createClient();
  const { data } = await supabase
    .from("mb_sub_categories")
    .select("id, slug, name_ar, name_en, category_id, mb_categories(name_ar, name_en)")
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
  const supabase = await createClient();
  const { data } = await supabase
    .from("mb_headers")
    .select(HEADER_COLS)
    .eq("is_active", true)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  return (data as HeaderRow) ?? null;
}
