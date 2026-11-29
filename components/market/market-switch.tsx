"use client";

import { useMarket } from "@/components/market/market-provider";
import { MARKET_INFO, markets } from "@/lib/market";

/**
 * Egypt / Saudi toggle. A full page load on purpose: the cart, wishlist and
 * every cached page belong to one market, so nothing may carry over.
 */
export function MarketSwitch({
  locale,
  onNavigate,
  path = "",
  compact = false,
  className = "",
}: {
  locale: string;
  /** Section to open in the other market, e.g. "/dashboard". Defaults to home. */
  path?: string;
  /** Flag + currency only (desktop navbar); the full name shows on hover. */
  compact?: boolean;
  onNavigate?: () => void;
  className?: string;
}) {
  const current = useMarket();
  const isAr = locale === "ar";

  return (
    <div
      role="group"
      aria-label={isAr ? "اختر الدولة" : "Choose country"}
      className={`inline-flex shrink-0 overflow-hidden rounded-sharp border border-brand-secondary/25 text-xs ${className}`}
    >
      {markets.map((m) => {
        const info = MARKET_INFO[m];
        const active = m === current;
        return (
          <a
            key={m}
            href={`/${m}/${locale}${path}`}
            onClick={onNavigate}
            aria-current={active ? "true" : undefined}
            title={isAr ? info.nameAr : info.nameEn}
            className={`flex items-center gap-1 whitespace-nowrap px-2 py-1 font-semibold transition-colors ${
              active
                ? "bg-brand-secondary text-brand-bg"
                : "text-brand-secondary hover:bg-brand-secondary/10"
            }`}
          >
            <span aria-hidden>{info.flag}</span>
            <span>{compact ? info.currencyEn : isAr ? info.nameAr : info.nameEn}</span>
          </a>
        );
      })}
    </div>
  );
}
