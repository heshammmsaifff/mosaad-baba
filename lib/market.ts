/**
 * Two storefronts in one site. Egypt keeps the original URLs (/ar/...);
 * Saudi Arabia lives under /sa (/sa/ar/...). Products, categories, banners,
 * coupons, orders and sellers belong to exactly one market.
 */
export const markets = ["eg", "sa"] as const;
export type Market = (typeof markets)[number];
export const defaultMarket: Market = "eg";

/** Cookie holding the visitor's chosen market. */
export const MARKET_COOKIE = "mb_market";

/** Request header the proxy sets with the market of the requested URL. */
export const MARKET_HEADER = "x-mb-market";

export function isMarket(value: unknown): value is Market {
  return typeof value === "string" && (markets as readonly string[]).includes(value);
}

export function toMarket(value: unknown): Market {
  return isMarket(value) ? value : defaultMarket;
}

export const MARKET_INFO = {
  eg: {
    currency: "EGP",
    currencyAr: "ج.م",
    currencyEn: "EGP",
    nameAr: "مصر",
    nameEn: "Egypt",
    flag: "🇪🇬",
    phonePrefix: "+20",
  },
  sa: {
    currency: "SAR",
    currencyAr: "ر.س",
    currencyEn: "SAR",
    nameAr: "السعودية",
    nameEn: "Saudi Arabia",
    flag: "🇸🇦",
    phonePrefix: "+966",
  },
} as const;

export function currencyLabel(market: Market, locale: string): string {
  const info = MARKET_INFO[market];
  return locale === "ar" ? info.currencyAr : info.currencyEn;
}

/** "/sa" for Saudi, "" for Egypt. Prepend to a locale path like "/ar/shop". */
export function marketPrefix(market: Market): string {
  return market === "eg" ? "" : `/${market}`;
}

/** Public path for a market: marketPath("sa", "/ar/shop") → "/sa/ar/shop". */
export function marketPath(market: Market, path: string): string {
  return `${marketPrefix(market)}${path}`;
}

/** Market a visitor lands on before choosing: Egypt for Egypt, Saudi for everyone else. */
export function marketForCountry(country: string | null | undefined): Market {
  if (!country) return defaultMarket; // local dev has no geo header
  return country.toUpperCase() === "EG" ? "eg" : "sa";
}
