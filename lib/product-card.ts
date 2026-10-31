import type { ProductVariantGroup } from "@/lib/catalog";

export type ProductCardDict = {
  addToCart: string;
  added: string;
  currency: string;
  off: string;
  bestSeller: string;
};

export type ProductCardData = {
  id: string;
  slug: string;
  name: string;
  price: number;
  compareAt: number | null;
  image?: string;
  alt: string;
  href?: string;
  rating?: { avg: number; count: number };
  /** Staff-curated "best seller" badge. */
  bestSeller?: boolean;
  isB2G1?: boolean;
  variants?: ProductVariantGroup[] | null;
  /** Undefined means the source didn't load stock; the server still checks it. */
  stock?: number;
};

type ProductCardSource = {
  id: string;
  slug: string;
  name_ar: string;
  name_en: string;
  price: number | string;
  compare_at_price?: number | string | null;
  images?: { url: string; alt_ar?: string | null; alt_en?: string | null }[] | null;
  is_best_seller?: boolean | null;
  is_b2g1?: boolean | null;
  variants?: ProductVariantGroup[] | string | null;
  stock?: number | null;
};

/** Variants may arrive as JSON text; keeps only groups that have values. */
export function parseVariants(raw: unknown): ProductVariantGroup[] {
  let list: unknown = raw;
  if (typeof raw === "string") {
    try {
      list = JSON.parse(raw);
    } catch {
      return [];
    }
  }
  if (!Array.isArray(list)) return [];
  return (list as ProductVariantGroup[]).filter(
    (g) => g && Array.isArray(g.values) && g.values.length > 0,
  );
}

/** Formats any catalog product for ProductCard, the one card used site-wide. */
export function toProductCardData(
  p: ProductCardSource,
  locale: string,
  rating?: { avg: number; count: number },
): ProductCardData {
  const isAr = locale === "ar";
  const name = (isAr ? p.name_ar : p.name_en) || (isAr ? p.name_en : p.name_ar);
  const img = p.images?.[0];

  return {
    id: p.id,
    slug: p.slug,
    name,
    price: Number(p.price),
    compareAt: p.compare_at_price != null ? Number(p.compare_at_price) : null,
    image: img?.url,
    alt: (isAr ? img?.alt_ar : img?.alt_en) || name,
    href: `/${locale}/product/${p.slug}`,
    rating,
    bestSeller: Boolean(p.is_best_seller),
    isB2G1: Boolean(p.is_b2g1),
    variants: parseVariants(p.variants),
    stock: p.stock ?? undefined,
  };
}
