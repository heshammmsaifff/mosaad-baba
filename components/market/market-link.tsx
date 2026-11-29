"use client";

import NextLink from "next/link";
import type { ComponentProps } from "react";
import { useMarket, withMarket } from "@/components/market/market-provider";

/**
 * next/link that keeps the visitor in their market: "/ar/shop" becomes
 * "/sa/ar/shop" on the Saudi site. Every internal link in the app uses this.
 */
export default function Link({ href, ...props }: ComponentProps<typeof NextLink>) {
  const market = useMarket();
  const target =
    typeof href === "string"
      ? withMarket(market, href)
      : href.pathname
        ? { ...href, pathname: withMarket(market, href.pathname) }
        : href;
  return <NextLink href={target} {...props} />;
}
