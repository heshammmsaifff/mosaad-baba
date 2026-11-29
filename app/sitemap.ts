import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/seo";
import { createAnonClient } from "@/lib/supabase/anon";
import { locales } from "@/i18n/config";
import { marketPrefix, markets, type Market } from "@/lib/market";

const STATIC_PATHS = ["", "/shop", "/about", "/faq", "/policies", "/contact", "/track"];

function entry(
  market: Market,
  path: string,
  lastModified?: string | Date,
  priority = 0.6,
): MetadataRoute.Sitemap {
  const base = `${SITE_URL}${marketPrefix(market)}`;
  return locales.map((locale) => ({
    url: `${base}/${locale}${path}`,
    lastModified: lastModified ?? new Date(),
    changeFrequency: "weekly" as const,
    priority,
    alternates: {
      languages: Object.fromEntries(
        locales.map((l) => [market === "sa" ? `${l}-SA` : l, `${base}/${l}${path}`]),
      ),
    },
  }));
}

/**
 * PostgREST returns at most 1000 rows per request, which silently dropped
 * products from the sitemap once the catalog grew past that. Page through.
 */
async function allActiveProducts() {
  const supabase = createAnonClient();
  const PAGE = 1000;
  const rows: { slug: string; updated_at: string | null; market: Market }[] = [];
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await supabase
      .from("mb_products")
      .select("slug, updated_at, market")
      .eq("is_active", true)
      .range(from, from + PAGE - 1);
    if (error || !data || data.length === 0) break;
    rows.push(...(data as { slug: string; updated_at: string | null; market: Market }[]));
    if (data.length < PAGE) break;
  }
  return rows;
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const supabase = createAnonClient();

  const [products, { data: categories }] = await Promise.all([
    allActiveProducts(),
    supabase
      .from("mb_categories")
      .select("slug, updated_at, market")
      .eq("is_active", true),
  ]);

  return [
    ...markets.flatMap((m) => [
      ...entry(m, "", undefined, 1),
      ...entry(m, "/shop", undefined, 0.9),
      ...STATIC_PATHS.slice(2).flatMap((p) => entry(m, p, undefined, 0.5)),
    ]),
    ...(categories ?? []).flatMap((c) =>
      entry(c.market as Market, `/shop?category=${c.slug}`, c.updated_at ?? undefined, 0.7),
    ),
    ...(products ?? []).flatMap((p) =>
      entry(p.market, `/product/${p.slug}`, p.updated_at ?? undefined, 0.8),
    ),
  ];
}
