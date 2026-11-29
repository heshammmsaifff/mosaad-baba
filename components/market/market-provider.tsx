"use client";

import { createContext, useContext } from "react";
import { currencyLabel, defaultMarket, marketPrefix, type Market } from "@/lib/market";

const MarketContext = createContext<Market>(defaultMarket);

export function MarketProvider({
  market,
  children,
}: {
  market: Market;
  children: React.ReactNode;
}) {
  return <MarketContext.Provider value={market}>{children}</MarketContext.Provider>;
}

export function useMarket(): Market {
  return useContext(MarketContext);
}

/** Prefix a locale path ("/ar/shop") with the active market ("/sa/ar/shop"). */
export function withMarket(market: Market, href: string): string {
  return /^\/(ar|en)(\/|\?|#|$)/.test(href) ? `${marketPrefix(market)}${href}` : href;
}

/** Currency label of the active market ("ج.م" / "ر.س", "EGP" / "SAR"). */
export function useCurrency(locale: string): string {
  return currencyLabel(useMarket(), locale);
}

/** localStorage key per market; Egypt keeps the original key so carts survive. */
export function useMarketStorageKey(base: string): string {
  const market = useMarket();
  return market === "eg" ? base : `${base}_${market}`;
}

export function useMarketHref() {
  const market = useMarket();
  return (href: string) => withMarket(market, href);
}
