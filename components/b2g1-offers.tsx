import Link from "@/components/market/market-link";
import { ArrowLeft, Gift } from "lucide-react";
import { getB2G1ProductsCached, getProductRatingsCached } from "@/lib/cached";
import { ProductCard, type ProductCardDict } from "@/components/product-card";
import { toProductCardData } from "@/lib/product-card";
import type { Locale } from "@/i18n/config";
import type { Market } from "@/lib/market";

/** The 4 products most recently put on Buy 2 Get 1; hidden when there are none. */
export async function B2G1Offers({
  locale,
  market,
  productDict,
}: {
  locale: Locale;
  market: Market;
  productDict: ProductCardDict;
}) {
  const products = await getB2G1ProductsCached(market, 4);
  if (!products.length) return null;
  const ratings = await getProductRatingsCached(products.map((p) => p.id));
  const isAr = locale === "ar";

  return (
    <section className="w-full border-y border-emerald-500/20 bg-emerald-500/5">
      <div className="mx-auto w-full max-w-6xl px-5 py-16">
        <div className="flex items-center gap-2">
          <Gift size={16} className="text-emerald-600" />
          <span className="font-mono text-xs uppercase tracking-[0.2em] text-emerald-900">
            {isAr ? "عرض لفترة محدودة" : "Limited offer"}
          </span>
        </div>
        <h2 className="mt-2 font-arabic text-3xl font-bold text-brand-text sm:text-4xl">
          {isAr ? "اشتري 2 والقطعة التالتة هدية" : "Buy 2, get the 3rd free"}
        </h2>

        <div className="mt-8 grid grid-cols-2 gap-4 md:grid-cols-4">
          {products.map((p) => (
            <ProductCard
              key={p.id}
              dict={productDict}
              product={toProductCardData(p, locale, ratings[p.id])}
            />
          ))}
        </div>

        <div className="mt-10 flex justify-center">
          <Link
            href={`/${locale}/shop?offer=b2g1`}
            className="inline-flex items-center gap-2 rounded-sharp bg-emerald-700 px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-emerald-800"
          >
            {isAr ? "كل منتجات العرض" : "View all offer products"}
            <ArrowLeft size={15} className="ltr:rotate-180" />
          </Link>
        </div>
      </div>
    </section>
  );
}
