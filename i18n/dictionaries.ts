import "server-only";
import type { Locale } from "./config";
import { currencyLabel, defaultMarket, type Market } from "@/lib/market";
import { SA_SHIPPING_FEE } from "@/lib/shipping";

const dictionaries = {
  ar: () => import("@/messages/ar.json").then((m) => m.default),
  en: () => import("@/messages/en.json").then((m) => m.default),
} as const;

export type Dictionary = Awaited<ReturnType<(typeof dictionaries)["ar"]>>;

export async function getDictionary(
  locale: Locale,
  market: Market = defaultMarket,
): Promise<Dictionary> {
  const dict = await (dictionaries[locale] ?? dictionaries.ar)();
  if (market === "eg") return dict;

  // The message files are written for Egypt; patch the market-specific strings.
  const currency = currencyLabel(market, locale);
  return {
    ...dict,
    product: { ...dict.product, currency },
    checkout: {
      ...dict.checkout,
      shippingNote:
        locale === "ar"
          ? `شحن ثابت ${SA_SHIPPING_FEE} ${currency} لكل الطلبات`
          : `Flat ${SA_SHIPPING_FEE} ${currency} shipping on every order`,
    },
  } satisfies Dictionary;
}
