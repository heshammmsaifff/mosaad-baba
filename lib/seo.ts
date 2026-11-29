import type { Locale } from "@/i18n/config";
import { defaultMarket, marketPrefix, type Market } from "@/lib/market";

/**
 * Public site origin used for canonical URLs, hreflang, sitemap, and OG images.
 * Never derived from VERCEL_URL: that is the per-deployment *.vercel.app host,
 * and it leaked into canonicals, the sitemap and robots.txt in production.
 * Override with NEXT_PUBLIC_SITE_URL (e.g. http://localhost:3000 in .env.local).
 */
export const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL || "https://mosaadbaba.com"
).replace(/\/+$/, "");

/**
 * Canonical + hreflang alternates for a path (path WITHOUT the locale prefix,
 * e.g. "/about" or "/product/some-slug"; use "" for the home page).
 */
export function localeAlternates(
  path: string,
  locale: Locale,
  market: Market = defaultMarket,
) {
  const base = `${SITE_URL}${marketPrefix(market)}`;
  return {
    canonical: `${base}/${locale}${path}`,
    languages: {
      [market === "sa" ? "ar-SA" : "ar"]: `${base}/ar${path}`,
      [market === "sa" ? "en-SA" : "en"]: `${base}/en${path}`,
      ...(market === "eg" ? { "x-default": `${base}/ar${path}` } : {}),
    },
  };
}

/** Absolute URL of a locale path in a market: siteUrl("sa", "/ar/shop"). */
export function siteUrl(market: Market, path: string): string {
  return `${SITE_URL}${marketPrefix(market)}${path}`;
}
