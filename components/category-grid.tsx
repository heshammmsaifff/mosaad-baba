import Link from "@/components/market/market-link";
import { ArrowLeft, Clock } from "lucide-react";
import { getHomeCategoriesCached, getCategoryProductCountsCached } from "@/lib/cached";
import { SafeImage } from "@/components/safe-image";
import { SectionHeading } from "@/components/section-heading";
import type { Locale } from "@/i18n/config";
import type { Market } from "@/lib/market";

/**
 * Cap on what the home page shows; the rest live on the shop page.
 * 3 rows of 5 from the sm breakpoint up (phones lay the same items out 4 across).
 */
const COLUMNS = 5;
const ROWS = 3;
const MAX_CATEGORIES = COLUMNS * ROWS;

export async function CategoryGrid({
  locale,
  market,
  title,
  sub,
  viewAllLabel,
}: {
  locale: Locale;
  market: Market;
  title: string;
  sub: string;
  viewAllLabel: string;
}) {
  const [allCategories, counts] = await Promise.all([
    getHomeCategoriesCached(market),
    getCategoryProductCountsCached(market),
  ]);
  if (!allCategories.length) return null;

  const categories = allCategories.slice(0, MAX_CATEGORIES);
  const isAr = locale === "ar";
  const comingSoonText = isAr ? "قريبًا" : "Coming Soon";
  const productCountSuffix = isAr ? "منتج" : "products";

  // Circular icon; the category's own image is used rather than a generic glyph.
  // 4 across on phones (5 left the icons too small), 5 from the sm breakpoint up.
  // On phones the icon is fluid and capped at 72px, so it still fits its cell on
  // a 320px screen instead of spilling over; aspect-square keeps it circular.
  const icon =
    "relative aspect-square w-full max-w-[72px] sm:w-24 sm:max-w-none md:w-28 shrink-0 overflow-hidden rounded-full border border-brand-secondary/15 bg-white shadow-sm";
  // Cells are ~61px wide at 375px, so long names need a third line on phones.
  const label =
    "mt-2 line-clamp-3 sm:line-clamp-2 text-center font-arabic text-[11px] sm:text-xs md:text-sm font-semibold leading-tight";

  return (
    <section className="mx-auto w-full max-w-6xl px-5 py-12 md:py-16">
      <SectionHeading title={title} sub={sub} />

      <ul className="mt-6 grid grid-cols-4 gap-x-2 gap-y-5 sm:grid-cols-5 sm:gap-x-4 sm:gap-y-8">
        {categories.map((category) => {
          const name = isAr ? category.name_ar : category.name_en;
          const productCount = counts.byCategory[category.id] ?? 0;
          const isEmpty = productCount === 0;

          if (isEmpty) {
            return (
              <li key={category.id} className="flex flex-col items-center">
                <div className={`${icon} opacity-60`}>
                  <SafeImage
              cldWidth={240}
                    src={category.image_url}
                    alt={name}
                    fill
                    sizes="80px"
                    className="object-cover grayscale"
                  />
                </div>
                <span className={`${label} text-brand-text/50`}>{name}</span>
                <span className="mt-0.5 inline-flex items-center gap-0.5 text-[9px] font-bold text-brand-primary/70 sm:text-[10px]">
                  <Clock size={9} />
                  {comingSoonText}
                </span>
              </li>
            );
          }

          return (
            <li key={category.id}>
              <Link
                href={`/${locale}/shop?category=${category.slug}#products`}
                className="group flex flex-col items-center"
              >
                <div
                  className={`${icon} transition-all group-hover:border-brand-primary group-hover:shadow-md`}
                >
                  <SafeImage
              cldWidth={240}
                    src={category.image_url}
                    alt={name}
                    fill
                    sizes="80px"
                    className="object-cover transition-transform duration-300 group-hover:scale-110"
                  />
                </div>
                <span
                  className={`${label} text-brand-text transition-colors group-hover:text-brand-primary`}
                >
                  {name}
                </span>
                <span className="mt-0.5 text-[9px] text-brand-text/50 sm:text-[10px]">
                  {productCount} {productCountSuffix}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>

      <div className="mt-8 flex w-full justify-center">
        <Link
          href={`/${locale}/shop`}
          className="inline-flex w-full items-center justify-center gap-2 rounded-sharp border border-brand-secondary/30 bg-white px-8 py-3 text-sm font-semibold text-brand-secondary shadow-sm transition-all hover:border-brand-primary hover:bg-brand-primary hover:text-brand-bg sm:w-auto"
        >
          <span>{viewAllLabel}</span>
          <ArrowLeft size={16} className="ltr:rotate-180" />
        </Link>
      </div>
    </section>
  );
}
