import type { Locale } from "@/i18n/config";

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
export function localeAlternates(path: string, locale: Locale) {
  return {
    canonical: `${SITE_URL}/${locale}${path}`,
    languages: {
      ar: `${SITE_URL}/ar${path}`,
      en: `${SITE_URL}/en${path}`,
      "x-default": `${SITE_URL}/ar${path}`,
    },
  };
}
