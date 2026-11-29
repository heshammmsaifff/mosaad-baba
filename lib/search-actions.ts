"use server";

import { requestMarket } from "@/lib/market-server";
import type { Market } from "@/lib/market";
import { cache } from "react";
import { createAnonClient } from "@/lib/supabase/anon";
import type { ProductImage } from "@/lib/catalog";

export type SearchProductHit = {
  id: string;
  slug: string;
  name_ar: string;
  name_en: string;
  price: number;
  compare_at_price: number | null;
  currency: string;
  images: ProductImage[];
};

export type SearchCategoryHit = {
  id: string;
  slug: string;
  name_ar: string;
  name_en: string;
  kind: "category" | "subcategory";
};

export type SearchResults = {
  products: SearchProductHit[];
  categories: SearchCategoryHit[];
};

const EMPTY: SearchResults = { products: [], categories: [] };

/** Direct database search without persistent edge ISR cache writes. */
const executeSearch = cache(async (market: Market, q: string): Promise<SearchResults> => {
  const like = `%${q}%`;
  try {
    const supabase = createAnonClient();
    const [prodRes, catRes, subRes] = await Promise.all([
      supabase
        .from("mb_products")
        .select("id, slug, name_ar, name_en, price, compare_at_price, currency, images")
        .eq("market", market)
        .eq("is_active", true)
        .or(`name_ar.ilike.${like},name_en.ilike.${like}`)
        .limit(5),
      supabase
        .from("mb_categories")
        .select("id, slug, name_ar, name_en")
        .eq("market", market)
        .eq("is_active", true)
        .or(`name_ar.ilike.${like},name_en.ilike.${like}`)
        .limit(3),
      // mb_sub_categories has no is_active column — filtering on one made
      // PostgREST reject this query, so sub-categories silently never appeared
      // in search results.
      supabase
        .from("mb_sub_categories")
        .select("id, slug, name_ar, name_en")
        .eq("market", market)
        .or(`name_ar.ilike.${like},name_en.ilike.${like}`)
        .limit(3),
    ]);

    const categories: SearchCategoryHit[] = [
      ...((catRes.data ?? []) as Omit<SearchCategoryHit, "kind">[]).map((c) => ({
        ...c,
        kind: "category" as const,
      })),
      ...((subRes.data ?? []) as Omit<SearchCategoryHit, "kind">[]).map((c) => ({
        ...c,
        kind: "subcategory" as const,
      })),
    ].slice(0, 5);

    return {
      products: (prodRes.data as SearchProductHit[]) ?? [],
      categories,
    };
  } catch {
    return EMPTY;
  }
});

/** Live search across products + categories/sub-categories (top hits each). */
export async function searchCatalog(query: string): Promise<SearchResults> {
  // PostgREST `or()` uses commas/parens as syntax — strip them from user input.
  const q = query.trim().replace(/[,()%]/g, "");
  if (q.length < 2) return EMPTY;
  return executeSearch(await requestMarket(), q.toLowerCase());
}
