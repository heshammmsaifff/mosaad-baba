import type { Locale } from "@/i18n/config";

/**
 * Public site origin used for canonical URLs, hreflang, sitemap, and OG images.
 * Set NEXT_PUBLIC_SITE_URL in production (e.g. https://mosaad-baba.com).
 */
export const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL ??
  (process.env.VERCEL_URL
    ? `https://${process.env.VERCEL_URL}`
    : "http://localhost:3000");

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
