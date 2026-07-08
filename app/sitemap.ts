import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/seo";
import { createAnonClient } from "@/lib/supabase/anon";
import { locales } from "@/i18n/config";

const STATIC_PATHS = ["", "/shop", "/about", "/faq", "/policies", "/contact", "/track"];

function entry(
  path: string,
  lastModified?: string | Date,
  priority = 0.6,
): MetadataRoute.Sitemap {
  return locales.map((locale) => ({
    url: `${SITE_URL}/${locale}${path}`,
    lastModified: lastModified ?? new Date(),
    changeFrequency: "weekly" as const,
    priority,
    alternates: {
      languages: Object.fromEntries(
        locales.map((l) => [l, `${SITE_URL}/${l}${path}`]),
      ),
    },
  }));
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const supabase = createAnonClient();

  const [{ data: products }, { data: categories }] = await Promise.all([
    supabase
      .from("mb_products")
      .select("slug, updated_at")
      .eq("is_active", true),
    supabase
      .from("mb_categories")
      .select("slug, updated_at")
      .eq("is_active", true),
  ]);

  return [
    ...entry("", undefined, 1),
    ...entry("/shop", undefined, 0.9),
    ...STATIC_PATHS.slice(2).flatMap((p) => entry(p, undefined, 0.5)),
    ...(categories ?? []).flatMap((c) =>
      entry(`/shop?category=${c.slug}`, c.updated_at ?? undefined, 0.7),
    ),
    ...(products ?? []).flatMap((p) =>
      entry(`/product/${p.slug}`, p.updated_at ?? undefined, 0.8),
    ),
  ];
}
